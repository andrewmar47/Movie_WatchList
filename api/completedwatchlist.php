<?php

function completedwatchlist_dispatch($how, $endpoint)
{
    if ($how === "GET" && $endpoint === "/entries")
        completedwatchlist_get_completed();
    elseif ($how === "GET" && preg_match("/^\/entries\/(\d+)\/times-watched$/", $endpoint, $movie_id))
        completedwatchlist_get_movie_watch_count($movie_id[1]);
    elseif ($how === "GET" && preg_match("/^\/entries\/(\d+)\/rating$/", $endpoint, $movie_id))
        completedwatchlist_get_movie_rating($movie_id[1]);
    elseif ($how === "POST" && $endpoint === "/entries")
        completedwatchlist_add_movie();
    elseif ($how === "PATCH" && preg_match("/^\/entries\/(\d+)\/times-watched$/", $endpoint, $movie_id))
        completedwatchlist_increment_watch_count($movie_id[1]);
    elseif ($how === "PATCH" && preg_match("/^\/entries\/(\d+)\/rating$/", $endpoint, $movie_id))
        completedwatchlist_update_movie_rating($movie_id[1]);
    elseif ($how === "DELETE" && preg_match("/^\/entries\/(\d+)$/", $endpoint, $movie_id))
        completedwatchlist_delete_movie($movie_id[1]);
    else
        endp_err();
}

/* Routine #1: Gets everything from the user's completed watch-list. */
function completedwatchlist_get_completed()
{
    $user_id = api_key_get_user_id();

    if (empty($_GET['title']))
        $stmt = make_query("SELECT c.movie_id, m.title, m.poster, c.rating, c.notes, c.initial_watch_date, c.last_watched_date, c.num_watched
                            FROM completedWatchList c
                            JOIN movies m ON c.movie_id = m.movie_id
                            WHERE c.user_id = ?", [$user_id]);
    else
        $stmt = make_query("SELECT c.movie_id, m.title, m.poster, c.rating, c.notes, c.initial_watch_date, c.last_watched_date, c.num_watched
                            FROM completedWatchList c
                            JOIN movies m ON c.movie_id = m.movie_id
                            WHERE c.user_id = ? && m.title LIKE ?", [$user_id, $_GET['title'] . "%"]);
    json_response(200, $stmt->fetchAll(PDO::FETCH_ASSOC));
}

/* Routine #2: Gets the user's watch count for a particular movie. */
function completedwatchlist_get_movie_watch_count($movie_id)
{
    $user_id = api_key_get_user_id();

    $stmt = make_query("SELECT num_watched FROM completedWatchList WHERE user_id = ? AND movie_id = ?",
                        [$user_id, $movie_id]);
    $watch_count = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$watch_count)
        not_ok(404, "Watch count for movie not found!");

    json_response(200, $watch_count);
}

/* Routine #3: Gets the user's rating for a particular movie. */
function completedwatchlist_get_movie_rating($movie_id)
{
    $user_id = api_key_get_user_id();

    $stmt = make_query("SELECT rating FROM completedWatchList WHERE user_id = ? AND movie_id = ?",
                        [$user_id, $movie_id]);
    $rating = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$rating)
        not_ok(404, "Rating for movie not found!");

    json_response(200, $rating);
}

/*
 * Routine #4: Adds a new movie to the user's completed watch-list.
 * Notice how providing a rating is mandatory; this simplifies the
 * calculation for updating it later on down the line.
 */
function completedwatchlist_add_movie()
{
    $user_id = api_key_get_user_id();
    $data = json_decode(file_get_contents("php://input"), true);
    if ($data === null)
        not_ok(400, "JSON request invalid!");

    check_for_stuff_to_exist([$data, $data["movie_id"] ?? "", $data["rating"] ?? "",
                              $data["notes"] ?? "", $data["initial_watch_date"] ?? ""]);

    /* 1. Have we watched an actual movie that exists? */
    $stmt = make_query("SELECT movie_id
                        FROM movies
                        WHERE movie_id = ?",
                        [$data["movie_id"]]);
    if (empty($stmt->fetch(PDO::FETCH_ASSOC)))
        not_ok(404, "How did you watch a movie that doesn't exist?");

    /* 2. Have we already added this movie to our completed watch-list? */
    $stmt = make_query("SELECT movie_id, user_id
                        FROM completedWatchList
                        WHERE movie_id = ? AND user_id = ?",
                        [$data["movie_id"], $user_id]);
    if (!empty($stmt->fetch(PDO::FETCH_ASSOC)))
                not_ok(400, "Movie already exists in completed watch-list!");

    /* 3. Is the initial watch date given valid */
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $data["initial_watch_date"]))
        not_ok(400, "Invalid date format for initial watch date!");

    /* 4. Is the rating numeric? */
    if(!is_numeric($data["rating"]))
        not_ok(400, "Rating must be a number!");

    /* 5. Normalize wacky ratings between 0 and 10. */
    $rating = $data["rating"] < 0.0 ? 0.0 : $data["rating"];
    $rating = $data["rating"] > 10.0 ? 10.0 : $rating;

    /* 6. Add the movie to our watch-list. */
    make_query("INSERT INTO completedWatchList (movie_id, user_id, rating, notes, initial_watch_date, last_watched_date, num_watched)
                VALUES (?, ?, ?, ?, ?, ?, ?)",
                [$data["movie_id"], $user_id, $rating, $data["notes"] ?? null, $data["initial_watch_date"], $data["initial_watch_date"], 1]);
    
    /* 7. Update the rating for the first time. */
    completedwatchlist_update_rating_insert($data["movie_id"], $data["rating"]);
    all_ok(200, "Movie added to completed watch-list!");
}

/*
 * Helper routine for #4: Updates the rating for a movie upon first insertion
 * into the completed watch-list.
 */
function completedwatchlist_update_rating_insert($movie_id, $new_rating)
{
    /* 4.1. Get old vote average and vote count. */
    $stmt = make_query("SELECT vote_average, vote_count FROM movies WHERE movie_id = ?", [$movie_id]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$row)
        not_ok(400, "How did you watch a movie that doesn't exist?");

    /* 4.2. Compute new vote average. */
    $old_avg = (float)$row["vote_average"];
    $old_count = (int)$row["vote_count"];
    $new_count = $old_count + 1;
    
    /* 4.3. Normalize wacky ratings between 0 and 10. */
    $new_rating = $new_rating < 0.0 ? 0.0 : $new_rating;
    $new_rating = $new_rating > 10.0 ? 10.0 : $new_rating;

    /* 4.4. Compute new vote average. */
    $newAvg = (($old_avg * $old_count) + $new_rating) / $new_count;

    /* 4.5. Set new vote average. */
    $stmt = make_query("UPDATE movies SET vote_average = ?, vote_count = ? WHERE movie_id = ?",
                        [round($newAvg, 1), $new_count, $movie_id]);
}

/* Routine #5: Increments the user's watch count for a particular movie. */
function completedwatchlist_increment_watch_count($movie_id)
{
    $user_id = api_key_get_user_id();

    $stmt = make_query("UPDATE completedWatchList
                        SET num_watched = num_watched + 1, last_watched_date = CURRENT_DATE
                        WHERE user_id = ? AND movie_id = ?", [$user_id, $movie_id]);
    if ($stmt->rowCount() === 0)
        not_ok(404, "Watch count not incremented, add a new watch entry first!");

    all_ok(200, "Watch count incremented!");
}

/* Routine #6: Updates the user's rating for a particular movie. */
function completedwatchlist_update_movie_rating($movie_id)
{
    $user_id = api_key_get_user_id();
    $data = json_decode(file_get_contents("php://input"), true);
    if ($data === null)
        not_ok(400, "JSON request invalid!");

    check_for_stuff_to_exist([$data, $data["rating"] ?? ""]);

    /* 1. Get old rating. */
    $stmt = make_query("SELECT rating
                        FROM completedWatchList
                        WHERE user_id = ? AND movie_id = ?", [$user_id, $movie_id]);
    $r = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$r)
        not_ok(404, "Rating not updated, entry not found!");

    $old_rating = (float)$r["rating"];
    $new_rating = (float)$data["rating"];

    /* 1.25. Check if rating is numeric */
    if(!is_numeric($data["rating"]))
        not_ok(400, "Rating must be a number!");

    /* 1.5. Normalize wacky ratings between 0 and 10. */
    $new_rating = (float)$new_rating < 0.0 ? 0.0 : (float)$new_rating;
    $new_rating = (float)$new_rating > 10.0 ? 10.0 : (float)$new_rating;

    /* 2. Set new rating. */
    $stmt = make_query("UPDATE completedWatchList
                        SET rating = ?
                        WHERE user_id = ? AND movie_id = ?",
                        [$new_rating, $user_id, $movie_id]);

    /* 3. Get old vote average and vote count. */
    $stmt = make_query("SELECT vote_average, vote_count
                        FROM movies
                        WHERE movie_id = ?", [$movie_id]);
    $movie = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$movie)
        not_ok(404, "How did you watch a movie that doesn't exist?");

    /* 4. Compute new vote average. */
    $old_avg = (float)$movie["vote_average"];
    $count = (int)$movie["vote_count"];
    $new_avg = (($old_avg * $count) - $old_rating + $new_rating) / $count;

    /* 5. Set new vote average. */
    $stmt = make_query("UPDATE movies SET vote_average = ? WHERE movie_id = ?",
                        [round($new_avg, 1), $movie_id]);

    all_ok(200, "Rating updated!");
}

/*
 * Routine #7: Deletes a particular movie from the user's completed watch-list.
 * Deleting a movie also removes its vote to prevent bogus data. However, this
 * approach is flawed. A better idea would be to attach the review state directly
 * with the user, whether through the user's table or in some other fashion. This
 * way, deleting and re-adding a movie to the completed watch-list wouldn't result
 * in duplicated data.
 */
function completedwatchlist_delete_movie($movie_id)
{
    $user_id = api_key_get_user_id();

    /* 1. Get old rating. */
    $stmt = make_query("SELECT rating FROM completedWatchList WHERE user_id = ? AND movie_id = ?",
                        [$user_id, $movie_id]);
    $r = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$r)
        not_ok(404, "Rating not updated, entry not found!");

    $old_rating = (float)$r["rating"];

    /* 2. Get the vote average and vote count. */
    $stmt = make_query("SELECT vote_average, vote_count FROM movies WHERE movie_id = ?",
                        [$movie_id]);
    $movie = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$movie)
        not_ok(404, "How did you watch a movie that doesn't exist?");

    /* 4. Compute new vote average by removing the existing vote. */
    $old_avg = (float)$movie["vote_average"];
    $count = (int)$movie["vote_count"];
    $new_avg = (($old_avg * $count) - $old_rating) / ($count - 1);

    /* 5. Set new vote average. */
    $stmt = make_query("UPDATE movies SET vote_average = ?, vote_count = ? WHERE movie_id = ?",
                        [round($new_avg, 1), $count - 1, $movie_id]);

    /* 6. Remove the movie from the user's watch-list. */
    $stmt = make_query("DELETE FROM completedWatchList WHERE user_id = ? AND movie_id = ?",
                        [$user_id, $movie_id]);
    
    all_ok(200, "Entry deleted!");
}

?>
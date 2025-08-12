<?php

function towatchlist_dispatch($how, $endpoint)
{
    if ($how === "GET" && $endpoint === "/entries")
        towatchlist_get_movies();
    elseif ($how === "POST" && $endpoint === "/entries")
        towatchlist_add_movie();
    elseif ($how === "PUT" && preg_match("/^\/entries\/(\d+)$/", $endpoint, $movie_id))
        towatchlist_replace_movie_details($movie_id[1]);
    elseif ($how === "PATCH" && preg_match("/^\/entries\/(\d+)\/priority$/", $endpoint, $movie_id))
        towatchlist_update_movie_priority($movie_id[1]);
    elseif ($how === "DELETE" && preg_match("/^\/entries\/(\d+)$/", $endpoint, $movie_id))
        towatchlist_delete_movie($movie_id[1]);
    else
        endp_err();
}

/* Routine #1: Get all movies on the user's to-watch list. */
function towatchlist_get_movies()
{
    $user_id = api_key_get_user_id();

    if (empty($_GET['title']))
        $stmt = make_query("SELECT t.movie_id, m.title, m.poster, t.priority, t.notes
                            FROM toWatchList t
                            JOIN movies m ON t.movie_id = m.movie_id
                            WHERE t.user_id = ?", [$user_id]);
    else
        $stmt = make_query("SELECT t.movie_id, m.title, m.poster, t.priority, t.notes
                            FROM toWatchList t
                            JOIN movies m ON t.movie_id = m.movie_id
                            WHERE t.user_id = ? && m.title LIKE ?" , [$user_id, $_GET['title'] . "%"]);

    json_response(200, $stmt->fetchAll(PDO::FETCH_ASSOC));
}

/*
 * Helper routine for routines #2 and #3. When $replace === 0, we're adding a new movie
 * to the to-watch list. When $replace === 1, we're replacing a record's information,
 * or we are adding a new one if the record doesn't exist.
 */
function towatchlist_add_or_replace_movie_details(bool $replace, $movie_id)
{
    $user_id = api_key_get_user_id();
    $data = json_decode(file_get_contents("php://input"), true);
    if ($data === null)
        not_ok(400, "JSON request invalid!");

    /* If we're adding to the to-watch list, get the movie ID from the HTTP data. */
    $movie_id = $replace == 0 ? $data["movie_id"] ?? "" : $movie_id;

    check_for_stuff_to_exist([$movie_id, $data["priority"] ?? "", $data["notes"] ?? ""]);

    $stmt = make_query("SELECT movie_id FROM movies WHERE movie_id = ?", [$movie_id]);
    if(empty($stmt->fetch()))
        not_ok(404, "Movie ID does not exist!");

    $stmt = make_query("SELECT movie_id, user_id FROM toWatchList WHERE movie_id = ? AND user_id = ?", [$movie_id, $user_id]);
    
    switch ($replace) {
        case 0: /* Add a movie to the to-watch list. */
        {
            if (!empty($stmt->fetch()))
                not_ok(400, "Movie already exists in the to-watch list!");

            make_query("INSERT INTO toWatchList (movie_id, user_id, priority, notes) VALUES (?, ?, ?, ?)",
                                [$movie_id, $user_id, $data["priority"], $data["notes"]]);
            all_ok(201, "Movie added to the to-watch list!");
            break;
        }
        case 1: /* Replace movie details if it exists. If not, add a new record. */
        {
            make_query("INSERT INTO toWatchList (movie_id, user_id, priority, notes)
                        VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE priority = ?, notes = ?",
                        [$movie_id, $user_id, $data["priority"], $data["notes"],
                         $data["priority"], $data["notes"]]);
            all_ok(201, "Movie details updated!");
            break;
        }
        default:
            not_ok(404, "Huh? You're not supposed to see this!");
    }
}

/* Routine #2: Add a new movie to the to-watch list. */
function towatchlist_add_movie()
{
    towatchlist_add_or_replace_movie_details(0, null);
}

/*
 * Routine #3: Replace an entry's movie details
 * if it already exists, or create a new record.
 */
function towatchlist_replace_movie_details($movie_id)
{
    towatchlist_add_or_replace_movie_details(1, $movie_id);
}

/* Routine #4: Update a movie's priority on the to-watch list. */
function towatchlist_update_movie_priority($movie_id)
{
    $user_id = api_key_get_user_id();
    $data = json_decode(file_get_contents("php://input"), true);
    if ($data === null)
        not_ok(400, "JSON request invalid!");

    check_for_stuff_to_exist([$data, $movie_id, $data["priority"] ?? ""]);

    $stmt = make_query("SELECT priority FROM toWatchList WHERE user_id = ? AND movie_id = ?", [$user_id, $movie_id]);

    if(!is_numeric($data["priority"]))
        not_ok(400, "invalid priority value");

    if($stmt->fetchColumn() == $data["priority"])
        all_ok(200, "Priority is already at requested value.");

    $stmt = make_query("UPDATE toWatchList SET priority = ? WHERE user_id = ? AND movie_id = ?",
                        [$data["priority"], $user_id, $movie_id]);

    if ($stmt->rowCount() === 1)
        all_ok(200, "Priority updated!");
    else
        not_ok(404, "Priority not updated, movie not found!");
}

/* Routine #5: Remove a movie from the to-watch list. */
function towatchlist_delete_movie($movie_id)
{
    $user_id = api_key_get_user_id();

    $stmt = make_query("DELETE FROM toWatchList WHERE user_id = ? AND movie_id = ?",
                        [$user_id, $movie_id]);

    if ($stmt->rowCount() === 1)
        all_ok(200, "Movie deleted from to-watch list!");
    else
        not_ok(404, "Movie not found in to-watch list!");
}

?>
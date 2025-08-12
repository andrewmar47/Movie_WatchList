<?php

function users_dispatch($how, $endpoint)
{
    if ($how === "GET" && preg_match("/^\/(\d+)\/stats$/", $endpoint, $user_id))
        users_get_stats($user_id[1]);
    elseif ($how === "POST" && $endpoint === "/session")
        users_get_api_key();
    else
        endp_err();
}

/* Routine #1: Return basic watching stats for the provided user. */
function users_get_stats($user_id)
{
    $stmt = make_query("SELECT user_id FROM users WHERE user_id = ?", [$user_id]);
    if(empty($stmt->fetch()))
        not_ok(404, "User ID not found!");

    $total_time_watched = make_query("SELECT SUM(m.runtime * c.num_watched) as total_minutes
                                        FROM completedWatchList c
                                        JOIN movies m ON c.movie_id = m.movie_id
                                        WHERE c.user_id = ?", [$user_id])->fetchColumn();

    $total_movies_watched = make_query("SELECT COUNT(*) as total_watched
                                        FROM completedWatchList
                                        WHERE user_id = ?", [$user_id])->fetchColumn();

    $average_rating = make_query("SELECT AVG(rating) as avg_rating
                                    FROM completedWatchList
                                    WHERE user_id = ?", [$user_id])->fetchColumn();

    $most_watched_movie = make_query("SELECT m.title, c.num_watched
                                        FROM completedWatchList c
                                        JOIN movies m ON c.movie_id = m.movie_id
                                        WHERE c.user_id = ?
                                        ORDER BY c.num_watched DESC LIMIT 1",
                                        [$user_id])->fetchColumn();

    json_response(200, [
        "total_time_watched" => (int)$total_time_watched,
        "total_movies_watched" => (int)$total_movies_watched,
        "average_rating" => round((float)$average_rating, 1),
        "most_watched_movie" => $most_watched_movie ?: null
    ]);
}

/* Routine #2: Gives the user his API key given a valid username and password. */
function users_get_api_key()
{
    $data = json_decode(file_get_contents("php://input"), true);
    if ($data === null)
        not_ok(400, "JSON request invalid!");

    /* Done to avoid an error from using trim() an a number */
    if(is_numeric($data["username"]))
        $data["username"] = "";

    /* Done to avoid error from using a number in password_verify */
    if(is_numeric($data["password"]))
        $data["password"]= "";

    $username = trim($data["username"] ?? "");
    $password = $data["password"] ?? "";

    check_for_stuff_to_exist([$username, $password]);

    $stmt = make_query("SELECT * FROM users WHERE username = ?", [$username]);
    $u = $stmt->fetch(PDO::FETCH_ASSOC);

    /* seperate array so the json response only includes api key */
    $api_key['api_key'] = $u['api_key'];

    if ($u && password_verify($password, $u["password"]))
        json_response(200, $api_key);
    else
        not_ok(401, "Who the hell are you?");
}

?>
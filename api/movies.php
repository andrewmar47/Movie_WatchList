<?php

function movies_dispatch($how, $endpoint)
{
    if ($how === "GET" && $endpoint === "")
        movies_get_movies();
    elseif ($how === "GET" && preg_match("/^\/(\d+)$/", $endpoint, $movie_id))
        movies_get_movie_by_id($movie_id[1]);
    elseif ($how === "GET" && preg_match("/^\/(\d+)\/rating$/", $endpoint, $movie_id))
        movies_get_movie_rating($movie_id[1]);
    else
        endp_err();
}

/* Routine #1: Get all movies and relevant information. */
function movies_get_movies()
{
    // title filter
    if (!empty($_GET['title']))
        $stmt = make_query("SELECT movie_id, title, poster, vote_average FROM movies WHERE title LIKE ? LIMIT 100", [$_GET['title'] . "%"]);
    // genre filter
    else if (!empty($_GET['genre']))
        $stmt = make_query("SELECT movies.movie_id, title, poster, vote_average FROM movies INNER JOIN movie_genres AS mg ON movies.movie_id = mg.movie_id INNER JOIN genres AS g ON mg.genre_id = g.genre_id WHERE g.name LIKE ? LIMIT 100", [$_GET['genre'] . "%"]);
    else
        $stmt = make_query("SELECT movie_id, title, poster, vote_average FROM movies LIMIT 100", []);

    json_response(200, $stmt->fetchAll(PDO::FETCH_ASSOC));
}

/* Routine #2: Get relevant information for a specific movie. */
function movies_get_movie_by_id($id)
{
    $stmt = make_query("SELECT * FROM movies WHERE movie_id = ?", [$id]);
    $movie = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$movie)
        not_ok(404, "Movie not found!");

    json_response(200, $movie);
}

/* Routine #3: Get the rating for a movie. */
function movies_get_movie_rating($id)
{
    $stmt = make_query("SELECT vote_average FROM movies WHERE movie_id = ?", [$id]);
    $rating = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$rating)
        not_ok(404, "Movie not found!");
    
    json_response(200, $rating);
}

?>

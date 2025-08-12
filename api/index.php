<?php
include_once "../includes/library.php";
include_once "./helpers.php";
include_once "./movies.php";
include_once "./towatchlist.php";
include_once "./completedwatchlist.php";
include_once "./users.php";

define("BASE", "/~andrewmar/3430/assn/assn2-andrewmar47/api");
$request = parse_url($_SERVER['REQUEST_URI'])["path"];
$method = $_SERVER['REQUEST_METHOD'];

/* Chop off the starting point of the URL. */
if (strpos($request, BASE) === 0)
    $endpoint = substr($request, strlen(BASE));
else
    $endpoint = $request;

/* Forward the request to the correct subsystem. */
if (strpos($endpoint, "/movies") === 0)
    movies_dispatch($method, substr($endpoint, strlen("/movies")));
elseif (strpos($endpoint, "/towatchlist") === 0)
    towatchlist_dispatch($method, substr($endpoint, strlen("/towatchlist")));
elseif (strpos($endpoint, "/completedwatchlist") === 0)
    completedwatchlist_dispatch($method, substr($endpoint, strlen("/completedwatchlist")));
elseif (strpos($endpoint, "/users") === 0)
    users_dispatch($method, substr($endpoint, strlen("/users")));
elseif ($method === 'OPTIONS') {
    header("Access-Control-Allow-Origin: *");
    header("Access-Control-Allow-Methods: POST, GET, OPTIONS, DELETE, PUT, PATCH");
    header("Access-Control-Allow-Headers: Content-Type, Content-Length, x-api-key");
    exit;
}
else
    endp_err();

?>
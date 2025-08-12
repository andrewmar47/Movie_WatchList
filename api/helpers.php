<?php

/* Set response code, encode data as JSON, and spit it out. */
function json_response(int $status_code, array $data = []): void
{
    http_response_code($status_code);

    $json = json_encode($data);
    header("Content-Type: application/json");
    header("Access-Control-Allow-Origin: *");
    header("Content-Length: " . strlen($json));
    echo $json;
    exit;
}

/* yes. */
function check_for_stuff_to_exist(array $stuff)
{
    foreach ($stuff as $thing) {
        if (empty($thing) || !isset($thing))
            reqf_err();
    }
}

/* Get the API key, verify that it exists, and return the user ID. */
function api_key_get_user_id()
{
    $api_key = $_SERVER["HTTP_X_API_KEY"] ?? "";
    if (!isset($api_key) || empty($api_key))
        not_ok(400, "You must provide an API key!");

    $stmt = make_query("SELECT user_id FROM users WHERE api_key = ?", [$api_key]);
    if ($stmt->rowCount() === 0)
        not_ok(401, "Who the hell are you?");

    $id = $stmt->fetch(PDO::FETCH_ASSOC);
    return $id['user_id'];
}

/* Pointless wrappers, but I've typed this so much that I can't stand it anymore. */
function all_ok($val, $message)
{
    json_response($val, ["message" => $message]);
}

function not_ok($val, $message)
{
    json_response($val, ["error" => $message]);
}

function endp_err()
{
    not_ok(404, "Unknown endpoint!");
}

function reqf_err()
{
    not_ok(400, "Missing required fields!");
}

?>
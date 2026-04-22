<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

const VOGT_API_USER = 'it1@htw-dresden.de';
const VOGT_API_PASSWORD = 'VLIT1';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Nur GET ist erlaubt.']);
    exit;
}

$page = isset($_GET['page']) ? max(0, (int) $_GET['page']) : 0;
$size = isset($_GET['size']) ? max(1, (int) $_GET['size']) : 50;
$url = 'https://vogtserver.de:8888/api/quizzes?page=' . $page . '&size=' . $size;

$curl = curl_init($url);
curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
curl_setopt($curl, CURLOPT_HTTPHEADER, [
    'Accept: application/json',
    'Authorization: Basic ' . base64_encode(VOGT_API_USER . ':' . VOGT_API_PASSWORD),
]);
curl_setopt($curl, CURLOPT_SSL_VERIFYPEER, false);
curl_setopt($curl, CURLOPT_TIMEOUT, 10);

$response = curl_exec($curl);
$statusCode = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
$error = curl_error($curl);
curl_close($curl);

if ($response === false) {
    http_response_code(502);
    echo json_encode(['error' => 'Fragen vom REST-Server konnten nicht geladen werden.', 'detail' => $error]);
    exit;
}

if ($statusCode >= 400) {
    http_response_code($statusCode);
    echo $response;
    exit;
}

echo $response;

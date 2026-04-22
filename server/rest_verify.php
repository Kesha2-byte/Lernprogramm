<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

const VOGT_API_USER = 'it1@htw-dresden.de';
const VOGT_API_PASSWORD = 'VLIT1';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Nur POST ist erlaubt.']);
    exit;
}

$payload = json_decode((string) file_get_contents('php://input'), true);

if (!is_array($payload)) {
    http_response_code(400);
    echo json_encode(['error' => 'Ungultiger Request-Body.']);
    exit;
}

$quizId = (int) ($payload['id'] ?? 0);
$answer = $payload['answer'] ?? null;

if ($quizId <= 0) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing or invalid quiz id']);
    exit;
}

$body = is_array($answer) ? json_encode($answer) : json_encode([$answer]);

if ($body === false) {
    http_response_code(400);
    echo json_encode(['error' => 'Antwort konnte nicht codiert werden.']);
    exit;
}

$url = 'https://vogtserver.de:8888/api/quizzes/' . $quizId . '/solve';

$curl = curl_init($url);
curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
curl_setopt($curl, CURLOPT_POST, true);
curl_setopt($curl, CURLOPT_POSTFIELDS, $body);
curl_setopt($curl, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json',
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
    echo json_encode(['error' => 'Antwort konnte nicht beim REST-Server gepruft werden.', 'detail' => $error]);
    exit;
}

if ($statusCode >= 400) {
    http_response_code($statusCode);
    echo $response;
    exit;
}

echo $response;

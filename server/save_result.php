<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Nur POST ist erlaubt.']);
    exit;
}

$payload = json_decode((string) file_get_contents('php://input'), true);

if (!is_array($payload)) {
    http_response_code(400);
    echo json_encode(['error' => 'Ungultiges JSON.']);
    exit;
}

$playerName = trim((string) ($payload['playerName'] ?? ''));
$category = (string) ($payload['category'] ?? '');
$correctCount = (int) ($payload['correctCount'] ?? 0);
$wrongCount = (int) ($payload['wrongCount'] ?? 0);
$accuracy = (int) ($payload['accuracy'] ?? 0);

if ($playerName === '') {
    http_response_code(422);
    echo json_encode(['error' => 'Name fehlt.']);
    exit;
}

if ($category === '') {
    http_response_code(422);
    echo json_encode(['error' => 'Kategorie fehlt.']);
    exit;
}

$database = getDatabaseConnection();
$statement = $database->prepare(
    'INSERT INTO quiz_results (player_name, category, correct_count, wrong_count, accuracy) VALUES (:player_name, :category, :correct_count, :wrong_count, :accuracy)'
);

$statement->bindValue(':player_name', mb_substr($playerName, 0, 40), PDO::PARAM_STR);
$statement->bindValue(':category', $category, PDO::PARAM_STR);
$statement->bindValue(':correct_count', $correctCount, PDO::PARAM_INT);
$statement->bindValue(':wrong_count', $wrongCount, PDO::PARAM_INT);
$statement->bindValue(':accuracy', $accuracy, PDO::PARAM_INT);
$statement->execute();

echo json_encode(['success' => true]);

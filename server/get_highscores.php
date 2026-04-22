<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Nur GET ist erlaubt.']);
    exit;
}

$category = trim((string) ($_GET['category'] ?? ''));
$database = getDatabaseConnection();
$query = '
    SELECT player_name, category, correct_count, wrong_count, accuracy, created_at
    FROM quiz_results
';

if ($category !== '') {
    $query .= ' WHERE category = :category';
}

$query .= '
    ORDER BY accuracy DESC, correct_count DESC, wrong_count ASC, id DESC
    LIMIT 5
';

$statement = $database->prepare($query);

if ($category !== '') {
    $statement->bindValue(':category', $category, PDO::PARAM_STR);
}

$statement->execute();
$rows = $statement->fetchAll();

echo json_encode(['items' => $rows]);

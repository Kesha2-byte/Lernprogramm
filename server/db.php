<?php
declare(strict_types=1);

function getDatabaseConnection(): PDO
{
    $databasePath = __DIR__ . '/quiz.sqlite';
    $schema = file_get_contents(__DIR__ . '/schema.sql');

    if (is_file($databasePath) && filesize($databasePath) === 0) {
        @unlink($databasePath);
        @unlink($databasePath . '-journal');
    }

    try {
        $database = createDatabaseConnection($databasePath);
        if ($schema !== false) {
            $database->exec($schema);
        }
        ensurePlayerNameColumn($database);

        return $database;
    } catch (PDOException $exception) {
        if (is_file($databasePath) && filesize($databasePath) === 0) {
            @unlink($databasePath);
            @unlink($databasePath . '-journal');
            $database = createDatabaseConnection($databasePath);

            if ($schema !== false) {
                $database->exec($schema);
            }
            ensurePlayerNameColumn($database);

            return $database;
        }

        throw $exception;
    }
}

function createDatabaseConnection(string $databasePath): PDO
{
    $database = new PDO('sqlite:' . $databasePath);
    $database->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $database->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

    return $database;
}

function ensurePlayerNameColumn(PDO $database): void
{
    $columns = $database->query('PRAGMA table_info(quiz_results)')->fetchAll();

    foreach ($columns as $column) {
        if (($column['name'] ?? '') === 'player_name') {
            return;
        }
    }

    $database->exec("ALTER TABLE quiz_results ADD COLUMN player_name TEXT NOT NULL DEFAULT 'Spieler'");
}

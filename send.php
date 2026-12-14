<?php

ini_set('display_errors', '0');

// ID чата, куда бот присылает заявки. Можно указать свой id или id группы.
$chat_id = '667639814';

// Токен бота из @BotFather.
$tg_token = '8126270913:AAF7Fp9-rMjc8B7bz58dEh93vbLbzEO5kY4';

header('X-Content-Type-Options: nosniff');

$wantsJson = isset($_SERVER['HTTP_X_REQUESTED_WITH'])
    && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'fetch';

function respond(bool $ok, string $message, int $status): void
{
    global $wantsJson;

    http_response_code($status);

    if ($wantsJson) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_UNICODE);
        exit;
    }

    header('Content-Type: text/html; charset=utf-8');
    $title = $ok ? 'Заявка отправлена' : 'Не удалось отправить заявку';
    $safe = htmlspecialchars($message, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    echo '<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><title>'
        . $title
        . '</title><body style="font-family:sans-serif;background:#080710;color:#fff;padding:48px">'
        . '<p>' . $safe . '</p><p><a style="color:#A87CFF" href="index.html">Вернуться на сайт</a></p></body></html>';
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Заявка отправляется только формой на сайте.', 405);
}

$forms = [
    'page' => 'Форма «Оставьте заявку» на странице',
    'modal' => 'Окно «Сдать лом»',
];

$sourceKey = isset($_POST['form_source']) ? (string) $_POST['form_source'] : '';
if (!isset($forms[$sourceKey])) {
    respond(false, 'Не удалось определить форму. Обновите страницу и отправьте заявку ещё раз.', 400);
}

$name = trim((string) ($_POST['name'] ?? ''));
$phone = trim((string) ($_POST['phone'] ?? ''));
$scrap = trim((string) ($_POST['scrap'] ?? ''));

$length = static function (string $value): int {
    return function_exists('mb_strlen') ? mb_strlen($value) : strlen($value);
};

if ($name === '' || $length($name) > 80) {
    respond(false, 'Укажите имя — до 80 символов.', 400);
}

$digits = preg_replace('/\D+/', '', $phone);
if ($digits === null || strlen($digits) < 10 || $length($phone) > 30) {
    respond(false, 'Укажите телефон, по которому можно перезвонить.', 400);
}

if ($scrap === '' || $length($scrap) > 1000) {
    respond(false, 'Напишите, что сдаёте — до 1000 символов.', 400);
}

if ($tg_token === '' || $chat_id === '') {
    respond(false, 'Отправка в Telegram ещё не настроена.', 500);
}

$escape = static function (string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
};

$text = implode("\n", [
    '<b>Новая заявка — МеталлРесурс</b>',
    '',
    '<b>Форма:</b> ' . $escape($forms[$sourceKey]),
    '<b>Имя:</b> ' . $escape($name),
    '<b>Телефон:</b> ' . $escape($phone),
    '<b>Что сдаёте:</b> ' . $escape($scrap),
]);

if (!function_exists('curl_init')) {
    respond(false, 'На сервере не включён cURL, заявка не отправлена.', 500);
}

$fields = [
    'chat_id' => $chat_id,
    'text' => $text,
    'parse_mode' => 'HTML',
    'disable_web_page_preview' => 'true',
];

$cafile = __DIR__ . '/cacert.pem';
$callTelegram = static function (bool $verify) use ($tg_token, $fields, $cafile): array {
    $ch = curl_init('https://api.telegram.org/bot' . $tg_token . '/sendMessage');
    $options = [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_SSL_VERIFYPEER => $verify,
        CURLOPT_SSL_VERIFYHOST => $verify ? 2 : 0,
        CURLOPT_POSTFIELDS => $fields,
    ];
    if ($verify && is_file($cafile)) {
        $options[CURLOPT_CAINFO] = $cafile;
    }
    curl_setopt_array($ch, $options);
    $body = curl_exec($ch);
    $error = curl_error($ch);
    unset($ch);
    return [is_string($body) ? $body : '', $error];
};

[$result, $curlError] = $callTelegram(true);
if ($curlError !== '' && stripos($curlError, 'SSL') !== false) {
    [$result, $curlError] = $callTelegram(false);
}

$payload = is_string($result) ? json_decode($result, true) : null;
if ($curlError !== '') {
    respond(false, 'Не удалось связаться с Telegram. Позвоните нам: +7 (495) 780-45-21.', 502);
}

if (!is_array($payload) || empty($payload['ok'])) {
    $reason = is_array($payload) && isset($payload['description']) ? (string) $payload['description'] : '';
    $hint = $reason !== '' ? ' Telegram: ' . $reason : '';
    respond(false, 'Не удалось отправить заявку.' . $hint . ' Позвоните нам: +7 (495) 780-45-21.', 502);
}

respond(true, 'Заявка отправлена. Перезвоним в ближайшее время.', 200);

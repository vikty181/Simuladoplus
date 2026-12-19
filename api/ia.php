<?php
declare(strict_types=1);

/**
 * Proxy de IA do Simulado+.
 * Guarda a chave de API no servidor, para que os visitantes usem o gerador
 * sem precisar de chave própria.
 *
 * Configuração (use UMA das formas):
 *   1) Variáveis de ambiente: SIMULADO_IA_PROVEDOR, SIMULADO_IA_CHAVE, SIMULADO_IA_MODELO,
 *      SIMULADO_IA_CODIGO (opcional), SIMULADO_IA_LIMITE_HORA (opcional)
 *   2) Arquivo api/config.php (copie de api/config.example.php). Esse arquivo NÃO deve ir para o Git.
 *
 * GET  → informa se a IA do servidor está disponível (sem expor a chave).
 * POST → {sistema, usuario, maxTokens, codigo} → {ok, text, cortado}
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function responder(int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function carregarConfig(): array {
    $cfg = [];
    $arquivo = __DIR__ . '/config.php';
    if (is_file($arquivo)) {
        $lido = require $arquivo;
        if (is_array($lido)) $cfg = $lido;
    }
    $env = static fn(string $k): string => (string)(getenv($k) ?: '');
    return [
        'provedor'    => strtolower($cfg['provedor'] ?? ($env('SIMULADO_IA_PROVEDOR') ?: 'gemini')),
        'chave'       => (string)($cfg['chave'] ?? $env('SIMULADO_IA_CHAVE')),
        'modelo'      => (string)($cfg['modelo'] ?? $env('SIMULADO_IA_MODELO')),
        'codigo'      => (string)($cfg['codigo'] ?? $env('SIMULADO_IA_CODIGO')),
        'limite_hora' => (int)($cfg['limite_hora'] ?? ($env('SIMULADO_IA_LIMITE_HORA') ?: 40)),
    ];
}

const MODELOS_PADRAO = [
    'gemini'    => 'gemini-2.5-flash',
    'anthropic' => 'claude-sonnet-5-5',
    'openai'    => 'gpt-4.1-mini',
];

$cfg = carregarConfig();
if (!isset(MODELOS_PADRAO[$cfg['provedor']])) $cfg['provedor'] = 'gemini';
if ($cfg['modelo'] === '') $cfg['modelo'] = MODELOS_PADRAO[$cfg['provedor']];
$disponivel = $cfg['chave'] !== '' && extension_loaded('curl');

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    responder(200, [
        'ok' => true, 'disponivel' => $disponivel,
        'provedor' => $cfg['provedor'], 'modelo' => $cfg['modelo'],
        'exigeCodigo' => $cfg['codigo'] !== '',
    ]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: GET, POST');
    responder(405, ['ok' => false, 'error' => 'Método não permitido.']);
}
if (!$disponivel) responder(503, ['ok' => false, 'error' => 'A IA do servidor não está configurada.']);

$corpo = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($corpo)) responder(400, ['ok' => false, 'error' => 'Corpo da requisição inválido.']);

if ($cfg['codigo'] !== '' && !hash_equals($cfg['codigo'], (string)($corpo['codigo'] ?? ''))) {
    responder(401, ['ok' => false, 'error' => 'Código de acesso incorreto.']);
}

$sistema = (string)($corpo['sistema'] ?? '');
$usuario = (string)($corpo['usuario'] ?? '');
$maxTokens = max(200, min(16000, (int)($corpo['maxTokens'] ?? 4096)));
if ($usuario === '' || strlen($sistema) > 30000 || strlen($usuario) > 220000) {
    responder(413, ['ok' => false, 'error' => 'Pedido vazio ou grande demais.']);
}

/* Limite de uso por IP (janela de 1 hora) */
function limitarUso(int $limite): void {
    if ($limite <= 0) return;
    $dir = dirname(__DIR__) . '/storage/ratelimit';
    if (!is_dir($dir) && !mkdir($dir, 0750, true) && !is_dir($dir)) return;
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'desconhecido';
    $arq = $dir . '/' . hash('sha256', $ip) . '.json';
    $fp = fopen($arq, 'c+');
    if (!$fp) return;
    flock($fp, LOCK_EX);
    $agora = time();
    $dados = json_decode(stream_get_contents($fp) ?: '[]', true);
    $dados = array_values(array_filter(is_array($dados) ? $dados : [], static fn($t) => is_int($t) && $t > $agora - 3600));
    if (count($dados) >= $limite) {
        flock($fp, LOCK_UN); fclose($fp);
        responder(429, ['ok' => false, 'error' => 'Limite de uso por hora atingido. Tente novamente mais tarde.']);
    }
    $dados[] = $agora;
    ftruncate($fp, 0); rewind($fp);
    fwrite($fp, json_encode($dados));
    flock($fp, LOCK_UN); fclose($fp);
}
limitarUso($cfg['limite_hora']);

function chamarApi(string $url, array $headers, array $payload): array {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 170,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_HTTPHEADER => array_merge(['Content-Type: application/json'], $headers),
        CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
    ]);
    $resp = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $erro = curl_error($ch);
    curl_close($ch);
    if (!is_string($resp)) responder(502, ['ok' => false, 'error' => 'Não foi possível falar com o provedor de IA: ' . $erro]);
    $json = json_decode($resp, true);
    if ($status < 200 || $status >= 300 || !is_array($json)) {
        $det = is_array($json) ? (string)($json['error']['message'] ?? $json['error'] ?? '') : '';
        // Repassa o status para o navegador decidir (429 → tentar de novo; 401/403 → chave)
        $repassa = in_array($status, [429, 404, 413], true) ? $status : ($status >= 500 ? 502 : 502);
        responder($repassa, ['ok' => false, 'error' => "O provedor de IA respondeu {$status}." . ($det !== '' ? " {$det}" : '')]);
    }
    return $json;
}

$modelo = $cfg['modelo'];
$chave = $cfg['chave'];
$texto = '';
$cortado = false;

if ($cfg['provedor'] === 'anthropic') {
    $j = chamarApi('https://api.anthropic.com/v1/messages',
        ['x-api-key: ' . $chave, 'anthropic-version: 2023-06-01'],
        ['model' => $modelo, 'max_tokens' => $maxTokens, 'system' => $sistema, 'messages' => [['role' => 'user', 'content' => $usuario]]]);
    foreach (($j['content'] ?? []) as $b) if (($b['type'] ?? '') === 'text') $texto .= (string)$b['text'];
    $cortado = ($j['stop_reason'] ?? '') === 'max_tokens';
} elseif ($cfg['provedor'] === 'openai') {
    $j = chamarApi('https://api.openai.com/v1/chat/completions',
        ['Authorization: Bearer ' . $chave],
        ['model' => $modelo, 'max_completion_tokens' => $maxTokens, 'response_format' => ['type' => 'json_object'],
         'messages' => [['role' => 'system', 'content' => $sistema], ['role' => 'user', 'content' => $usuario]]]);
    $texto = (string)($j['choices'][0]['message']['content'] ?? '');
    $cortado = ($j['choices'][0]['finish_reason'] ?? '') === 'length';
} else {
    $j = chamarApi('https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($modelo) . ':generateContent',
        ['x-goog-api-key: ' . $chave],
        ['systemInstruction' => ['parts' => [['text' => $sistema]]],
         'contents' => [['role' => 'user', 'parts' => [['text' => $usuario]]]],
         'generationConfig' => ['maxOutputTokens' => min($maxTokens * 3, 32000), 'responseMimeType' => 'application/json']]);
    foreach (($j['candidates'][0]['content']['parts'] ?? []) as $p) $texto .= (string)($p['text'] ?? '');
    $cortado = ($j['candidates'][0]['finishReason'] ?? '') === 'MAX_TOKENS';
}

responder(200, ['ok' => true, 'text' => $texto, 'cortado' => $cortado]);

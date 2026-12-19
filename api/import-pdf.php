<?php
declare(strict_types=1);

/**
 * Endpoint opcional do importador do Simulado+.
 * Requer PHP 8.1+, cURL e smalot/pdfparser instalado via Composer.
 * O PDF é guardado fora da pasta pública; o texto extraído volta para revisão no navegador.
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function responder(int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    responder(405, ['ok' => false, 'error' => 'Use POST para enviar o link do PDF.']);
}
if (!extension_loaded('curl')) responder(500, ['ok'=>false,'error'=>'A hospedagem precisa ter a extensão PHP cURL ativa.']);
$raw = file_get_contents('php://input');
$body = json_decode($raw ?: '', true);
$url = is_array($body) ? trim((string)($body['url'] ?? '')) : '';
$etapa = is_array($body) ? (string)($body['etapa'] ?? 'SSA 2') : 'SSA 2';
$ano = isset($body['ano']) ? (int)$body['ano'] : null;
if (!filter_var($url, FILTER_VALIDATE_URL)) responder(400, ['ok'=>false,'error'=>'Informe uma URL válida e direta para o PDF.']);
$parts = parse_url($url);
if (!$parts || !in_array(strtolower((string)($parts['scheme'] ?? '')), ['https','http'], true) || empty($parts['host'])) {
    responder(400, ['ok'=>false,'error'=>'A URL precisa usar HTTP ou HTTPS.']);
}
$host = strtolower((string)$parts['host']);
if (in_array($host, ['localhost','localhost.localdomain'], true) || filter_var($host, FILTER_VALIDATE_IP)) {
    responder(400, ['ok'=>false,'error'=>'Por segurança, não é permitido importar de endereços locais ou IPs diretos.']);
}
$ip = gethostbyname($host);
if ($ip === $host || !filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
    responder(400, ['ok'=>false,'error'=>'O domínio não resolveu para um endereço público permitido.']);
}
if (!in_array($etapa, ['SSA 1','SSA 2','SSA 3','ENEM','Personalizado'], true)) $etapa = 'SSA 2';
if ($ano !== null && ($ano < 2000 || $ano > ((int)date('Y') + 2))) $ano = null;

$root = dirname(__DIR__);
$autoload = $root . '/vendor/autoload.php';
if (!is_file($autoload)) responder(500, ['ok'=>false,'error'=>'Backend sem dependências. Na pasta do projeto, execute: composer install.']);
require_once $autoload;
if (!class_exists(\Smalot\PdfParser\Parser::class)) responder(500, ['ok'=>false,'error'=>'A biblioteca de leitura de PDF não está instalada. Execute composer install.']);

$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => false, // não seguir redirects evita SSRF por redirecionamento
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_TIMEOUT => 45,
    CURLOPT_MAXFILESIZE => 31457280,
    CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
    CURLOPT_USERAGENT => 'SimuladoPlus-PDF-Importer/1.0',
    CURLOPT_HTTPHEADER => ['Accept: application/pdf,application/octet-stream;q=0.9,*/*;q=0.1']
]);
$pdf = curl_exec($ch);
$curlError = curl_error($ch);
$status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
$contentType = strtolower((string)curl_getinfo($ch, CURLINFO_CONTENT_TYPE));
curl_close($ch);
if (!is_string($pdf)) responder(502, ['ok'=>false,'error'=>'Não foi possível baixar o arquivo: ' . ($curlError ?: 'erro de conexão')]);
if ($status < 200 || $status >= 300) responder(502, ['ok'=>false,'error'=>"O servidor do link retornou HTTP $status. Use um link direto para o PDF, sem redirecionamentos."]);
if (strlen($pdf) > 31457280) responder(413, ['ok'=>false,'error'=>'O PDF ultrapassa o limite de 30 MB.']);
if (substr($pdf, 0, 5) !== '%PDF-') responder(415, ['ok'=>false,'error'=>'O link não retornou um PDF válido. Confira se ele abre diretamente o arquivo.']);

$dir = $root . '/storage/imports';
if (!is_dir($dir) && !mkdir($dir, 0750, true) && !is_dir($dir)) responder(500, ['ok'=>false,'error'=>'Não foi possível criar o armazenamento de PDFs no servidor.']);
$id = bin2hex(random_bytes(16));
$pdfPath = $dir . '/' . $id . '.pdf';
$textPath = $dir . '/' . $id . '.txt';
if (file_put_contents($pdfPath, $pdf, LOCK_EX) === false) responder(500, ['ok'=>false,'error'=>'Não foi possível guardar o PDF no armazenamento do servidor.']);
unset($pdf);

try {
    $parser = new \Smalot\PdfParser\Parser();
    $document = $parser->parseFile($pdfPath);
    $text = trim((string)$document->getText());
    $pages = count($document->getPages());
    if ($text !== '') file_put_contents($textPath, $text, LOCK_EX);
    if (strlen($text) < 80) {
        responder(422, [
            'ok'=>false,
            'pdf_id'=>$id,
            'pages'=>$pages,
            'error'=>'O PDF foi guardado, mas quase nenhum texto pôde ser extraído. Ele pode ser digitalizado como imagem; será necessário OCR ou colar o texto extraído manualmente.'
        ]);
    }
    responder(200, [
        'ok'=>true,
        'pdf_id'=>$id,
        'pages'=>$pages,
        'bytes'=>filesize($pdfPath),
        'text'=>$text,
        'message'=>'PDF guardado e texto extraído. Revise a separação automática antes de importar.'
    ]);
} catch (Throwable $e) {
    error_log('Simulado+ PDF import error [' . $id . ']: ' . $e->getMessage());
    responder(422, ['ok'=>false,'pdf_id'=>$id,'error'=>'O PDF foi guardado, mas não foi possível extrair o texto. Tente outro arquivo ou use o campo de texto manual.']);
}

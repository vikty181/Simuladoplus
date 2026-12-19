<?php
// Copie este arquivo para api/config.php e preencha. NÃO envie config.php para o Git.
return [
    'provedor'    => 'gemini',          // gemini | anthropic | openai
    'chave'       => 'COLE_A_CHAVE_AQUI',
    'modelo'      => '',                // vazio = modelo padrão do provedor
    'codigo'      => '',                // opcional: código de acesso que o usuário digita no site
    'limite_hora' => 40,                // requisições por IP por hora (0 = sem limite)
];

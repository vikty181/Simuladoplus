# Simulado+ 2.0

Site de simulados para **SSA 1, SSA 2, SSA 3 (UPE)**, **ENEM** e provas **personalizadas**, com banco de questões, caderno de erros, desempenho por matéria e assunto, importador de provas em PDF e **gerador de questões com IA a partir do edital**.

Funciona sem instalar nada: abra `index.html` (ou use a extensão Live Server do VS Code). O PHP é opcional.

## O que mudou na 2.0

**Novo**
- **Gerador IA**: envie o edital (PDF, TXT, link ou texto colado), a IA monta o programa por matéria, você ajusta e gera.
  - Etapas: SSA 1, SSA 2, SSA 3, ENEM e Personalizado (matérias livres, nível e 4 ou 5 alternativas).
  - Ajustes: quantidade por matéria, conteúdos marcados, dificuldade (fácil, média, difícil ou mista), estilo (contextualizada, direta, afirmativas I–IV, cálculo, interdisciplinar), comentário, instruções extras.
  - **Conferência de gabarito**: uma segunda passada da IA resolve cada questão sem ver o gabarito; se discordar, a questão vem marcada “conferir” e desmarcada.
  - Revisão antes de salvar, “Salvar e fazer simulado agora”, “Meus editais” (programas salvos) e conteúdo de referência por série para quem não tem o edital.
- **Caderno de erros**: o que você erra entra; acertou depois, sai sozinho.
- **Desempenho** por etapa, com evolução, e “assuntos para reforçar”.
- **Backup completo** (questões, histórico, erros e editais) e restauração.
- **Editar questões** do banco, filtros por etapa e origem, tema claro/escuro manual.
- **Importador de PDF** unificado: arquivo no navegador (sem PHP), link (com PHP), leitura de PDF em **duas colunas** e as 5 etapas.

**Corrigido**
- A etapa das questões se perdia ao carregar: tudo virava “SSA 2”, inclusive questões importadas de SSA 1 e 3.
- O importador ficava ilegível no tema escuro (usava variáveis de cor que não existiam).
- Estouro lateral no celular na tela inicial.

## Como usar o gerador de IA

1. Abra **Gerador IA**, escolha a etapa.
2. Em **Enviar edital ou texto**, envie o PDF e clique em **Analisar edital com IA**. Ajuste matérias, conteúdos e quantidades (você pode salvar o programa em “Meus editais”).
3. Escolha dificuldade e estilo e clique em **Gerar questões**.
4. Leia a revisão, desmarque o que não servir e **Salve no banco**.

Sem edital? Use **Conteúdo de referência** (lista geral por série do Ensino Médio, **não** é o edital oficial) ou **Montar na mão**.

> Questões de IA podem ter erros de conteúdo ou de gabarito, mesmo com a conferência. Elas aparecem com a etiqueta “Gerada por IA”; leia antes de confiar.

## Configurar a IA (escolha uma forma)

**A) Chave própria, no navegador (mais simples).** Em Gerador IA → Configurar IA, escolha o provedor e cole a chave:
- **Google Gemini** (tem camada gratuita): chave em https://aistudio.google.com/apikey
- **Anthropic (Claude)**: https://console.anthropic.com/settings/keys
- **OpenAI**: https://platform.openai.com/api-keys

A chave fica só neste navegador (localStorage) e vai direto ao provedor. Não use em computador compartilhado e prefira uma chave com limite de gastos. Os nomes de modelo são editáveis: se um modelo for aposentado pelo provedor, troque o nome no campo Modelo.

**B) IA no servidor (para publicar o site).** Exige hospedagem com PHP e a extensão cURL. A chave fica no servidor e os visitantes não precisam de chave:
1. Copie `api/config.example.php` para `api/config.php` e preencha provedor e chave (ou use as variáveis de ambiente `SIMULADO_IA_PROVEDOR`, `SIMULADO_IA_CHAVE`, `SIMULADO_IA_MODELO`).
2. Opcional: defina `codigo` (código de acesso que o usuário digita) e `limite_hora` (requisições por IP por hora, padrão 40) para evitar abuso da sua chave.
3. A pasta `storage/` precisa ser gravável pelo PHP. `api/config.php` não deve ir para o Git (já está no `.gitignore`).

Teste local: `php -S localhost:8000` na pasta do projeto.

## Estrutura

```
index.html            app principal
importador.html       importador de provas em PDF
js/data.js            etapas, áreas e matérias
js/programas.js       conteúdos de referência por etapa
js/questoes.js        questões de exemplo (opcional)
js/core.js            armazenamento, banco, navegação, componentes
js/view-*.js          telas: simulado, banco, desempenho/erros
js/ia-core.js         provedores, prompts, análise de edital, conferência
js/ia.js              tela do gerador
js/pdf-texto.js       leitura de PDF/TXT no navegador (pdf.js)
api/ia.php            proxy de IA (opcional)
api/import-pdf.php    leitura de PDF por link (opcional)
```

## Limites conhecidos
- PDFs **escaneados** (só imagem) não têm texto; é preciso OCR ou copiar o texto de outra fonte.
- Editais muito longos: a IA analisa os trechos mais relevantes (até 3 trechos de ~45 mil caracteres).
- A IA gera só texto: questões com figuras, mapas ou gráficos usam tabelas e descrições em texto.
- Tudo é salvo no navegador. Limpar os dados do site apaga o banco: use **Backup completo** de vez em quando.
- O arquivo oficial de provas da UPE e o edital vigente são a referência final: confira sempre.

## Formato de questão (JSON)

```json
{
  "id": "opcional", "etapa": "SSA 2", "materia": "Matemática", "ano": 2023,
  "assunto": "Funções", "dificuldade": "media", "texto": "", "imagem": "",
  "enunciado": "…", "alternativas": ["…","…","…","…","…"], "gabarito": "C",
  "comentario": "…", "fonte": "…"
}
```
`etapa`: `SSA 1`, `SSA 2`, `SSA 3`, `ENEM` ou `Personalizado`. Fora de Personalizado a matéria precisa ser uma de: Língua Portuguesa, Inglês, Espanhol, História, Geografia, Filosofia, Sociologia, Matemática, Física, Química, Biologia.

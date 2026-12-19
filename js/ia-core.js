/* ==========================================================
   Simulado+ — motor de IA
   • Provedores: Google Gemini, Anthropic (Claude), OpenAI
     (chamados direto do navegador, com a chave da pessoa)
     ou o proxy do servidor (api/ia.php), que guarda a chave.
   • Analisar edital → programa por matéria
   • Gerar questões em lotes
   • Conferir gabarito com uma segunda passada
   ========================================================== */
(() => {
  "use strict";

  class ErroIA extends Error {
    constructor(codigo, msg) { super(msg); this.codigo = codigo; }
  }

  const PROVEDORES = {
    gemini: {
      nome: "Google Gemini", modelo: "gemini-2.5-flash",
      modelos: ["gemini-2.5-flash", "gemini-2.5-pro"],
      link: "https://aistudio.google.com/apikey",
      dica: "Tem camada gratuita com limite de uso. A chave é criada no Google AI Studio."
    },
    anthropic: {
      nome: "Anthropic (Claude)", modelo: "claude-sonnet-5-5",
      modelos: ["claude-sonnet-5-5", "claude-haiku-5-5", "claude-opus-5-5"],
      link: "https://console.anthropic.com/settings/keys",
      dica: "Uso pago por consumo. O modelo Haiku é o mais barato; o Sonnet costuma dar questões melhores."
    },
    openai: {
      nome: "OpenAI", modelo: "gpt-4.1-mini",
      modelos: ["gpt-4.1-mini", "gpt-4.1", "gpt-4o-mini"],
      link: "https://platform.openai.com/api-keys",
      dica: "Uso pago por consumo."
    }
  };

  /* ---------- configuração ---------- */
  function config() {
    const c = Object.assign({ modo: "navegador", provedor: "gemini", modelo: "", chave: "", codigo: "" }, SP.lerLS(SP.LS.ia, {}));
    if (!PROVEDORES[c.provedor]) c.provedor = "gemini";
    if (!c.modelo) c.modelo = PROVEDORES[c.provedor].modelo;
    return c;
  }
  function salvarConfig(c) { return SP.gravarLS(SP.LS.ia, c); }

  let statusCache = null;
  async function statusServidor(forcar) {
    if (statusCache && !forcar) return statusCache;
    try {
      const r = await fetch("api/ia.php", { headers: { Accept: "application/json" } });
      const tipo = r.headers.get("content-type") || "";
      if (!r.ok || !tipo.includes("json")) throw new Error("sem servidor");
      const j = await r.json();
      statusCache = j && j.ok ? j : { ok: false, disponivel: false };
    } catch (e) { statusCache = { ok: false, disponivel: false }; }
    return statusCache;
  }

  function prontaParaUsar() {
    const c = config();
    if (c.modo === "servidor") {
      return statusCache && statusCache.disponivel ? { ok: true } : { ok: false, motivo: "A IA do servidor não está disponível neste site." };
    }
    return c.chave ? { ok: true } : { ok: false, motivo: "Configure a IA: falta a chave de API." };
  }

  /* ---------- chamadas HTTP ---------- */
  const espera = (ms, sinal) => new Promise((res, rej) => {
    const t = setTimeout(res, ms);
    if (sinal) sinal.addEventListener("abort", () => { clearTimeout(t); rej(new ErroIA("cancelado", "Cancelado.")); }, { once: true });
  });

  function erroHttp(status, corpo) {
    const det = corpo && (typeof corpo.error === "string" ? corpo.error : (corpo.error && corpo.error.message) || corpo.erro || corpo.message) || "";
    if (status === 401 || status === 403 || /api[ _-]?key|apikey|authentication|permission/i.test(det) && status < 500 && status !== 429) {
      return new ErroIA("chave", "A chave de API foi recusada (inválida, sem permissão ou sem saldo). Confira em Configurar IA." + (det ? ` Detalhe: ${det}` : ""));
    }
    if (status === 404) return new ErroIA("modelo", `Modelo não encontrado. Troque o nome do modelo em Configurar IA.${det ? ` Detalhe: ${det}` : ""}`);
    if (status === 429) return new ErroIA("limite", "Limite de uso do provedor atingido (muitas requisições ou cota esgotada). Espere um pouco e tente de novo." + (det ? ` Detalhe: ${det}` : ""));
    if (status === 413) return new ErroIA("grande", "O texto enviado é grande demais para o modelo.");
    if (status >= 500) return new ErroIA("indisponivel", `O serviço de IA está instável (erro ${status}). Tente novamente em instantes.`);
    return new ErroIA("http", `A IA recusou o pedido (erro ${status}).${det ? " " + det : ""}`);
  }

  async function http(url, init, sinal) {
    let res;
    try { res = await fetch(url, { ...init, signal: sinal }); }
    catch (e) {
      if (e && e.name === "AbortError") throw new ErroIA("cancelado", "Cancelado.");
      throw new ErroIA("rede", "Não consegui falar com o serviço de IA. Confira a internet e se alguma extensão (como bloqueador de anúncios) está barrando a conexão.");
    }
    const txt = await res.text();
    let corpo = null;
    try { corpo = JSON.parse(txt); } catch (e) { /* resposta sem JSON */ }
    if (!res.ok) throw erroHttp(res.status, corpo);
    if (corpo === null) throw new ErroIA("http", "Resposta inesperada do serviço de IA.");
    return corpo;
  }

  async function chamarProvedor({ sistema, usuario, maxTokens, sinal }, c) {
    if (c.modo === "servidor") {
      const j = await http("api/ia.php", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sistema, usuario, maxTokens, codigo: c.codigo || "" })
      }, sinal);
      if (!j.ok) throw new ErroIA("http", j.error || "Falha no servidor de IA.");
      if (j.cortado) throw new ErroIA("cortado", "A resposta da IA foi cortada por ser longa demais.");
      return j.text || "";
    }
    if (!c.chave) throw new ErroIA("chave", "Falta a chave de API. Abra Configurar IA.");

    if (c.provedor === "anthropic") {
      const j = await http("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json", "x-api-key": c.chave, "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify({ model: c.modelo, max_tokens: maxTokens, system: sistema, messages: [{ role: "user", content: usuario }] })
      }, sinal);
      if (j.stop_reason === "max_tokens") throw new ErroIA("cortado", "A resposta da IA foi cortada por ser longa demais.");
      return (j.content || []).filter(b => b.type === "text").map(b => b.text).join("");
    }

    if (c.provedor === "openai") {
      const j = await http("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + c.chave },
        body: JSON.stringify({
          model: c.modelo, max_completion_tokens: maxTokens,
          response_format: { type: "json_object" },
          messages: [{ role: "system", content: sistema }, { role: "user", content: usuario }]
        })
      }, sinal);
      const ch = j.choices && j.choices[0];
      if (ch && ch.finish_reason === "length") throw new ErroIA("cortado", "A resposta da IA foi cortada por ser longa demais.");
      return (ch && ch.message && ch.message.content) || "";
    }

    // Gemini
    const j = await http(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(c.modelo)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": c.chave },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sistema }] },
        contents: [{ role: "user", parts: [{ text: usuario }] }],
        generationConfig: { maxOutputTokens: Math.min(maxTokens * 3, 32000), responseMimeType: "application/json" }
      })
    }, sinal);
    const cand = j.candidates && j.candidates[0];
    if (!cand) throw new ErroIA("bloqueado", "A IA não devolveu resposta" + (j.promptFeedback && j.promptFeedback.blockReason ? ` (bloqueio: ${j.promptFeedback.blockReason})` : "") + ".");
    if (cand.finishReason === "MAX_TOKENS") throw new ErroIA("cortado", "A resposta da IA foi cortada por ser longa demais.");
    return ((cand.content && cand.content.parts) || []).map(p => p.text || "").join("");
  }

  const ESPERAS = [4000, 12000];
  async function chamar(p) {
    const c = config();
    for (let tentativa = 0; ; tentativa++) {
      try { return await chamarProvedor(p, c); }
      catch (e) {
        const repetivel = e instanceof ErroIA && (e.codigo === "limite" || e.codigo === "indisponivel");
        if (!repetivel || tentativa >= ESPERAS.length) throw e;
        await espera(ESPERAS[tentativa], p.sinal);
      }
    }
  }

  function extrairJSON(txt) {
    let t = String(txt || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
    const tentar = (s) => { try { return JSON.parse(s); } catch (e) { return undefined; } };
    let r = tentar(t);
    if (r !== undefined) return r;
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a >= 0 && b > a) { r = tentar(t.slice(a, b + 1)); if (r !== undefined) return r; r = tentar(t.slice(a, b + 1).replace(/,\s*([}\]])/g, "$1")); if (r !== undefined) return r; }
    throw new ErroIA("json", "A IA devolveu uma resposta fora do formato esperado.");
  }

  async function chamarJSON(p) {
    const txt = await chamar(p);
    return extrairJSON(txt);
  }

  async function testar() {
    const r = await chamarJSON({
      sistema: "Responda somente com JSON válido.",
      usuario: 'Responda exatamente: {"ok": true}', maxTokens: 200
    });
    if (!r || r.ok !== true) throw new ErroIA("json", "A IA respondeu, mas fora do esperado.");
    return true;
  }

  /* ==========================================================
     PROMPTS
     ========================================================== */
  const SISTEMA_JSON = "Você é um professor e elaborador de questões experiente do ensino brasileiro. Responda SEMPRE e SOMENTE com JSON válido, sem markdown, sem crases e sem texto fora do JSON.";

  function descricaoEtapa(etapa, nivel) {
    const ssa = (serie) => `o SSA ${serie[0]} (Sistema Seriado de Avaliação da UPE, Universidade de Pernambuco), aplicado na ${serie[1]}ª série do Ensino Médio; prova objetiva de múltipla escolha, com cinco alternativas (A a E), de nível de ingresso no ensino superior`;
    switch (etapa) {
      case "SSA 1": return ssa(["1", "1"]);
      case "SSA 2": return ssa(["2", "2"]);
      case "SSA 3": return ssa(["3", "3"]);
      case "ENEM": return "o ENEM (Exame Nacional do Ensino Médio): questões objetivas de múltipla escolha com cinco alternativas, contextualizadas, que cobram interpretação, relação entre áreas e resolução de problemas, no espírito da Matriz de Referência do Enem";
      default: return `uma prova personalizada, no nível de ${({ fundamental: "Ensino Fundamental", medio: "Ensino Médio", superior: "Ensino Superior / concurso" })[nivel] || "Ensino Médio"}`;
    }
  }

  const ESTILOS = {
    contextualizada: "Contextualizada: apresente um texto-base curto (3 a 8 linhas) ou uma situação-problema do cotidiano, da ciência ou da atualidade antes de perguntar.",
    direta: "Direta e conceitual: enunciado objetivo, sem texto-base longo.",
    afirmativas: "Com afirmativas: apresente afirmativas numeradas (I, II, III, IV) e peça qual(is) está(ão) correta(s); as alternativas combinam as afirmativas (ex.: “Somente I e III estão corretas.”).",
    calculo: "De cálculo e aplicação: use dados numéricos simples e exija raciocínio quantitativo ou aplicação de fórmulas.",
    interdisciplinar: "Interdisciplinar: relacione o tema com outras matérias ou com situações reais."
  };

  const NIVEIS_DIF = {
    facil: "FÁCIL: aplicação direta de um conceito.",
    media: "MÉDIA: exige interpretar a situação e uma ou duas etapas de raciocínio.",
    dificil: "DIFÍCIL: combina conceitos, várias etapas ou interpretação aprofundada."
  };

  function regrasQualidade(nAlt) {
    return `REGRAS DE QUALIDADE
- Cada questão tem exatamente ${nAlt} alternativas, com UMA única correta; as outras devem ser plausíveis (baseadas em erros comuns), nunca absurdas.
- Não use “todas as anteriores” nem “nenhuma das anteriores”.
- As alternativas NÃO começam com letra ou numeração (nada de “A)”): só o texto. Mantenha tamanho e estrutura parecidos; a correta não deve ser sempre a mais longa.
- Questões ORIGINAIS: não copie questões de provas reais nem trechos longos de obras protegidas. Prefira textos-base escritos por você. Só cite autor, obra, lei, data ou estatística real se tiver certeza absoluta; nunca invente citações, dados ou fontes.
- Não mencione figuras, imagens, gráficos ou mapas que não existem. Quando precisar de dados, escreva-os em texto ou em tabela simples, uma linha por registro, colunas separadas por " | ".
- Escreva fórmulas e símbolos em texto simples/Unicode (x², √2, π, H₂O, ½, →). Não use LaTeX nem Markdown.
- Em Matemática, Física e Química confira as contas: o valor correto deve aparecer exatamente em uma alternativa.
- Idioma: português do Brasil. Em Inglês e Espanhol, texto-base e enunciado ficam no idioma da matéria; o comentário fica em português.
- O comentário explica em 2 a 5 frases por que a alternativa correta está certa e, se útil, por que o principal distrator está errado.`;
  }

  function promptGerar(p) {
    const nAlt = p.nAlt || 5;
    const estilos = (p.estilos || []).map(e => ESTILOS[e]).filter(Boolean);
    const dif = p.dificuldade === "mista"
      ? `MISTA: cerca de 30% fáceis, 50% médias e 20% difíceis. Marque o nível de cada questão no campo "dificuldade".\n  ${Object.values(NIVEIS_DIF).join("\n  ")}`
      : NIVEIS_DIF[p.dificuldade] || NIVEIS_DIF.media;
    const conteudos = p.conteudos && p.conteudos.length
      ? p.conteudos.map(c => `- ${c}`).join("\n")
      : `- Conteúdos gerais de ${p.materia} compatíveis com a prova`;
    const evitar = (p.evitar || []).slice(-14).map(t => `- ${t}`).join("\n");
    const sistema = `${SISTEMA_JSON}

Você elabora questões objetivas de múltipla escolha para ${descricaoEtapa(p.etapa, p.nivel)}.

${regrasQualidade(nAlt)}`;
    const usuario = `Elabore ${p.n} ${p.n === 1 ? "questão" : "questões"} de ${p.materia}.
${p.tituloPrograma ? `Programa de referência: ${p.tituloPrograma}.\n` : ""}
Conteúdos a cobrir (distribua entre eles; cada questão com um foco diferente):
${conteudos}

Dificuldade: ${dif}
Estilo: ${estilos.length ? estilos.join("\n  ") : "Automático: siga o estilo típico dessa prova, alternando contextualizadas e diretas."}
Alternativas por questão: ${nAlt}
${p.extra ? `Instruções extras da pessoa que estuda (siga, desde que não conflitem com as regras): ${p.extra}\n` : ""}${evitar ? `\nNão repita nem reformule estas questões já criadas:\n${evitar}\n` : ""}
Responda neste formato JSON:
{"questoes":[{"assunto":"conteúdo cobrido, curto","dificuldade":"facil|media|dificil","texto_base":"texto-base ou string vazia","enunciado":"pergunta","alternativas":[${Array.from({ length: nAlt }, () => '"texto"').join(", ")}],"gabarito":"letra de A a ${"ABCDE"[nAlt - 1]}","comentario":"${p.comentario === false ? "" : "explicação curta"}"}]}${p.comentario === false ? '\nDeixe "comentario" como string vazia.' : ""}`;
    return { sistema, usuario };
  }

  /* ---------- normalização das questões devolvidas ---------- */
  const LETRAS = ["A", "B", "C", "D", "E"];
  const textoAlt = (a) => {
    if (a && typeof a === "object") return String(a.texto || a.text || a.alternativa || a.conteudo || "").trim();
    return String(a == null ? "" : a).trim();
  };
  function tirarLetras(alts) {
    const rx = (L) => new RegExp(`^\\s*\\(?${L}[\\)\\.\\-:]\\s+`, "i");
    if (alts.every((a, i) => rx(LETRAS[i]).test(a))) return alts.map((a, i) => a.replace(rx(LETRAS[i]), "").trim());
    return alts;
  }
  const ARMADILHA_EMBARALHAR = /\b(anterior|anteriores|acima|abaixo|todas as|todas las|nenhuma d|nenhum|ninguna|ambas|apenas|somente|solo|sólo)\b|\b(I|II|III|IV|V)\b/i;
  const ARMADILHA_ROMANO = /\b(I|II|III|IV|V)\b/;

  function normalizarQuestao(raw, ctx) {
    if (!raw || typeof raw !== "object") return { erro: "formato inválido" };
    const nAlt = ctx.nAlt || 5;
    let alts = (Array.isArray(raw.alternativas) ? raw.alternativas : []).map(textoAlt);
    if (alts.length !== nAlt || alts.some(a => !a)) return { erro: `precisa de ${nAlt} alternativas preenchidas` };
    alts = tirarLetras(alts);
    const unicas = new Set(alts.map(a => SP.norm(a)));
    if (unicas.size !== alts.length) return { erro: "alternativas repetidas" };
    const enunciado = String(raw.enunciado || raw.pergunta || "").trim();
    if (enunciado.length < 12) return { erro: "enunciado ausente" };
    let g = String(raw.gabarito == null ? "" : raw.gabarito).trim().toUpperCase().replace(/[^A-E0-9]/g, "");
    if (/^[1-5]$/.test(g)) g = LETRAS[Number(g) - 1];
    g = g.charAt(0);
    if (!LETRAS.slice(0, nAlt).includes(g)) return { erro: "gabarito inválido" };

    let gabarito = g;
    // Embaralha as alternativas (a IA tende a concentrar o gabarito em C/D), exceto quando elas se referem umas às outras.
    const referenciam = alts.some(a => ARMADILHA_EMBARALHAR.test(a) || ARMADILHA_ROMANO.test(a));
    if (!referenciam && ctx.embaralhar !== false) {
      const correta = alts[LETRAS.indexOf(g)];
      alts = SP.embaralhar(alts);
      gabarito = LETRAS[alts.indexOf(correta)];
    }
    const dif = String(raw.dificuldade || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return {
      q: {
        etapa: ctx.etapa, materia: ctx.materia,
        assunto: String(raw.assunto || "").trim().slice(0, 120),
        dificuldade: ["facil", "media", "dificil"].includes(dif) ? dif : (["facil", "media", "dificil"].includes(ctx.dificuldade) ? ctx.dificuldade : ""),
        texto: String(raw.texto_base || raw.texto || "").trim(),
        enunciado, alternativas: alts, gabarito,
        comentario: String(raw.comentario || "").trim()
      }
    };
  }

  /* gera um lote; se a resposta vier cortada ou inválida, divide ao meio e tenta de novo */
  async function gerarLote(p) {
    const maxTokens = Math.min(16000, 1800 + p.n * (p.comentario === false ? 650 : 950));
    const { sistema, usuario } = promptGerar(p);
    let dados;
    try {
      dados = await chamarJSON({ sistema, usuario, maxTokens, sinal: p.sinal });
    } catch (e) {
      if (e instanceof ErroIA && (e.codigo === "cortado" || e.codigo === "json") && p.n > 1) {
        const a = Math.ceil(p.n / 2);
        const r1 = await gerarLote({ ...p, n: a });
        const r2 = await gerarLote({ ...p, n: p.n - a, evitar: (p.evitar || []).concat(r1.questoes.map(q => q.enunciado.slice(0, 90))) });
        return { questoes: r1.questoes.concat(r2.questoes), descartadas: r1.descartadas + r2.descartadas };
      }
      throw e;
    }
    const lista = Array.isArray(dados) ? dados : (Array.isArray(dados.questoes) ? dados.questoes : []);
    const questoes = [];
    let descartadas = 0;
    lista.slice(0, p.n + 2).forEach(raw => {
      const r = normalizarQuestao(raw, p);
      if (r.q) questoes.push(r.q); else descartadas++;
    });
    if (!questoes.length) throw new ErroIA("vazio", "A IA não devolveu nenhuma questão aproveitável neste lote.");
    return { questoes, descartadas };
  }

  /* segunda passada: a IA resolve sem ver o gabarito */
  async function conferirLote({ questoes, sinal }) {
    const lista = questoes.map((q, i) => {
      const alts = q.alternativas.map((a, k) => `${LETRAS[k]}) ${a}`).join("\n");
      return `QUESTÃO ${i + 1} (${q.materia})\n${q.texto ? q.texto + "\n" : ""}${q.enunciado}\n${alts}`;
    }).join("\n\n");
    const sistema = `${SISTEMA_JSON}\n\nVocê resolve questões de múltipla escolha de forma independente e rigorosa, como um revisor de prova.`;
    const usuario = `Resolva cada questão abaixo, SEM supor qual é a resposta. Para cada uma informe:
- "i": o número da questão;
- "calculo": raciocínio ou conta em até 30 palavras;
- "resposta": a letra escolhida;
- "problema": vazio se a questão está boa; se houver erro (nenhuma alternativa correta, mais de uma correta, enunciado ambíguo ou dados inconsistentes), descreva em uma frase.

${lista}

Formato: {"respostas":[{"i":1,"calculo":"...","resposta":"C","problema":""}]}`;
    const dados = await chamarJSON({ sistema, usuario, maxTokens: 700 + questoes.length * 260, sinal });
    const out = new Array(questoes.length).fill(null);
    (Array.isArray(dados.respostas) ? dados.respostas : []).forEach(r => {
      const i = Number(r && r.i) - 1;
      if (i >= 0 && i < questoes.length) out[i] = { resposta: String(r.resposta || "").trim().toUpperCase().charAt(0), problema: String(r.problema || "").trim() };
    });
    return out;
  }

  /* ==========================================================
     EDITAL → PROGRAMA
     ========================================================== */
  const PADRAO_MATERIAS = [
    [/portugu|literatur|reda[cç]/i, "Língua Portuguesa"], [/ingl[eê]s|english/i, "Inglês"], [/espanhol|spanish|castellano/i, "Espanhol"],
    [/hist[oó]ria/i, "História"], [/geograf/i, "Geografia"], [/filosof/i, "Filosofia"], [/sociolog/i, "Sociologia"],
    [/matem[aá]tica/i, "Matemática"], [/f[ií]sica/i, "Física"], [/qu[ií]mica/i, "Química"], [/biolog/i, "Biologia"]
  ];
  function mapearMateria(nome) {
    const n = String(nome || "");
    if (MATERIA_AREA[n]) return n;
    const hit = PADRAO_MATERIAS.find(([rx]) => rx.test(n));
    return hit ? hit[1] : null;
  }

  const TAM_TRECHO = 45000;
  const PALAVRAS_PROGRAMA = /conte[uú]do|program[aá]tic|ementa|conhecimentos|matem[aá]tica|biologia|f[ií]sica|qu[ií]mica|hist[oó]ria|geografia|portugu[eê]s|filosofia|sociologia|ingl[eê]s|espanhol|literatura/gi;

  function dividirEdital(texto) {
    const t = String(texto || "").replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    if (t.length <= TAM_TRECHO * 1.2) return { trechos: [t], total: 1 };
    const trechos = [];
    let i = 0;
    while (i < t.length) {
      let fim = Math.min(t.length, i + TAM_TRECHO);
      if (fim < t.length) { const q = t.lastIndexOf("\n", fim); if (q > i + TAM_TRECHO * 0.6) fim = q; }
      trechos.push(t.slice(i, fim));
      if (fim >= t.length) break;
      i = Math.max(fim - 1200, i + 1);
    }
    const pontuados = trechos.map((tx, idx) => ({ tx, idx, pts: (tx.match(PALAVRAS_PROGRAMA) || []).length }));
    const escolhidos = pontuados.sort((a, b) => b.pts - a.pts).slice(0, 3).sort((a, b) => a.idx - b.idx);
    return { trechos: escolhidos.map(e => e.tx), total: trechos.length };
  }

  function promptEdital(trecho, p, parte, partes) {
    const padrao = p.etapa !== "Personalizado";
    const sistema = `${SISTEMA_JSON}\n\nVocê lê editais e programas de provas e extrai o conteúdo programático com fidelidade.`;
    const usuario = `Leia o texto abaixo (${partes > 1 ? `trecho ${parte} de ${partes} de um edital longo` : "edital ou programa de prova"}) e extraia o CONTEÚDO PROGRAMÁTICO por matéria.

Regras:
- Use apenas o que está no texto. Não invente conteúdos. Se o texto não trouxer conteúdo programático, devolva "materias": [].
- Cada conteúdo deve ser curto (até 12 palavras), em português, no formato de tópico. Una itens muito parecidos. No máximo 30 conteúdos por matéria.
${padrao
    ? `- Nomeie as matérias EXATAMENTE com estes nomes: ${MATERIAS_PADRAO.join(", ")}. Junte “Literatura” e “Redação” em Língua Portuguesa. Se o edital trouxer um programa único de língua estrangeira (Inglês ou Espanhol), use-o nas duas. Ignore matérias fora dessa lista.`
    : `- Use os nomes das matérias/disciplinas como aparecem no texto.`}
- "titulo": nome curto da prova/edital (ex.: "SSA 2 — UPE 2026"), ou "".
- "ano": ano da prova se aparecer, senão null.
- "observacoes": uma frase com informações úteis sobre a prova (nº de questões, alternativas, critérios), ou "".

Formato: {"titulo":"","ano":null,"observacoes":"","materias":[{"materia":"Matemática","conteudos":["Funções","..."]}]}

TEXTO:
"""
${trecho}
"""`;
    return { sistema, usuario };
  }

  async function analisarEdital(texto, { etapa, onProgresso, sinal } = {}) {
    const { trechos, total } = dividirEdital(texto);
    if (!trechos[0] || trechos[0].length < 80) throw new ErroIA("vazio", "O texto do edital está vazio ou curto demais.");
    const acumulado = new Map();
    let titulo = "", ano = null, observacoes = "";
    for (let i = 0; i < trechos.length; i++) {
      if (onProgresso) onProgresso(i, trechos.length);
      const { sistema, usuario } = promptEdital(trechos[i], { etapa }, i + 1, trechos.length);
      const r = await chamarJSON({ sistema, usuario, maxTokens: 6000, sinal });
      titulo = titulo || String(r.titulo || "").trim();
      ano = ano || (Number(r.ano) > 1990 ? Number(r.ano) : null);
      observacoes = observacoes || String(r.observacoes || "").trim();
      (Array.isArray(r.materias) ? r.materias : []).forEach(m => {
        const nomeBruto = String(m && m.materia || "").trim();
        if (!nomeBruto) return;
        const nome = etapa === "Personalizado" ? nomeBruto : mapearMateria(nomeBruto);
        if (!nome) return;
        const set = acumulado.get(nome) || new Map();
        (Array.isArray(m.conteudos) ? m.conteudos : []).forEach(c => {
          const tx = String(c || "").trim().slice(0, 140);
          if (tx && !set.has(SP.norm(tx))) set.set(SP.norm(tx), tx);
        });
        acumulado.set(nome, set);
      });
    }
    const materias = Array.from(acumulado.entries())
      .map(([materia, set]) => ({ materia, conteudos: Array.from(set.values()).slice(0, 40) }))
      .filter(m => m.conteudos.length);
    return { titulo, ano, observacoes, materias, trechosUsados: trechos.length, trechosTotal: total };
  }

  window.IA = {
    ErroIA, PROVEDORES, config, salvarConfig, statusServidor, prontaParaUsar, testar,
    analisarEdital, gerarLote, conferirLote, descricaoEtapa, extrairJSON, normalizarQuestao, dividirEdital, mapearMateria
  };
})();

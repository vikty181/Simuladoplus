/* Importador assistido de provas para o Simulado+.
   A extração gera rascunhos: confira texto, alternativas e gabarito antes de salvar.

   Entende provas no formato:
     QUESTÃO 01
     [TEXTO PARA AS QUESTÕES 01 E 02]  (texto de apoio compartilhado, opcional)
     [texto entre aspas / enunciado...]
     A) ...  B) ...  C) ...  D) ...  E) ...
   e também o formato antigo "1. enunciado / A) ...". */
(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const LETRAS = ["A", "B", "C", "D", "E"];
  const STORAGE_KEY = "ssa2.questoes";
  let questoes = [];

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let tt;
  const toast = msg => { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("on"), 4500); };
  const norm = s => String(s || "").replace(/\u00a0/g, " ").replace(/\*\*/g, "").replace(/[ \t]+/g, " ").trim();
  const semAcento = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const nAlt = () => ($("#etapa").value === "Personalizado" ? 4 : 5);

  /* ---------- gabarito ---------- */
  function lerGabarito(texto) {
    const mapa = new Map();
    const rx = /(?:quest(?:ão|ao)?\s*)?(\d{1,3})\s*(?:[-–—.):;]|\s)\s*([A-E])(?=\s|$|[,;.)])/gi;
    for (const linha of String(texto || "").replace(/\u00a0/g, " ").split(/\r?\n/)) {
      let m;
      while ((m = rx.exec(linha)) !== null) {
        const n = Number(m[1]);
        if (n > 0 && n <= 200) mapa.set(n, m[2].toUpperCase());
      }
    }
    if (!mapa.size) {
      const limpo = String(texto || "").replace(/gabarito/gi, "").trim();
      const tokens = limpo.match(/[A-E]/gi) || [];
      if (tokens.length >= 5 && /^[A-E\s,;|/.-]+$/i.test(limpo)) tokens.forEach((t, i) => mapa.set(i + 1, t.toUpperCase()));
    }
    return mapa;
  }

  /* ---------- matéria por faixa de questão ----------
     Exemplo: "1-22 Matemática; 23-30 Física; 31-38 Química; 39-45 Biologia" */
  function nomeMateria(txt) {
    const t = semAcento(txt);
    const achada = (typeof MATERIAS_PADRAO !== "undefined" ? MATERIAS_PADRAO : []).find(m => semAcento(m) === t);
    if (achada) return achada;
    if (t === "portugues" || t === "lingua portuguesa e literatura" || t === "literatura") return "Língua Portuguesa";
    return String(txt).trim();
  }
  function lerFaixas(texto) {
    const regras = [];
    String(texto || "").split(/[;\n]+/).forEach(parte => {
      const m = parte.trim().match(/^(\d{1,3})(?:\s*(?:-|–|—|a|até)\s*(\d{1,3}))?\s*[:=]?\s+(.+)$/i);
      if (m) regras.push({ de: Number(m[1]), ate: Number(m[2] || m[1]), materia: nomeMateria(m[3]) });
    });
    return regras;
  }
  const materiaDaQuestao = (n, regras, padrao) => {
    const r = regras.find(x => n >= x.de && n <= x.ate);
    return r ? r.materia : padrao;
  };

  /* ---------- separação das questões ---------- */
  const RX_QUESTAO = /^quest(?:ão|ao)\s*(?:n[ºo°.]?\s*)?(\d{1,3})\s*(?:[-–—.):]\s*)?(.*)$/i;
  const RX_NUMERO = /^(\d{1,3})\s*[-–.):]\s*(.*)$/;
  const RX_ALT = /^\s*(?:\(([A-E])\)|([A-E])\s*[).:\-–])\s*(.*)$/i;
  const RX_LIXO = /^(?:PARTE\s+[IVX\d]+\b.*|p[áa]g(?:ina)?\.?\s*\d+(?:\s*(?:de|\/)\s*\d+)?|\d{1,3})$/i;

  // "TEXTO PARA AS QUESTÕES 01 E 02" → [1, 2];  "TEXT FOR QUESTIONS 19 AND 20" → [19, 20];  "…QUESTÕES 3 A 5" → [3, 4, 5]
  function lerRotulo(linha) {
    if (!/^(?:textos?|texts?)\b/i.test(linha)) return null;
    const m = linha.match(/\b(?:quest(?:ões|oes|ão|ao)|questions?)\b(.*)$/i);
    if (!m) return null;
    const nums = (m[1].match(/\d+/g) || []).map(Number);
    if (!nums.length) return null;
    const faixa = /\d\s*(?:a|à|ao|até|to|[–—-])\s*\d/i.test(m[1]);
    if (faixa && nums.length >= 2 && nums[1] > nums[0] && nums[1] - nums[0] < 30) {
      const lista = [];
      for (let n = nums[0]; n <= nums[1]; n++) lista.push(n);
      return lista;
    }
    return nums;
  }

  // Remove cabeçalhos/rodapés que se repetem em todas as páginas e títulos de "PARTE".
  function limparLinhas(texto) {
    const linhas = String(texto || "").replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n").map(l => norm(l)).filter(Boolean);
    const chave = l => l.replace(/\d+/g, "#").toLowerCase();
    const cont = new Map();
    linhas.forEach(l => cont.set(chave(l), (cont.get(chave(l)) || 0) + 1));
    return linhas.filter(l => {
      if (RX_LIXO.test(l) && !RX_QUESTAO.test(l)) return false;
      if (RX_QUESTAO.test(l) || RX_ALT.test(l) || lerRotulo(l)) return true;
      return !(l.length < 140 && cont.get(chave(l)) >= 3);
    });
  }

  function acharInicios(linhas) {
    const cab = [];
    linhas.forEach((l, i) => { const m = l.match(RX_QUESTAO); if (m) cab.push({ idx: i, numero: Number(m[1]), resto: m[2] }); });
    if (cab.length >= 2) return cab;
    // formato antigo: "1. enunciado": usa a maior sequência numérica
    const cand = [];
    linhas.forEach((l, i) => { const m = l.match(RX_NUMERO); if (m && Number(m[1]) >= 1 && Number(m[1]) <= 200) cand.push({ idx: i, numero: Number(m[1]), resto: m[2] }); });
    let melhor = [];
    for (let i = 0; i < cand.length; i++) {
      const seq = [cand[i]]; let ultimo = cand[i].numero;
      for (let j = i + 1; j < cand.length; j++) {
        const n = cand[j].numero;
        if (n === ultimo + 1 || (n > ultimo + 1 && n - ultimo <= 2)) { seq.push(cand[j]); ultimo = n; }
      }
      if (seq.length > melhor.length) melhor = seq;
    }
    return melhor.length >= 2 ? melhor : cand;
  }

  // Alternativas: só aceita a próxima letra da sequência (A, depois B...); o resto vira continuação.
  function dividirBloco(linhas) {
    const alts = [[], [], [], [], []];
    const pre = [];
    let atual = -1, carry = null;
    for (let k = 0; k < linhas.length; k++) {
      const linha = linhas[k];
      if (atual >= 0 && lerRotulo(linha)) { carry = linhas.slice(k); break; }   // texto da próxima questão
      const m = linha.match(RX_ALT);
      if (m) {
        const idx = LETRAS.indexOf((m[1] || m[2]).toUpperCase());
        if (idx === atual + 1) { atual = idx; alts[idx].push(m[3] || ""); continue; }
      }
      if (atual >= 0) alts[atual].push(linha); else pre.push(linha);
    }
    return { pre, alts, carry };
  }

  // Junta linhas quebradas pelo PDF; "deve-" + "se" vira "deve-se".
  const unir = (arr) => arr.reduce((acc, l) => (!acc ? l : (/[A-Za-zÀ-ÿ]-$/.test(acc) && /^[a-zà-ÿ]/.test(l) ? acc + l : acc + " " + l)), "");

  // Versos (linhas curtas) mantêm as quebras; prosa é juntada em um parágrafo.
  function juntar(linhas) {
    if (!linhas.length) return "";
    const media = linhas.reduce((s, l) => s + l.length, 0) / linhas.length;
    return (linhas.length >= 3 && media < 65 ? linhas.join("\n") : unir(linhas)).trim();
  }

  // Procura um trecho entre aspas (texto de apoio): devolve índices em `linhas`.
  function acharCitacao(linhas) {
    const abre = /^["“]/, fecha = /["”]\s*[.)]?$/;
    for (let i = 0; i < linhas.length; i++) {
      if (!abre.test(linhas[i])) continue;
      for (let j = i; j < linhas.length; j++) {
        if (fecha.test(linhas[j]) && (j > i || linhas[i].length > 2)) {
          let ate = j;
          if (linhas[j + 1] && /^\(.*\)$/.test(linhas[j + 1])) ate = j + 1;   // "(Fonte: ...)"
          let de = i;
          if (i > 0 && /:\s*$/.test(linhas[i - 1])) de = i - 1;               // "Leia o trecho:"
          return { de, ate, inicioAspas: i };
        }
      }
    }
    return null;
  }

  const INICIO_PERGUNTA = /^(assinale|considerando|analise|leia|marque|observe|com base|de acordo|segundo|according|based|which|what|mark|choose|read|in the|qual|quais|a respeito|sobre|ainda em)/i;

  function separarTexto(pre) {
    const linhas = pre.slice();
    let compart = null;
    if (linhas.length && lerRotulo(linhas[0])) { compart = lerRotulo(linhas[0]); linhas.shift(); }
    const cit = acharCitacao(linhas);
    let texto = "", enunc = linhas;
    if (cit) {
      const bloco = linhas.slice(cit.de, cit.ate + 1);
      const partes = [];
      const aspasIdx = cit.inicioAspas - cit.de;
      if (aspasIdx > 0) partes.push(bloco.slice(0, aspasIdx).join(" "));
      const resto = bloco.slice(aspasIdx);
      const attr = resto.length > 1 && /^\(.*\)$/.test(resto[resto.length - 1]) ? resto.pop() : "";
      partes.push(juntar(resto));
      if (attr) partes.push(attr);
      texto = partes.join("\n");
      enunc = linhas.slice(0, cit.de).concat(linhas.slice(cit.ate + 1));
      if (!enunc.length && !compart) { texto = ""; enunc = linhas; }    // a "citação" era o próprio enunciado
    } else if (compart) {
      const k = linhas.findIndex((l, i) => i > 0 && INICIO_PERGUNTA.test(l));
      if (k > 0) { texto = juntar(linhas.slice(0, k)); enunc = linhas.slice(k); }
      else { texto = juntar(linhas); enunc = []; }
    }
    return { texto, enunciado: juntar(enunc), compart };
  }

  function separarQuestoes(texto) {
    const linhas = limparLinhas(texto);
    const inicios = acharInicios(linhas);
    const regras = lerFaixas(($("#faixas") || {}).value);
    const padrao = $("#materia").value.trim();
    const etapa = $("#etapa").value, ano = $("#ano").value, n = nAlt();
    const saida = [];
    let carry = [];

    inicios.forEach((ini, pos) => {
      const fim = inicios[pos + 1] ? inicios[pos + 1].idx : linhas.length;
      const bloco = carry.concat(ini.resto ? [ini.resto] : [], linhas.slice(ini.idx + 1, fim));
      carry = [];
      if (!bloco.length) return;
      const { pre, alts, carry: proximo } = dividirBloco(bloco);
      if (proximo) carry = proximo;
      const textos = alts.map(a => norm(unir(a)));
      if (!textos.slice(0, n).every(Boolean)) return;
      const t = separarTexto(pre);
      saida.push({
        numero: ini.numero, enunciado: norm(t.enunciado), texto: t.texto.replace(/\*\*/g, ""),
        compart: t.compart, alternativas: textos.slice(0, n === 4 && textos[4] ? 5 : n), gabarito: "",
        materia: materiaDaQuestao(ini.numero, regras, padrao), etapa, ano: Number(ano) || null,
        fonte: `Prova ${etapa}${ano ? " " + ano : ""} — questão ${ini.numero}`,
        assunto: "", imagem: "", comentario: ""
      });
    });

    // Texto de apoio compartilhado: copia para as outras questões citadas no rótulo
    saida.forEach(q => {
      if (!q.compart || !q.texto) return;
      q.compart.forEach(num => {
        const alvo = saida.find(x => x.numero === num);
        if (alvo && alvo !== q && !alvo.texto) alvo.texto = q.texto;
      });
    });
    return saida;
  }

  /* ---------- imagem enviada pelo usuário (reduzida e guardada no navegador) ---------- */
  function reduzirImagem(arquivo) {
    return new Promise((resolve, reject) => {
      const leitor = new FileReader();
      leitor.onerror = reject;
      leitor.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const escala = Math.min(1, 900 / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.round(img.width * escala); c.height = Math.round(img.height * escala);
          const ctx = c.getContext("2d");
          ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", 0.82));
        };
        img.src = leitor.result;
      };
      leitor.readAsDataURL(arquivo);
    });
  }

  /* ---------- gabarito + pré-visualização ---------- */
  function aplicarGabarito() {
    const mapa = lerGabarito($("#gabarito").value);
    let aplicadas = 0;
    questoes.forEach(q => { if (mapa.has(q.numero)) { q.gabarito = mapa.get(q.numero); aplicadas++; } });
    $("#status-gabarito").textContent = mapa.size
      ? `${mapa.size} resposta(s) reconhecida(s); ${aplicadas} associada(s) às questões detectadas.`
      : ($("#gabarito").value.trim() ? "Não consegui reconhecer o formato. Tente: 1-C, 2-A, 3-E." : "");
    renderPreview();
  }

  const pronta = q => q.enunciado.trim() && q.materia.trim() && q.alternativas.every(a => String(a).trim()) && LETRAS.slice(0, q.alternativas.length).includes(q.gabarito);

  function renderPreview() {
    const painel = $("#painel-preview");
    if (!questoes.length) { painel.hidden = true; return; }
    painel.hidden = false;
    const primeira = !$("#lista-preview details");
    const abertos = new Set($$("#lista-preview details[open]").map(d => d.dataset.i));
    const prontas = questoes.filter(pronta).length;
    const comTexto = questoes.filter(q => q.texto).length;
    $("#resumo-preview").textContent = `${questoes.length} questão(ões) detectada(s), ${comTexto} com texto de apoio. ${prontas} pronta(s) para importar; revise enunciados, alternativas, matéria e gabarito.`;
    $("#lista-preview").innerHTML = questoes.map((q, i) => `
      <details class="preview-questao" data-i="${i}" ${(primeira ? i < 3 : abertos.has(String(i))) ? "open" : ""}>
        <summary><strong>Questão ${q.numero}</strong>
          <span class="tag ${LETRAS.includes(q.gabarito) ? "tag-ok" : "tag-pendente"}">${q.gabarito ? "Gabarito " + esc(q.gabarito) : "Gabarito pendente"}</span>
          <span class="nota" style="margin:0">${esc(q.materia || "sem matéria")}</span>
          ${q.texto ? `<span class="tag">com texto de apoio</span>` : ""}${q.imagem ? `<span class="tag">com imagem</span>` : ""}
          ${!q.enunciado.trim() ? `<span class="tag tag-pendente">sem enunciado</span>` : ""}</summary>
        <div class="preview-corpo">
          <label>Texto de apoio (opcional)<textarea rows="4" data-field="texto" data-i="${i}" placeholder="Texto, poema, trecho ou dados que a questão usa">${esc(q.texto)}</textarea></label>
          <label>Enunciado<textarea rows="3" data-field="enunciado" data-i="${i}">${esc(q.enunciado)}</textarea></label>
          <div class="alternativas-preview">
            ${q.alternativas.map((a, j) => `<label><span>${LETRAS[j]}</span><textarea rows="2" data-alt="${LETRAS[j]}" data-i="${i}">${esc(a)}</textarea></label>`).join("")}
          </div>
          <div class="campos-duplos">
            <label>Matéria ou área<input list="dl-mat" data-field="materia" data-i="${i}" value="${esc(q.materia)}"></label>
            <label>Gabarito<select data-field="gabarito" data-i="${i}"><option value="">Não identificado</option>${LETRAS.slice(0, q.alternativas.length).map(l => `<option ${q.gabarito === l ? "selected" : ""}>${l}</option>`).join("")}</select></label>
            <label>Assunto (opcional)<input data-field="assunto" data-i="${i}" value="${esc(q.assunto)}" placeholder="Ex.: Ecologia"></label>
          </div>
          <label>Imagem da questão (opcional): escolha um arquivo
            <input type="file" accept="image/*" data-imgfile="${i}">
          </label>
          ${q.imagem ? `<div class="acoes-linha"><img src="${esc(q.imagem)}" alt="Imagem da questão ${q.numero}" style="max-width:240px;max-height:160px;border-radius:8px;border:1px solid var(--linha)"><button type="button" class="link" data-rmimg="${i}">remover imagem</button></div>` : ""}
          <label>Ou caminho de uma imagem já enviada ao site (ex.: img/figura1.png)<input data-field="imagem" data-i="${i}" value="${esc(q.imagem.startsWith("data:") ? "" : q.imagem)}" placeholder="img/figura1.png"></label>
          <div class="acoes-linha">
            <label style="display:flex;gap:.5rem;align-items:center;font-weight:600">Usar este texto e imagem também nas questões
              <input data-copy-input="${i}" placeholder="ex.: 2, 3 ou 4-6" style="width:9rem"></label>
            <button type="button" class="btn mini" data-copy="${i}">Copiar</button>
          </div>
          <p class="nota" style="margin:0">Origem: ${esc(q.fonte)}${q.compart ? ` · o PDF indica texto compartilhado pelas questões ${q.compart.join(", ")}` : ""}.</p>
        </div>
      </details>`).join("");
  }

  function lerCampo(e) {
    const t = e.target;
    if (t.dataset.i === undefined || t.dataset.imgfile !== undefined) return;
    const q = questoes[Number(t.dataset.i)];
    if (!q) return;
    if (t.dataset.alt) q.alternativas[LETRAS.indexOf(t.dataset.alt)] = t.value.trim();
    else if (t.dataset.field === "imagem") { if (t.value.trim() || !q.imagem.startsWith("data:")) q.imagem = t.value.trim(); }
    else if (t.dataset.field) q[t.dataset.field] = t.value;
    if (e.type === "change" && ["gabarito", "materia", "texto", "imagem"].includes(t.dataset.field)) renderPreview();
  }

  function listaNumeros(txt) {
    const nums = new Set();
    String(txt || "").split(/[,;\s]+/).filter(Boolean).forEach(p => {
      const m = p.match(/^(\d+)(?:\s*[-–a]\s*(\d+))?$/i);
      if (!m) return;
      const a = Number(m[1]), b = Number(m[2] || m[1]);
      for (let n = a; n <= b && n - a < 100; n++) nums.add(n);
    });
    return nums;
  }

  function aoClicar(e) {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.rmimg !== undefined) { questoes[Number(b.dataset.rmimg)].imagem = ""; renderPreview(); return; }
    if (b.dataset.copy !== undefined) {
      const i = Number(b.dataset.copy), orig = questoes[i];
      const alvos = listaNumeros(($(`[data-copy-input="${i}"]`) || {}).value);
      let n = 0;
      questoes.forEach(q => {
        if (q === orig || !alvos.has(q.numero)) return;
        if (orig.texto) q.texto = orig.texto;
        if (orig.imagem) q.imagem = orig.imagem;
        n++;
      });
      toast(n ? `Texto/imagem copiado(s) para ${n} questão(ões).` : "Nenhuma questão encontrada com esses números.");
      if (n) renderPreview();
    }
  }

  async function aoTrocarArquivo(e) {
    const t = e.target;
    if (t.dataset.imgfile === undefined || !t.files[0]) return;
    try {
      questoes[Number(t.dataset.imgfile)].imagem = await reduzirImagem(t.files[0]);
      renderPreview();
    } catch (err) { toast("Não consegui ler essa imagem. Tente um arquivo PNG ou JPG."); }
  }

  // Aceita matéria (Física) ou área de conhecimento (Ciências da Natureza)
  function resolverMateria(valor) {
    const v = String(valor || "").trim();
    if (MATERIA_AREA[v]) return { materia: v, area: "" };
    const a = areaPorNome(v);
    if ($("#etapa").value !== "Personalizado" && a) return { materia: "", area: a.id };
    return { materia: v, area: "" };
  }
  const erroMateria = q => ($("#etapa").value === "Personalizado" ? null
    : (MATERIA_AREA[q.materia.trim()] || areaPorNome(q.materia) ? null : `matéria ou área “${q.materia}” não reconhecida`));

  function importarNoBanco() {
    const etapa = $("#etapa").value;
    const validas = questoes.filter(pronta).filter(q => (etapa === "Personalizado" || q.alternativas.length === 5) && !erroMateria(q));
    if (!validas.length) { toast("Nenhuma questão pronta. Confira matéria (da lista, fora da etapa Personalizado), as alternativas e o gabarito."); return; }
    let existentes = [];
    try { existentes = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch (e) { /* vazio */ }
    if (!Array.isArray(existentes)) existentes = [];
    const novas = validas.map(q => ({
      id: `pdf-${etapa.toLowerCase().replace(/\s/g, "")}-${q.ano || "sem-ano"}-${q.numero}-${Date.now().toString(36)}`,
      etapa, ...resolverMateria(q.materia), ano: q.ano, fonte: q.fonte, assunto: q.assunto, texto: q.texto, imagem: q.imagem || "",
      enunciado: q.enunciado, alternativas: q.alternativas, gabarito: q.gabarito, comentario: "", exemplo: false
    }));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(existentes.concat(novas)));
      toast(`${novas.length} questão(ões) adicionada(s) ao banco deste navegador.`);
      const ids = new Set(validas);
      questoes = questoes.filter(q => !ids.has(q));
      renderPreview();
    } catch (e) { toast("Não foi possível salvar: o armazenamento do navegador pode estar cheio (imagens grandes ocupam espaço)."); }
  }

  function exportarRascunho() {
    const blob = new Blob([JSON.stringify({ etapa: $("#etapa").value, ano: Number($("#ano").value) || null, questoes }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = "simulado-plus-rascunho-importacao.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const status = (t) => { $("#status-pdf").textContent = t; };
  function processarTexto(texto, origem) {
    $("#texto-manual").value = texto;
    questoes = separarQuestoes(texto);
    status(questoes.length
      ? `${origem}Detectei ${questoes.length} questão(ões). Confira antes de importar.`
      : `${origem}Não encontrei questões completas com todas as alternativas. Verifique o texto (PDF escaneado precisa de OCR) ou a etapa selecionada.`);
    $("#lista-preview").innerHTML = "";
    aplicarGabarito();
  }

  async function lerFonte() {
    const arq = $("#arquivo").files[0], url = $("#pdf-url").value.trim();
    if (!arq && !url) { status("Escolha um PDF ou informe um link direto."); return; }
    const btn = $("#btn-extrair"); btn.disabled = true;
    try {
      status("Lendo…");
      const r = arq
        ? await PDFTexto.extrair(arq, (p, t) => status(`Lendo página ${p} de ${t}…`))
        : await PDFTexto.extrairDeUrl(url, { etapa: $("#etapa").value, ano: Number($("#ano").value) || null });
      if (r.texto.trim().length < 80) { status("Quase nenhum texto foi lido. Se o PDF for digitalizado (imagem), é preciso OCR."); return; }
      processarTexto(r.texto, r.paginas ? `${r.paginas} página(s). ` : "");
    } catch (e) { status(e.message || "Falha ao ler o PDF."); }
    finally { btn.disabled = false; }
  }

  function iniciar() {
    $("#etapa").innerHTML = ETAPAS.map(e => `<option value="${esc(e.id)}" ${e.id === ETAPA_PADRAO ? "selected" : ""}>${esc(e.nome)}</option>`).join("");
    $("#dl-mat").innerHTML = MATERIAS_PADRAO.concat(AREAS.map(a => a.nome)).map(m => `<option value="${esc(m)}">`).join("");
    const lm = $("#materia").closest("label");
    if (lm && lm.firstChild && lm.firstChild.nodeType === 3) lm.firstChild.textContent = "Matéria ou área padrão ";
    // Campo extra (matéria por faixa de questão), inserido aqui para não precisar editar o HTML
    if (!$("#faixas")) {
      const l = document.createElement("label");
      l.innerHTML = `Matéria por faixa de questão (opcional)
        <textarea id="faixas" rows="2" placeholder="Ex.: 1-22 Matemática; 23-45 Ciências da Natureza"></textarea>
        <span class="nota" style="margin:0;font-weight:400">Use quando a prova mistura matérias. Em cada faixa você pode colocar uma matéria (Física) ou só a área (Ciências da Natureza). Sem isso, todas as questões recebem a matéria ou área padrão acima.</span>`;
      $(".campos-duplos").insertAdjacentElement("afterend", l);
    }
    $("#btn-extrair").addEventListener("click", lerFonte);
    $("#btn-processar-texto").addEventListener("click", () => processarTexto($("#texto-manual").value, ""));
    $("#btn-aplicar-gabarito").addEventListener("click", aplicarGabarito);
    $("#btn-salvar-questoes").addEventListener("click", importarNoBanco);
    $("#btn-exportar-rascunho").addEventListener("click", exportarRascunho);
    $("#lista-preview").addEventListener("change", e => { lerCampo(e); aoTrocarArquivo(e); });
    $("#lista-preview").addEventListener("input", lerCampo);
    $("#lista-preview").addEventListener("click", aoClicar);
  }
  iniciar();
})();

/* Importador assistido de provas para o Simulado+.
   A extração gera rascunhos: confira texto, alternativas e gabarito antes de salvar. */
(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const LETRAS = ["A", "B", "C", "D", "E"];
  const STORAGE_KEY = "ssa2.questoes";
  let questoes = [];

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let tt;
  const toast = msg => { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("on"), 4000); };
  const norm = s => String(s || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").trim();
  const nAlt = () => ($("#etapa").value === "Personalizado" ? 4 : 5);

  // Leitura flexível de gabaritos: "01-C", "1) C", "Questão 1: C", "1 C 2 A".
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

  function separarQuestoes(texto) {
    const linhas = String(texto || "").replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n").map(l => l.replace(/[ \t]+/g, " ").trim());
    const inicios = [];
    const rxInicio = /^(?:quest(?:ão|ao)\s*)?(\d{1,3})\s*[-–.):]\s*(.*)$/i;
    linhas.forEach((linha, i) => {
      const m = linha.match(rxInicio);
      if (m && Number(m[1]) >= 1 && Number(m[1]) <= 200) inicios.push({ idx: i, numero: Number(m[1]) });
    });
    // Prioriza a sequência numérica mais longa (evita confundir listas do texto com questões).
    let melhor = [];
    for (let i = 0; i < inicios.length; i++) {
      const seq = [inicios[i]];
      let ultimo = inicios[i].numero;
      for (let j = i + 1; j < inicios.length; j++) {
        const n = inicios[j].numero;
        if (n === ultimo + 1 || (n > ultimo + 1 && n - ultimo <= 2)) { seq.push(inicios[j]); ultimo = n; }
      }
      if (seq.length > melhor.length) melhor = seq;
    }
    if (melhor.length < 2) melhor = inicios;
    const saida = [];
    const rxAlt = /^\s*(?:\(([A-E])\)|([A-E])\s*[).:\-])\s*(.*)$/i;
    const n = nAlt();
    melhor.forEach((inicio, pos) => {
      const fim = melhor[pos + 1] ? melhor[pos + 1].idx : linhas.length;
      const bloco = linhas.slice(inicio.idx, fim).filter(Boolean);
      if (!bloco.length) return;
      bloco[0] = bloco[0].replace(/^(?:quest(?:ão|ao)\s*)?\d{1,3}\s*[-–.):]\s*/i, "");
      const alternativas = { A: [], B: [], C: [], D: [], E: [] };
      let atual = null; const antes = [];
      for (const linha of bloco) {
        const m = linha.match(rxAlt);
        if (m) { atual = (m[1] || m[2]).toUpperCase(); alternativas[atual].push(m[3] || ""); }
        else if (atual) alternativas[atual].push(linha);
        else antes.push(linha);
      }
      const alts = LETRAS.map(l => norm(alternativas[l].join(" ")));
      if (alts.slice(0, n).every(Boolean)) {
        const etapa = $("#etapa").value, ano = $("#ano").value;
        saida.push({
          numero: inicio.numero, enunciado: norm(antes.join("\n")),
          alternativas: alts.slice(0, n === 4 && alts[4] ? 5 : n), gabarito: "",
          materia: $("#materia").value.trim(), etapa, ano: Number(ano) || null,
          fonte: `Prova ${etapa}${ano ? " " + ano : ""} — questão ${inicio.numero}`,
          assunto: "", texto: "", imagem: "", comentario: ""
        });
      }
    });
    return saida;
  }

  function materiasLista() { return etapaPers() ? [] : MATERIAS_PADRAO; }
  const etapaPers = () => $("#etapa").value === "Personalizado";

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
    const prontas = questoes.filter(pronta).length;
    $("#resumo-preview").textContent = `${questoes.length} questão(ões) detectada(s). ${prontas} pronta(s) para importar; revise enunciados, alternativas, matéria e gabarito.`;
    $("#lista-preview").innerHTML = questoes.map((q, i) => `
      <details class="preview-questao" ${i < 3 ? "open" : ""}>
        <summary><strong>Questão ${q.numero}</strong><span class="tag ${LETRAS.includes(q.gabarito) ? "tag-ok" : "tag-pendente"}">${q.gabarito ? "Gabarito " + esc(q.gabarito) : "Gabarito pendente"}</span><span class="nota" style="margin:0">${esc(q.materia || "sem matéria")}</span></summary>
        <div class="preview-corpo">
          <label>Enunciado<textarea rows="4" data-field="enunciado" data-i="${i}">${esc(q.enunciado)}</textarea></label>
          <div class="alternativas-preview">
            ${q.alternativas.map((a, j) => `<label><span>${LETRAS[j]}</span><textarea rows="2" data-alt="${LETRAS[j]}" data-i="${i}">${esc(a)}</textarea></label>`).join("")}
          </div>
          <div class="campos-duplos">
            <label>Matéria<input list="dl-mat" data-field="materia" data-i="${i}" value="${esc(q.materia)}"></label>
            <label>Gabarito<select data-field="gabarito" data-i="${i}"><option value="">Não identificado</option>${LETRAS.slice(0, q.alternativas.length).map(l => `<option ${q.gabarito === l ? "selected" : ""}>${l}</option>`).join("")}</select></label>
            <label>Assunto (opcional)<input data-field="assunto" data-i="${i}" value="${esc(q.assunto)}" placeholder="Ex.: Ecologia"></label>
          </div>
          <p class="nota" style="margin:0">Origem: ${esc(q.fonte)}. Se houver texto-base comum, imagem, tabela ou gráfico que não foi extraído, corrija antes de importar.</p>
        </div>
      </details>`).join("");
  }

  function lerCampo(e) {
    const t = e.target;
    if (t.dataset.i === undefined) return;
    const q = questoes[Number(t.dataset.i)];
    if (!q) return;
    if (t.dataset.alt) q.alternativas[LETRAS.indexOf(t.dataset.alt)] = t.value.trim();
    else if (t.dataset.field) q[t.dataset.field] = t.value;
    if (e.type === "change" && (t.dataset.field === "gabarito" || t.dataset.field === "materia")) renderPreview();
  }

  function erroMateria(q) {
    if ($("#etapa").value === "Personalizado") return null;
    return MATERIA_AREA[q.materia.trim()] ? null : `matéria “${q.materia}” não é uma das matérias da etapa`;
  }

  function importarNoBanco() {
    const etapa = $("#etapa").value;
    const validas = questoes.filter(pronta).filter(q => {
      if (etapa !== "Personalizado" && q.alternativas.length !== 5) return false;
      return !erroMateria(q);
    });
    if (!validas.length) { toast("Nenhuma questão pronta. Confira matéria (da lista, fora da etapa Personalizado), as alternativas e o gabarito."); return; }
    let existentes = [];
    try { existentes = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch (e) { /* vazio */ }
    if (!Array.isArray(existentes)) existentes = [];
    const novas = validas.map(q => ({
      id: `pdf-${etapa.toLowerCase().replace(/\s/g, "")}-${q.ano || "sem-ano"}-${q.numero}-${Date.now().toString(36)}`,
      etapa, materia: q.materia.trim(), ano: q.ano, fonte: q.fonte, assunto: q.assunto, texto: q.texto, imagem: "",
      enunciado: q.enunciado, alternativas: q.alternativas, gabarito: q.gabarito, comentario: "", exemplo: false
    }));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(existentes.concat(novas)));
      toast(`${novas.length} questão(ões) adicionada(s) ao banco deste navegador.`);
      const ids = new Set(validas);
      questoes = questoes.filter(q => !ids.has(q));
      renderPreview();
    } catch (e) { toast("Não foi possível salvar: o armazenamento do navegador pode estar cheio."); }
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
    aplicarGabarito();
    renderPreview();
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
    $("#dl-mat").innerHTML = MATERIAS_PADRAO.map(m => `<option value="${esc(m)}">`).join("");
    $("#btn-extrair").addEventListener("click", lerFonte);
    $("#btn-processar-texto").addEventListener("click", () => processarTexto($("#texto-manual").value, ""));
    $("#btn-aplicar-gabarito").addEventListener("click", aplicarGabarito);
    $("#btn-salvar-questoes").addEventListener("click", importarNoBanco);
    $("#btn-exportar-rascunho").addEventListener("click", exportarRascunho);
    $("#lista-preview").addEventListener("change", lerCampo);
    $("#lista-preview").addEventListener("input", lerCampo);
  }
  iniciar();
})();

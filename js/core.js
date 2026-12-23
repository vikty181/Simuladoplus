/* ==========================================================
   Simulado+ — núcleo
   Utilidades, armazenamento no navegador, banco de questões,
   navegação e trechos de interface usados por várias telas.
   Sem dependências: roda abrindo o index.html.
   ========================================================== */
(() => {
  "use strict";

  const SP = window.SP = {
    views: {},                                   // nome da tela → função que desenha
    acoes: {},                                   // data-act → função
    ouvintes: { click: [], change: [], input: [], submit: [] },
    S: null
  };

  const LETRAS = ["A", "B", "C", "D", "E"];
  const LS = {
    custom: "ssa2.questoes", hist: "ssa2.historico", prefs: "ssa2.prefs",
    erros: "ssa2.erros", editais: "ssa2.editais", ia: "ssa2.ia",
    ajustesIA: "ssa2.ia.ajustes", tema: "ssa2.tema"
  };
  const app = document.getElementById("app");
  Object.assign(SP, { LETRAS, LS, app });

  /* ---------- utilidades ---------- */
  const $ = (sel, raiz = document) => raiz.querySelector(sel);
  const $$ = (sel, raiz = document) => Array.from(raiz.querySelectorAll(sel));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
  const pad = (n) => String(n).padStart(2, "0");
  const plural = (n, um, varios) => (n === 1 ? um : varios);
  const pct = (a, t) => (t ? Math.round((a / t) * 100) : 0);
  const cortar = (s, n) => (s.length > n ? s.slice(0, n - 1).trim() + "…" : s);
  const fmtN = (n) => `${n} ${plural(n, "questão", "questões")}`;
  const fmtData = (iso) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  const fmtTempo = (seg) => {
    seg = Math.max(0, Math.round(seg));
    const h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = seg % 60;
    return (h ? h + ":" : "") + pad(m) + ":" + pad(s);
  };
  const embaralhar = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const alternar = (arr, valor, ligado) => {
    const i = arr.indexOf(valor);
    if (ligado && i < 0) arr.push(valor);
    if (!ligado && i >= 0) arr.splice(i, 1);
  };
  const novoId = (pref = "nav") => pref + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  Object.assign(SP, { $, $$, esc, pad, plural, pct, cortar, fmtN, fmtData, fmtTempo, embaralhar, alternar, novoId, norm });

  /* ---------- armazenamento no navegador ---------- */
  function lerLS(chave, padrao) {
    try {
      const v = localStorage.getItem(chave);
      return v ? JSON.parse(v) : padrao;
    } catch (e) { return padrao; }
  }
  function gravarLS(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); return true; }
    catch (e) { toast("Não foi possível salvar no navegador (armazenamento cheio ou bloqueado)."); return false; }
  }
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("on"), 4200);
  }
  Object.assign(SP, { lerLS, gravarLS, toast });

  /* ---------- diálogos ---------- */
  function confirmar(msg, ok = "Confirmar", cancelar = "Voltar") {
    return new Promise(resolve => {
      const d = document.createElement("dialog");
      d.className = "dlg";
      d.innerHTML = `<form method="dialog">
        <p>${esc(msg)}</p>
        <div class="dlg-acoes">
          <button class="btn suave" value="nao">${esc(cancelar)}</button>
          <button class="btn primario" value="sim" autofocus>${esc(ok)}</button>
        </div></form>`;
      d.addEventListener("close", () => { resolve(d.returnValue === "sim"); d.remove(); });
      document.body.appendChild(d);
      d.showModal();
    });
  }
  function perguntar(msg, valor = "", ok = "Salvar") {
    return new Promise(resolve => {
      const d = document.createElement("dialog");
      d.className = "dlg";
      d.innerHTML = `<form method="dialog">
        <label>${esc(msg)}<input type="text" maxlength="120" value="${esc(valor)}"></label>
        <div class="dlg-acoes">
          <button class="btn suave" value="nao" formnovalidate>Cancelar</button>
          <button class="btn primario" value="sim">${esc(ok)}</button>
        </div></form>`;
      let texto = "";
      d.addEventListener("close", () => { resolve(d.returnValue === "sim" ? texto.trim() : null); d.remove(); });
      d.querySelector("form").addEventListener("submit", () => { texto = d.querySelector("input").value; });
      document.body.appendChild(d);
      d.showModal();
      d.querySelector("input").select();
    });
  }
  function baixar(nome, texto) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  Object.assign(SP, { confirmar, perguntar, baixar });

  /* ---------- tema (automático, claro, escuro) ---------- */
  function aplicarTema() {
    const t = lerLS(LS.tema, "auto");
    if (t === "auto") document.documentElement.removeAttribute("data-tema");
    else document.documentElement.setAttribute("data-tema", t);
    const b = $("#btn-tema");
    if (b) b.textContent = { auto: "Tema: automático", claro: "Tema: claro", escuro: "Tema: escuro" }[t];
  }
  aplicarTema();

  /* ---------- banco de questões ---------- */
  let custom = lerLS(LS.custom, []);
  if (!Array.isArray(custom)) custom = [];
  let cache = null;
  const invalidar = () => { cache = null; };

  const etapaDe = (q) => (ETAPA_IDS.includes(q && q.etapa) ? q.etapa : ETAPA_PADRAO);

  function validarQuestao(q) {
    if (!q || typeof q !== "object") return "formato inválido";
    const etapa = etapaDe(q);
    const mat = String(q.materia || "").trim();
    const soArea = !mat && etapa !== "Personalizado" && !!AREA_POR_ID[q.area];
    if (!mat && !soArea) return "sem matéria ou área de conhecimento";
    if (mat && etapa !== "Personalizado" && !MATERIA_AREA[mat]) {
      return `matéria desconhecida (“${mat}”). Em ${etapa} use uma matéria da lista, ou escolha a etapa Personalizado`;
    }
    if (!q.enunciado || !String(q.enunciado).trim()) return "sem enunciado";
    const alts = Array.isArray(q.alternativas) ? q.alternativas : [];
    const n = alts.length;
    const okN = etapa === "Personalizado" ? (n === 4 || n === 5) : n === 5;
    if (!okN || alts.some(a => !String(a).trim())) {
      return etapa === "Personalizado" ? "precisa de 4 ou 5 alternativas preenchidas" : "precisa de 5 alternativas preenchidas";
    }
    if (!LETRAS.slice(0, n).includes(String(q.gabarito).toUpperCase())) return `gabarito deve ser uma letra de A a ${LETRAS[n - 1]}`;
    return null;
  }

  function limpar(q, origem) {
    let materia = String(q.materia || "").trim();
    let area = AREA_POR_ID[q.area] ? q.area : "";
    if (MATERIA_AREA[materia]) area = MATERIA_AREA[materia].id;
    else if (!materia && area && AREA_POR_ID[area].materias.length === 1) materia = AREA_POR_ID[area].materias[0];
    return {
      id: String(q.id),
      etapa: etapaDe(q),
      materia, area,
      ano: q.ano ? Number(q.ano) : null,
      fonte: q.fonte ? String(q.fonte) : "",
      assunto: q.assunto ? String(q.assunto) : "",
      texto: q.texto ? String(q.texto) : "",
      imagem: q.imagem ? String(q.imagem) : "",
      enunciado: String(q.enunciado),
      alternativas: q.alternativas.map(String),
      gabarito: String(q.gabarito).toUpperCase(),
      comentario: q.comentario ? String(q.comentario) : "",
      dificuldade: ["facil", "media", "dificil"].includes(q.dificuldade) ? q.dificuldade : "",
      alerta: q.alerta ? String(q.alerta) : "",
      ia: !!q.ia,
      exemplo: !!q.exemplo,
      origem
    };
  }

  function todas() {
    if (cache) return cache;
    const mapa = new Map();
    const arquivo = typeof BANCO_QUESTOES !== "undefined" ? BANCO_QUESTOES : [];
    arquivo.forEach((q, i) => {
      const erro = validarQuestao(q);
      if (erro) { console.warn(`questoes.js, item ${i + 1} ignorado: ${erro}`); return; }
      const id = q.id != null ? q.id : "arquivo-" + i;
      mapa.set(String(id), limpar({ ...q, id }, "arquivo"));
    });
    custom.forEach(q => {
      if (!validarQuestao(q)) mapa.set(String(q.id), limpar(q, "navegador"));
    });
    cache = Array.from(mapa.values());
    return cache;
  }

  function salvarCustom(nova) {
    const backup = custom;
    custom = nova;
    if (!gravarLS(LS.custom, custom)) { custom = backup; return false; }
    invalidar();
    return true;
  }

  function adicionarQuestoes(lista) {
    const novas = lista.map(q => ({ ...q, id: q.id ? String(q.id) : novoId() }));
    const ids = new Set(novas.map(q => q.id));
    if (!salvarCustom(custom.filter(q => !ids.has(String(q.id))).concat(novas))) return 0;
    const cfg = SP.S.cfg;
    if (cfg.etapa === "Personalizado") {
      novas.forEach(q => { if (etapaDe(q) === "Personalizado" && !cfg.materias.includes(q.materia)) cfg.materias.push(q.materia); });
      gravarLS(LS.prefs, cfg);
    }
    return novas.length;
  }

  /* matérias e áreas disponíveis em cada etapa */
  function materiasDaEtapa(etapa) {
    if (etapa === "Personalizado") {
      return Array.from(new Set(todas().filter(q => q.etapa === "Personalizado").map(q => q.materia))).sort((a, b) => a.localeCompare(b, "pt-BR"));
    }
    return MATERIAS_PADRAO.concat(AREAS_SO_AREA.map(a => AREA_TOKEN(a.id)));
  }
  function areasDaEtapa(etapa) {
    if (etapa === "Personalizado") return [{ ...AREA_PERSONALIZADA, materias: materiasDaEtapa(etapa), sempreLista: true }];
    return AREAS;
  }
  const daEtapa = (q, etapa) => (q.exemplo ? etapa !== "Personalizado" : q.etapa === etapa);

  Object.assign(SP, {
    custom: () => custom, salvarCustom, adicionarQuestoes, invalidar, todas, validarQuestao,
    materiasDaEtapa, areasDaEtapa, daEtapa, etapaDe
  });

  /* ---------- estado ---------- */
  function carregarPrefs() {
    const p = Object.assign(
      { etapa: ETAPA_PADRAO, materias: null, anos: [], qtd: 20, ordem: "aleatoria", modo: "final",
        tempo: false, minutos: 60, exemplos: null, usarIA: true, usarProvas: true },
      lerLS(LS.prefs, {})
    );
    p.etapa = ETAPA_IDS.includes(p.etapa) ? p.etapa : ETAPA_PADRAO;
    p.anos = Array.isArray(p.anos) ? p.anos.map(Number).filter(Boolean) : [];
    p.qtd = Math.max(1, parseInt(p.qtd, 10) || 20);
    p.minutos = Math.max(1, parseInt(p.minutos, 10) || 60);
    return p;
  }
  function normalizarMaterias(cfg) {
    const disp = materiasDaEtapa(cfg.etapa);
    if (!Array.isArray(cfg.tokensVistos)) cfg.tokensVistos = [];
    // opções "só da área" entram marcadas na primeira vez que aparecem
    const novos = disp.filter(m => m.startsWith("@area:") && !cfg.tokensVistos.includes(m));
    // Personalizado ainda sem questões: não mexe na seleção (senão ela seria apagada ao voltar para SSA/ENEM)
    if (!disp.length && Array.isArray(cfg.materias)) return;
    if (!Array.isArray(cfg.materias)) { cfg.materias = disp.slice(); }
    else {
      novos.forEach(m => cfg.materias.push(m));
      const f = cfg.materias.filter(m => disp.includes(m));
      cfg.materias = (f.length || !cfg.materias.length) ? f : disp.slice();
    }
    novos.forEach(m => cfg.tokensVistos.push(m));
  }
  const S = SP.S = {
    view: "home",
    cfg: carregarPrefs(),
    sim: null,
    resultado: null,
    filtroRev: "todas",
    banco: { busca: "", materia: "", etapa: "", origem: "", limite: 100 },
    histEtapa: ""
  };
  normalizarMaterias(S.cfg);
  SP.normalizarMaterias = normalizarMaterias;

  // chave usada nos filtros: a matéria, ou "@area:id" quando a questão só tem a área
  const chaveMat = (q) => q.materia || AREA_TOKEN(q.area);
  function rotuloMateria(q) {
    return q.materia || (AREA_POR_ID[q.area] ? AREA_CURTO[q.area] + " (só área)" : "—");
  }
  const usarExemplos = (cfg) => (cfg.exemplos === null
    ? !todas().some(q => !q.exemplo && q.etapa === cfg.etapa)
    : cfg.exemplos);
  const origemOk = (q, cfg) => (q.exemplo ? true : (q.ia ? cfg.usarIA : cfg.usarProvas));

  function filtrar(cfg, { ignorarMateria = false } = {}) {
    const ex = usarExemplos(cfg);
    return todas().filter(q =>
      (!q.exemplo || ex) &&
      daEtapa(q, cfg.etapa) &&
      origemOk(q, cfg) &&
      (ignorarMateria || cfg.materias.includes(chaveMat(q))) &&
      (!cfg.anos.length || cfg.anos.includes(q.ano))
    );
  }
  Object.assign(SP, { usarExemplos, filtrar, chaveMat, rotuloMateria });

  /* ---------- caderno de erros ---------- */
  const lerErros = () => { const e = lerLS(LS.erros, {}); return e && typeof e === "object" && !Array.isArray(e) ? e : {}; };
  Object.assign(SP, { lerErros });

  /* ---------- navegação ---------- */
  const VIEWS_COM_HASH = ["home", "ia", "banco", "erros", "historico"];
  function ir(view, opts) {
    if (S.view === "sim" && view !== "sim" && S.sim) clearInterval(S.sim.timer);
    S.view = view;
    const dono = (view === "sim" || view === "resultado") ? "home" : view;
    $$("#nav [data-view]").forEach(b => b.classList.toggle("ativo", b.dataset.view === dono));
    const fn = SP.views[view];
    if (!fn) { app.innerHTML = `<section class="pagina"><div class="vazio">Tela não encontrada.</div></section>`; return; }
    fn(opts);
    window.scrollTo(0, 0);
    if (VIEWS_COM_HASH.includes(view)) {
      try { history.replaceState(null, "", "#" + view); } catch (e) { /* ignora */ }
    }
  }
  SP.ir = ir;

  /* ---------- trechos de interface compartilhados ---------- */
  const ROTULO_DIF = { facil: "Fácil", media: "Média", dificil: "Difícil" };

  function tagsQuestao(q) {
    const area = AREA_POR_ID[q.area] || areaDaMateria(q.materia);
    return `
      <span class="tag">${esc(q.materia || area.nome)}</span>
      ${q.etapa === "Personalizado" || !q.materia ? "" : `<span class="tag suave">${esc(area.nome)}</span>`}
      ${q.assunto ? `<span class="tag suave">${esc(q.assunto)}</span>` : ""}
      ${q.ano ? `<span class="tag suave">Prova de ${q.ano}</span>` : ""}
      ${q.dificuldade ? `<span class="tag suave">${ROTULO_DIF[q.dificuldade]}</span>` : ""}
      ${q.ia ? `<span class="tag ia">Gerada por IA</span>` : ""}
      ${q.exemplo ? `<span class="tag aviso">Exemplo: não é da UPE</span>` : ""}`;
  }

  function htmlQuestaoRevisao(q, resp, marcas) {
    return `
      ${q.texto ? `<div class="texto-base">${esc(q.texto)}</div>` : ""}
      ${q.imagem ? `<figure class="figura"><img src="${esc(q.imagem)}" alt="Figura da questão" loading="lazy"></figure>` : ""}
      <p class="enunciado">${esc(q.enunciado)}</p>
      <div class="alts">
        ${q.alternativas.map((txt, k) => {
          const L = LETRAS[k];
          let cls = "alt estatica";
          let nota = "";
          if (L === q.gabarito) { cls += " certa"; nota = resp === L ? "Sua resposta e o gabarito" : "Gabarito"; }
          else if (L === resp) { cls += " errada"; nota = "Sua resposta"; }
          else if (marcas && marcas[L]) { cls += " errada"; nota = `Você marcou ${marcas[L]}×`; }
          return `<div class="${cls}"><span class="bolha">${L}</span><span class="alt-txt">${esc(txt)}</span>${nota ? `<em class="nota-alt">${nota}</em>` : ""}</div>`;
        }).join("")}
      </div>
      ${q.alerta ? `<div class="alerta-ia"><strong>Atenção:</strong> ${esc(q.alerta)}</div>` : ""}
      ${q.comentario ? `<div class="feedback"><strong>Comentário</strong><p>${esc(q.comentario)}</p></div>` : ""}
      ${q.fonte ? `<p class="fonte">Fonte: ${esc(q.fonte)}</p>` : ""}
      ${q.ia ? `<p class="fonte">Questão criada por IA: confira o gabarito antes de confiar nela.</p>` : ""}`;
  }

  function htmlBarras(porMat) {
    const grupos = AREAS.map(a => ({ nome: a.nome, ms: a.materias.filter(m => porMat[m] && porMat[m].t) }));
    const outras = Object.keys(porMat).filter(m => !MATERIA_AREA[m] && porMat[m].t).sort((a, b) => a.localeCompare(b, "pt-BR"));
    grupos.push({ nome: AREA_PERSONALIZADA.nome, ms: outras });
    return grupos.map(g => {
      if (!g.ms.length) return "";
      return `<div class="grupo-barras"><h3>${esc(g.nome)}</h3>
        ${g.ms.map(m => {
          const v = porMat[m], p = pct(v.a, v.t);
          return `<div class="barra-linha">
            <span>${esc(m)}</span>
            <div class="trilho" role="img" aria-label="${p}% de acertos em ${esc(m)}"><i style="width:${p}%"></i></div>
            <span class="bl-val">${v.a}/${v.t} (${p}%)</span>
          </div>`;
        }).join("")}</div>`;
    }).join("");
  }
  function htmlBarrasAreas(porArea) {
    const linhas = AREAS.filter(a => porArea[a.id] && porArea[a.id].t).map(a => {
      const v = porArea[a.id], p = pct(v.a, v.t);
      return `<div class="barra-linha">
        <span>${esc(AREA_CURTO[a.id])}</span>
        <div class="trilho" role="img" aria-label="${p}% de acertos em ${esc(a.nome)}"><i style="width:${p}%"></i></div>
        <span class="bl-val">${v.a}/${v.t} (${p}%)</span>
      </div>`;
    });
    return linhas.length ? `<div class="grupo-barras">${linhas.join("")}</div>` : "";
  }
  Object.assign(SP, { tagsQuestao, htmlQuestaoRevisao, htmlBarras, htmlBarrasAreas, ROTULO_DIF });

  /* ---------- eventos centrais ---------- */
  $("#nav").addEventListener("click", async e => {
    const b = e.target.closest("[data-view]");
    if (!b) return;
    if (S.view === "sim" && S.sim && b.dataset.view !== "sim") {
      if (!(await confirmar("Sair do simulado agora? Suas respostas serão perdidas.", "Sair", "Continuar simulado"))) return;
    }
    ir(b.dataset.view);
  });

  const btnTema = $("#btn-tema");
  if (btnTema) btnTema.addEventListener("click", () => {
    const ordem = ["auto", "claro", "escuro"];
    const atual = lerLS(LS.tema, "auto");
    gravarLS(LS.tema, ordem[(ordem.indexOf(atual) + 1) % ordem.length]);
    aplicarTema();
  });

  app.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    for (const h of SP.ouvintes.click) { if (h(e, b)) return; }
    const f = SP.acoes[b.dataset.act];
    if (f) f(b, e);
  });
  ["change", "input", "submit"].forEach(tipo => {
    app.addEventListener(tipo, e => { for (const h of SP.ouvintes[tipo]) { if (h(e)) return; } });
  });

  window.addEventListener("beforeunload", e => {
    if (S.view === "sim" && S.sim) { e.preventDefault(); e.returnValue = ""; }
  });

  // Botão voltar / links com #ia, #banco… (não interrompe um simulado em andamento)
  window.addEventListener("hashchange", () => {
    const h = (location.hash || "").replace("#", "");
    if (VIEWS_COM_HASH.includes(h) && SP.views[h] && h !== S.view && S.view !== "sim") ir(h);
  });

  // Primeira tela: só depois que TODOS os scripts carregaram e registraram suas telas
  // (DOMContentLoaded espera os scripts; um setTimeout poderia rodar cedo demais em conexões lentas).
  const primeiraTela = () => {
    const h = (location.hash || "").replace("#", "");
    ir(["home", "ia", "banco", "erros", "historico"].includes(h) && SP.views[h] ? h : "home");
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", primeiraTela);
  else primeiraTela();
})();

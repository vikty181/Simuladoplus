/* ==========================================================
   Desempenho (histórico) e caderno de erros
   ========================================================== */
(() => {
  "use strict";
  const { S, app, LS, $, $$, esc, plural, pct, fmtN, fmtData, fmtTempo, embaralhar, cortar, lerLS, gravarLS, toast,
    confirmar, todas, htmlBarras, htmlBarrasAreas, htmlQuestaoRevisao, rotuloMateria, ir } = SP;

  // Simulados antigos não guardavam a área: ela é deduzida das matérias
  function areasDeMateria(porMateria) {
    const r = {};
    Object.keys(porMateria || {}).forEach(m => {
      const a = MATERIA_AREA[m];
      if (!a) return;
      const p = r[a.id] || (r[a.id] = { t: 0, a: 0 });
      p.t += porMateria[m].t; p.a += porMateria[m].a;
    });
    return r;
  }

  /* ==========================================================
     DESEMPENHO
     ========================================================== */
  function graficoEvolucao(itens) {
    // itens: do mais antigo para o mais novo
    const n = itens.length;
    if (n < 2) return "";
    const W = 640, H = 150, mx = 28, my = 18;
    const x = i => mx + (i * (W - mx * 2)) / (n - 1);
    const y = p => H - my - (p * (H - my * 2)) / 100;
    const pontos = itens.map((s, i) => [x(i), y(pct(s.acertos, s.total))]);
    return `
      <svg class="grafico-evolucao" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução do aproveitamento nos últimos ${n} simulados: de ${pct(itens[0].acertos, itens[0].total)}% a ${pct(itens[n - 1].acertos, itens[n - 1].total)}%">
        ${[0, 50, 100].map(v => `<line x1="${mx}" x2="${W - mx}" y1="${y(v)}" y2="${y(v)}" class="gr-linha"/><text x="2" y="${y(v) + 4}" class="gr-txt">${v}%</text>`).join("")}
        <polyline class="gr-serie" fill="none" points="${pontos.map(p => p.join(",")).join(" ")}"/>
        ${pontos.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="4" class="gr-ponto"><title>${esc(fmtData(itens[i].data))}: ${pct(itens[i].acertos, itens[i].total)}%</title></circle>`).join("")}
      </svg>`;
  }

  function viewHistorico() {
    const todos = lerLS(LS.hist, []).map(h => ({ ...h, etapa: ETAPA_IDS.includes(h.etapa) ? h.etapa : ETAPA_PADRAO }));
    if (!todos.length) {
      app.innerHTML = `
      <section class="pagina">
        <div class="intro"><h1>Desempenho</h1></div>
        <div class="vazio">
          <p>Aqui aparece o seu aproveitamento por matéria e assunto depois que você finalizar simulados com questões do seu banco. Simulados só com questões de exemplo não entram.</p>
          <button type="button" class="btn primario" data-act="novo">Montar um simulado</button>
        </div>
      </section>`;
      return;
    }
    const etapasPresentes = ETAPAS.filter(e => todos.some(h => h.etapa === e.id));
    if (S.histEtapa && !etapasPresentes.some(e => e.id === S.histEtapa)) S.histEtapa = "";
    const h = S.histEtapa ? todos.filter(x => x.etapa === S.histEtapa) : todos;

    const agg = {}, aggArea = {}, aggAssunto = {};
    h.forEach(s => {
      const pa = s.porArea || areasDeMateria(s.porMateria);
      Object.keys(pa).forEach(id => {
        const p = aggArea[id] || (aggArea[id] = { t: 0, a: 0 });
        p.t += pa[id].t; p.a += pa[id].a;
      });
      Object.keys(s.porMateria || {}).forEach(m => {
        const v = s.porMateria[m], p = agg[m] || (agg[m] = { t: 0, a: 0 });
        p.t += v.t; p.a += v.a;
      });
      Object.keys(s.porAssunto || {}).forEach(k => {
        const v = s.porAssunto[k], p = aggAssunto[k] || (aggAssunto[k] = { t: 0, a: 0 });
        p.t += v.t; p.a += v.a;
      });
    });
    const totalQ = h.reduce((s, x) => s + x.total, 0);
    const totalA = h.reduce((s, x) => s + x.acertos, 0);
    const fracos = Object.entries(aggAssunto)
      .filter(([, v]) => v.t >= 2 && pct(v.a, v.t) < 70)
      .sort((a, b) => pct(a[1].a, a[1].t) - pct(b[1].a, b[1].t) || b[1].t - a[1].t)
      .slice(0, 8);
    const recentes = h.slice(0, 12).reverse();

    app.innerHTML = `
    <section class="pagina">
      <div class="intro">
        <h1>Desempenho</h1>
        <p>${h.length} ${plural(h.length, "simulado", "simulados")} e ${fmtN(totalQ)} respondidas, com ${pct(totalA, totalQ)}% de acertos no total. Os números ficam salvos neste navegador.</p>
      </div>

      ${etapasPresentes.length > 1 ? `
      <div class="barra-ferr">
        <label class="inline">Etapa
          <select id="filtro-hist-etapa">
            <option value="">Todas</option>
            ${etapasPresentes.map(e => `<option value="${esc(e.id)}" ${S.histEtapa === e.id ? "selected" : ""}>${esc(e.nome)}</option>`).join("")}
          </select>
        </label>
      </div>` : ""}

      ${recentes.length > 1 ? `
      <div class="secao" style="margin-top:0">
        <h2>Evolução</h2>
        ${graficoEvolucao(recentes)}
      </div>` : ""}

      ${Object.keys(aggArea).length ? `
      <div class="secao" ${recentes.length > 1 ? "" : 'style="margin-top:0"'}>
        <h2>Aproveitamento por área de conhecimento</h2>
        ${htmlBarrasAreas(aggArea)}
      </div>` : ""}

      ${Object.keys(agg).length ? `
      <div class="secao" ${recentes.length > 1 || Object.keys(aggArea).length ? "" : 'style="margin-top:0"'}>
        <h2>Aproveitamento por matéria</h2>
        ${htmlBarras(agg)}
      </div>` : ""}

      ${fracos.length ? `
      <div class="secao">
        <h2>Assuntos para reforçar</h2>
        <p class="nota" style="margin:0 0 .6rem">Assuntos com pelo menos 2 questões respondidas e menos de 70% de acertos.</p>
        <ul class="lista-reforco">${fracos.map(([k, v]) => `<li><span>${esc(k)}</span><b>${v.a}/${v.t} (${pct(v.a, v.t)}%)</b></li>`).join("")}</ul>
      </div>` : ""}

      <div class="secao">
        <h2>Simulados feitos</h2>
        <div class="tabela-wrap">
          <table class="tabela">
            <thead><tr><th>Data</th><th>Etapa</th><th>Questões</th><th>Acertos</th><th>Aproveitamento</th><th>Tempo</th></tr></thead>
            <tbody>
              ${h.map(s => `<tr><td>${esc(fmtData(s.data))}</td><td>${esc(s.etapa)}</td><td>${s.total}</td><td>${s.acertos}</td><td>${pct(s.acertos, s.total)}%</td><td>${fmtTempo(s.duracao)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
        <div class="acoes">
          <button type="button" class="btn primario" data-act="novo">Montar novo simulado</button>
          <button type="button" class="btn suave perigo" data-act="apagar-hist">Apagar histórico</button>
        </div>
      </div>
    </section>`;
  }

  /* ==========================================================
     CADERNO DE ERROS
     ========================================================== */
  const filtroErros = { etapa: "", materia: "" };

  function questoesComErro() {
    const erros = SP.lerErros();
    return todas().filter(q => erros[q.id] && !q.exemplo).map(q => ({ q, n: erros[q.id].n || 1, alts: erros[q.id].alts || null }));
  }

  function viewErros() {
    const todasErr = questoesComErro();
    if (!todasErr.length) {
      app.innerHTML = `
      <section class="pagina">
        <div class="intro"><h1>Caderno de erros</h1></div>
        <div class="vazio">
          <p>Quando você errar uma questão em um simulado, ela entra aqui para você praticar de novo até acertar. Acertou depois? Ela sai sozinha do caderno.</p>
          <button type="button" class="btn primario" data-act="novo">Montar um simulado</button>
        </div>
      </section>`;
      return;
    }
    const etapasPresentes = ETAPAS.filter(e => todasErr.some(x => x.q.etapa === e.id));
    if (filtroErros.etapa && !etapasPresentes.some(e => e.id === filtroErros.etapa)) filtroErros.etapa = "";
    const lista = todasErr.filter(x => !filtroErros.etapa || x.q.etapa === filtroErros.etapa);
    const mats = {};
    lista.forEach(x => { const k = rotuloMateria(x.q); (mats[k] = mats[k] || []).push(x); });
    if (filtroErros.materia && !mats[filtroErros.materia]) filtroErros.materia = "";
    const nomes = Object.keys(mats).sort((a, b) => a.localeCompare(b, "pt-BR"));
    const visiveis = filtroErros.materia ? mats[filtroErros.materia] : lista;

    app.innerHTML = `
    <section class="pagina">
      <div class="intro">
        <h1>Caderno de erros</h1>
        <p>${fmtN(lista.length)} para revisar. Pratique no modo estudo: ao acertar em um simulado, a questão sai do caderno.</p>
      </div>

      <div class="barra-ferr">
        ${etapasPresentes.length > 1 ? `<select id="erros-etapa" aria-label="Filtrar por etapa">
          <option value="">Todas as etapas</option>
          ${etapasPresentes.map(e => `<option value="${esc(e.id)}" ${filtroErros.etapa === e.id ? "selected" : ""}>${esc(e.nome)}</option>`).join("")}
        </select>` : ""}
        <button type="button" class="btn primario" data-act="praticar-erros" ${visiveis.length ? "" : "disabled"}>Praticar ${filtroErros.materia ? esc(filtroErros.materia) : "tudo"} (${visiveis.length})</button>
        <span class="espaco"></span>
        <button type="button" class="btn suave perigo" data-act="limpar-erros">Esvaziar caderno</button>
      </div>

      <div class="filtros">
        <button type="button" class="btn mini suave ${filtroErros.materia ? "" : "ativo"}" data-erros-mat="">Todas (${lista.length})</button>
        ${nomes.map(m => `<button type="button" class="btn mini suave ${filtroErros.materia === m ? "ativo" : ""}" data-erros-mat="${esc(m)}">${esc(m)} (${mats[m].length})</button>`).join("")}
      </div>

      <div id="lista-erros">
        ${visiveis.length ? visiveis.sort((a, b) => b.n - a.n).map(({ q, n, alts }) => `
        <details class="item">
          <summary>
            <span class="tag">${esc(rotuloMateria(q))}</span>
            <span class="tag suave">${esc(q.etapa)}</span>
            <span class="tag aviso">errou ${n}×</span>
            ${alts ? `<span class="tag aviso">marcou ${Object.entries(alts).sort((a, b) => b[1] - a[1]).map(([L, c]) => `${L} (${c}×)`).join(", ")}</span>` : ""}
            <span class="resumo-q">${esc(cortar(q.enunciado.replace(/\s+/g, " "), 130))}</span>
          </summary>
          <div class="item-corpo">
            ${alts ? `<p class="nota">Alternativas erradas que você marcou: ${Object.entries(alts).sort((a, b) => b[1] - a[1]).map(([L, c]) => `<b>${L}</b> (${c} ${c === 1 ? "vez" : "vezes"})`).join(", ")}.</p>` : ""}
            ${htmlQuestaoRevisao(q, null, alts)}
            <div class="acoes-item"><button type="button" class="btn suave mini" data-dominei="${esc(q.id)}">Já domino, tirar do caderno</button></div>
          </div>
        </details>`).join("") : `<div class="vazio">Nada neste filtro.</div>`}
      </div>
    </section>`;
  }

  /* ---------- eventos ---------- */
  Object.assign(SP.views, { historico: viewHistorico, erros: viewErros });

  SP.ouvintes.click.push((e, b) => {
    const d = b.dataset;
    if (d.errosMat !== undefined) { filtroErros.materia = d.errosMat; viewErros(); return true; }
    if (d.dominei) {
      const erros = SP.lerErros();
      delete erros[d.dominei];
      gravarLS(LS.erros, erros);
      viewErros();
      return true;
    }
    return false;
  });

  Object.assign(SP.acoes, {
    "apagar-hist": async () => {
      if (await confirmar("Apagar todo o histórico de desempenho?", "Apagar", "Cancelar")) { gravarLS(LS.hist, []); viewHistorico(); }
    },
    "praticar-erros": () => {
      const qs = questoesComErro()
        .filter(x => (!filtroErros.etapa || x.q.etapa === filtroErros.etapa) && (!filtroErros.materia || rotuloMateria(x.q) === filtroErros.materia))
        .map(x => x.q);
      if (!qs.length) return;
      // Para praticar, usa a etapa das questões (se for uma só) para o histórico ficar coerente
      const etapas = new Set(qs.map(q => q.etapa));
      if (etapas.size === 1) S.cfg.etapa = qs[0].etapa;
      SP.iniciar(embaralhar(qs), { modo: "estudo", tempo: false });
    },
    "limpar-erros": async () => {
      if (await confirmar("Esvaziar o caderno de erros? As questões continuam no banco.", "Esvaziar", "Cancelar")) {
        gravarLS(LS.erros, {}); viewErros();
      }
    }
  });

  SP.ouvintes.change.push(e => {
    const t = e.target;
    if (S.view === "historico" && t.id === "filtro-hist-etapa") { S.histEtapa = t.value; viewHistorico(); return true; }
    if (S.view === "erros" && t.id === "erros-etapa") { filtroErros.etapa = t.value; filtroErros.materia = ""; viewErros(); return true; }
    return false;
  });
})();

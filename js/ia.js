/* ==========================================================
   Gerador de questões com IA (tela "Gerador IA")
   1. Escolher etapa  2. Definir o programa (referência, edital
   salvo, edital novo ou manual)  3. Ajustar e gerar  4. Revisar
   e salvar no banco.
   ========================================================== */
(() => {
  "use strict";
  const { S, app, LS, $, $$, esc, plural, fmtN, embaralhar, lerLS, gravarLS, toast, confirmar, perguntar, baixar, novoId, norm,
    todas, adicionarQuestoes, htmlQuestaoRevisao, ir } = SP;

  const ROTULO_ESTILO = {
    contextualizada: "Contextualizada (com texto-base)", direta: "Direta e conceitual",
    afirmativas: "Afirmativas I, II, III", calculo: "Cálculo e aplicação", interdisciplinar: "Interdisciplinar"
  };
  const QTD_PADRAO = 3, QTD_MAX = 30, TOTAL_MAX = 100, CONCORRENCIA = 2;

  const G = {
    iniciado: false, etapa: ETAPA_PADRAO, fonte: "ref", titulo: "", obs: "", programa: [],
    edital: { texto: "", nome: "", info: "" },
    aj: Object.assign({ dificuldade: "mista", estilos: [], nAlt: 5, nivel: "medio", comentario: true, conferir: true, extra: "", lote: 5 }, lerLS(LS.ajustesIA, {})),
    ger: null
  };
  const salvarAj = () => gravarLS(LS.ajustesIA, G.aj);
  const editaisSalvos = () => { const e = lerLS(LS.editais, []); return Array.isArray(e) ? e : []; };

  function novoItem(materia, conteudos, qtd = QTD_PADRAO) {
    return { materia, on: true, qtd, conteudos: conteudos.map(t => ({ t, on: true })) };
  }
  function carregarReferencia() {
    G.fonte = "ref"; G.titulo = ""; G.obs = "";
    G.programa = programaDeReferencia(G.etapa).map(p => novoItem(p.materia, p.conteudos));
  }
  const nAltEfetivo = () => (G.etapa === "Personalizado" && G.aj.nAlt === 4 ? 4 : 5);

  /* ==========================================================
     TELA
     ========================================================== */
  function viewIA() {
    if (!G.iniciado) { G.iniciado = true; G.etapa = S.cfg.etapa; carregarReferencia(); }
    const eds = editaisSalvos();
    app.innerHTML = `
    <section class="pagina">
      <div class="intro">
        <span class="tag ia">Novo</span>
        <h1>Gerador de questões com IA</h1>
        <p>Escolha a etapa, envie o edital (ou use o conteúdo de referência), ajuste o que quiser e gere. As questões saem como rascunho: confira antes de salvar no banco.</p>
      </div>

      <div id="ia-status" class="ia-status" role="status"></div>

      <div class="layout-home">
        <div class="ia-coluna">
          <fieldset>
            <legend>1. Etapa</legend>
            <div class="chips" role="radiogroup" aria-label="Etapa">
              ${ETAPAS.map(e => `<label class="chip"><input type="radio" name="ia-etapa" value="${esc(e.id)}" ${G.etapa === e.id ? "checked" : ""}><span title="${esc(e.detalhe)}">${esc(e.nome)}</span></label>`).join("")}
            </div>
            <p class="dica" id="ia-etapa-dica"></p>
          </fieldset>

          <fieldset>
            <legend>2. De onde vem o programa?</legend>
            <div class="chips" role="radiogroup" aria-label="Fonte do programa">
              ${[["ref", "Conteúdo de referência"], ["salvo", `Meus editais (${eds.length})`], ["novo", "Enviar edital ou texto"], ["manual", "Montar na mão"]]
                .map(([v, t]) => `<label class="chip"><input type="radio" name="ia-fonte" value="${v}" ${G.fonte === v ? "checked" : ""}><span>${t}</span></label>`).join("")}
            </div>
            <div id="ia-fonte-painel" class="ia-fonte-painel"></div>
          </fieldset>

          <fieldset>
            <div class="areas-topo">
              <legend>3. Matérias, conteúdos e quantidade</legend>
              <div class="acoes">
                <button type="button" class="link" data-act="ia-todas">Marcar tudo</button>
                <button type="button" class="link" data-act="ia-nenhuma">Limpar</button>
              </div>
            </div>
            <div id="ia-programa"></div>
          </fieldset>
        </div>

        <aside class="painel">
          <h2>Ajustes</h2>
          <div class="campo">
            <label for="ia-dif">Dificuldade</label>
            <select id="ia-dif">
              ${[["mista", "Mista (30% fáceis, 50% médias, 20% difíceis)"], ["facil", "Fácil"], ["media", "Média"], ["dificil", "Difícil"]]
                .map(([v, t]) => `<option value="${v}" ${G.aj.dificuldade === v ? "selected" : ""}>${t}</option>`).join("")}
            </select>
          </div>
          <fieldset>
            <legend>Estilo das questões</legend>
            <div class="chips">
              ${Object.keys(ROTULO_ESTILO).map(k => `<label class="chip"><input type="checkbox" data-estilo="${k}" ${G.aj.estilos.includes(k) ? "checked" : ""}><span>${ROTULO_ESTILO[k]}</span></label>`).join("")}
            </div>
            <p class="dica">Sem nenhum marcado, a IA segue o estilo típico da prova.</p>
          </fieldset>
          <div id="ia-aj-pers"></div>
          <label class="check"><input id="ia-coment" type="checkbox" ${G.aj.comentario ? "checked" : ""}><span>Incluir comentário com a resolução</span></label>
          <label class="check"><input id="ia-conferir" type="checkbox" ${G.aj.conferir ? "checked" : ""}><span>Conferir o gabarito com uma segunda passada da IA <small>(mais lento e gasta mais)</small></span></label>
          <div class="campo">
            <label for="ia-extra">Instruções extras (opcional)</label>
            <textarea id="ia-extra" rows="3" maxlength="500" placeholder="Ex.: enunciados curtos; contexto de Pernambuco; foco em interpretação de gráficos">${esc(G.aj.extra)}</textarea>
          </div>
          <div id="ia-resumo" class="resumo" aria-live="polite"></div>
          <button type="button" id="ia-gerar" class="btn primario grande" data-act="ia-gerar">Gerar questões</button>
          <button type="button" class="btn suave" data-act="ia-config">Configurar IA</button>
        </aside>
      </div>

      <div id="ia-saida"></div>
    </section>`;
    renderEtapaDica(); renderFontePainel(); renderPrograma(); renderAjPers(); renderResumo(); renderSaida();
    atualizarStatusIA();
  }

  async function atualizarStatusIA() {
    const st = await IA.statusServidor();
    if (st.disponivel && lerLS(LS.ia, null) === null) IA.salvarConfig({ ...IA.config(), modo: "servidor" });
    const el = $("#ia-status");
    if (!el || S.view !== "ia") return;
    const c = IA.config();
    const p = IA.prontaParaUsar();
    el.className = "ia-status " + (p.ok ? "ok" : "pendente");
    el.innerHTML = p.ok
      ? `IA pronta: <b>${c.modo === "servidor" ? esc((st.provedor || "servidor") + (st.modelo ? " · " + st.modelo : "")) : esc(IA.PROVEDORES[c.provedor].nome + " · " + c.modelo)}</b>
         <button type="button" class="link" data-act="ia-config">Alterar</button>`
      : `${esc(p.motivo)} <button type="button" class="btn mini primario" data-act="ia-config">Configurar IA</button>`;
  }

  function renderEtapaDica() {
    const e = ETAPAS.find(x => x.id === G.etapa);
    const dica = G.etapa === "Personalizado"
      ? "Defina as matérias e conteúdos que quiser (ou envie uma ementa). Você escolhe o nível e se são 4 ou 5 alternativas."
      : `${e.detalhe}. As questões saem com 5 alternativas (A a E).`;
    const el = $("#ia-etapa-dica"); if (el) el.textContent = dica;
  }

  function renderFontePainel() {
    const el = $("#ia-fonte-painel"); if (!el) return;
    if (G.fonte === "ref") {
      el.innerHTML = G.etapa === "Personalizado"
        ? `<p class="dica">Na etapa Personalizado não há conteúdo de referência. Envie uma ementa ou monte na mão.</p>`
        : `<p class="dica">Lista geral por série do Ensino Médio. <b>Não é o edital oficial</b>: para seguir o edital da prova, use “Enviar edital ou texto”.</p>
           <button type="button" class="btn mini suave" data-act="ia-recarregar-ref">Restaurar lista de referência</button>`;
    } else if (G.fonte === "salvo") {
      const eds = editaisSalvos();
      el.innerHTML = eds.length ? `<ul class="lista-editais">${eds.map(e => `
        <li><div><b>${esc(e.titulo)}</b><small>${esc(e.etapa)} · ${e.materias.length} ${plural(e.materias.length, "matéria", "matérias")} · ${esc(new Date(e.criadoEm).toLocaleDateString("pt-BR"))}</small></div>
          <div class="acoes-item"><button type="button" class="btn mini primario" data-ed-usar="${esc(e.id)}">Usar</button>
          <button type="button" class="btn mini suave perigo" data-ed-del="${esc(e.id)}">Excluir</button></div></li>`).join("")}</ul>`
        : `<p class="dica">Você ainda não salvou nenhum edital. Envie um e use “Salvar este programa”.</p>`;
    } else if (G.fonte === "novo") {
      el.innerHTML = `
        <p class="dica">Envie o PDF do edital (ou só a parte do conteúdo programático), cole o texto ou informe um link direto. A IA lê e monta o programa por matéria, que você pode ajustar.</p>
        <label class="campo-arq">Arquivo (PDF, TXT)
          <input id="ia-arquivo" type="file" accept=".pdf,.txt,.md,application/pdf,text/plain">
        </label>
        <label class="campo-arq">Ou link direto para o PDF
          <span class="inline"><input id="ia-url" type="text" placeholder="https://…/edital.pdf" inputmode="url"><button type="button" class="btn mini" data-act="ia-url">Buscar</button></span>
        </label>
        <label class="campo-arq">Ou cole o texto do edital / ementa
          <textarea id="ia-texto" rows="5" placeholder="Cole aqui o conteúdo programático…">${esc(G.edital.texto.length < 20000 ? G.edital.texto : "")}</textarea>
        </label>
        <div class="acoes-linha"><button type="button" class="btn primario" id="ia-analisar" data-act="ia-analisar">Analisar edital com IA</button>
          <span id="ia-edital-info" class="dica">${esc(G.edital.info)}</span></div>
        <p class="dica">PDFs escaneados (imagem) não têm texto para ler; nesse caso copie o texto de outra fonte.</p>`;
    } else {
      el.innerHTML = `<p class="dica">Adicione matérias e conteúdos na lista abaixo. Útil para provas que não têm edital em PDF.</p>`;
    }
  }

  function renderAjPers() {
    const el = $("#ia-aj-pers"); if (!el) return;
    el.innerHTML = G.etapa === "Personalizado" ? `
      <div class="par-campos">
        <div class="campo"><label for="ia-nivel">Nível</label>
          <select id="ia-nivel">${[["fundamental", "Ensino Fundamental"], ["medio", "Ensino Médio"], ["superior", "Superior / concurso"]]
            .map(([v, t]) => `<option value="${v}" ${G.aj.nivel === v ? "selected" : ""}>${t}</option>`).join("")}</select></div>
        <div class="campo"><label for="ia-nalt">Alternativas</label>
          <select id="ia-nalt"><option value="5" ${G.aj.nAlt !== 4 ? "selected" : ""}>5 (A–E)</option><option value="4" ${G.aj.nAlt === 4 ? "selected" : ""}>4 (A–D)</option></select></div>
      </div>` : "";
  }

  function renderPrograma() {
    const el = $("#ia-programa"); if (!el) return;
    const pers = G.etapa === "Personalizado";
    el.innerHTML = `
      ${G.titulo ? `<div class="prog-titulo"><b>${esc(G.titulo)}</b>${G.obs ? `<small>${esc(G.obs)}</small>` : ""}
        <button type="button" class="btn mini" data-act="ia-salvar-edital">Salvar este programa</button></div>` : ""}
      ${G.programa.length ? G.programa.map((m, i) => {
        const marcados = m.conteudos.filter(c => c.on).length;
        return `<div class="prog-mat ${m.on ? "" : "desligada"}">
          <div class="prog-cab">
            <label class="check"><input type="checkbox" data-pm-on="${i}" ${m.on ? "checked" : ""}><span><b>${esc(m.materia)}</b></span></label>
            <label class="prog-qtd">Questões <input type="number" min="0" max="${QTD_MAX}" value="${m.qtd}" data-pm-qtd="${i}" ${m.on ? "" : "disabled"}></label>
            <button type="button" class="link" data-pm-rm="${i}" aria-label="Remover ${esc(m.materia)}">remover</button>
          </div>
          <details>
            <summary>Conteúdos (${marcados} de ${m.conteudos.length})</summary>
            <div class="acoes-item"><button type="button" class="link" data-pm-all="${i}:1">todos</button><button type="button" class="link" data-pm-all="${i}:0">nenhum</button></div>
            <div class="prog-topicos">
              ${m.conteudos.map((c, k) => `<div class="prog-topico"><label class="check"><input type="checkbox" data-pt="${i}:${k}" ${c.on ? "checked" : ""}><span>${esc(c.t)}</span></label>
                <button type="button" class="link" data-pt-rm="${i}:${k}" aria-label="Remover conteúdo">×</button></div>`).join("") || `<p class="dica">Sem conteúdos: a IA usará o conteúdo geral da matéria.</p>`}
            </div>
            <div class="inline"><input type="text" placeholder="Novo conteúdo" maxlength="140" data-pm-novo="${i}"><button type="button" class="btn mini" data-pm-add="${i}">Adicionar</button></div>
          </details>
        </div>`;
      }).join("") : `<div class="vazio"><p>${pers ? "Nenhuma matéria ainda." : "Nenhuma matéria no programa."} Envie um edital ou adicione abaixo.</p></div>`}
      <div class="prog-nova">
        <input type="text" id="ia-nova-materia" list="dl-ia-materias" maxlength="60" placeholder="${pers ? "Nome da matéria (ex.: Direito Constitucional)" : "Adicionar matéria"}">
        <datalist id="dl-ia-materias">${MATERIAS_PADRAO.map(m => `<option value="${esc(m)}">`).join("")}</datalist>
        <button type="button" class="btn mini" data-act="ia-add-materia">Adicionar matéria</button>
      </div>`;
  }

  function planejar() {
    const lote = Math.max(1, Math.min(8, G.aj.lote || 5));
    const jobs = [];
    G.programa.filter(m => m.on && m.qtd > 0).forEach(m => {
      const marcados = m.conteudos.filter(c => c.on).map(c => c.t);
      const topicos = marcados.length ? marcados : m.conteudos.map(c => c.t);
      const lotes = Math.ceil(m.qtd / lote);
      const base = Math.floor(m.qtd / lotes);
      let resto = m.qtd % lotes;
      for (let b = 0; b < lotes; b++) {
        const n = base + (resto-- > 0 ? 1 : 0);
        let sub = topicos.filter((_, k) => k % lotes === b);
        if (!sub.length) sub = topicos.length ? [topicos[b % topicos.length]] : [];
        jobs.push({ materia: m.materia, n, conteudos: sub });
      }
    });
    return jobs;
  }

  function renderResumo() {
    const el = $("#ia-resumo"), btn = $("#ia-gerar"); if (!el) return;
    const jobs = planejar();
    const total = jobs.reduce((s, j) => s + j.n, 0);
    const chamadas = jobs.length * (G.aj.conferir ? 2 : 1);
    el.innerHTML = total
      ? `<strong>${fmtN(total)}</strong><span>${jobs.length} ${plural(jobs.length, "lote", "lotes")} · cerca de ${chamadas} ${plural(chamadas, "chamada", "chamadas")} à IA${total > TOTAL_MAX ? ` · <b>máximo de ${TOTAL_MAX} por vez</b>` : ""}</span>`
      : `Marque ao menos uma matéria com quantidade maior que zero.`;
    if (btn) btn.disabled = !total || total > TOTAL_MAX || (G.ger && G.ger.rodando);
  }

  /* ==========================================================
     GERAÇÃO
     ========================================================== */
  async function gerar(apenasFalhas) {
    await IA.statusServidor();
    const pronta = IA.prontaParaUsar();
    if (!pronta.ok) { toast(pronta.motivo); abrirConfig(); return; }
    const jobs = apenasFalhas ? G.ger.falhas.map(f => f.job) : planejar();
    if (!jobs.length) return;
    if (G.ger && G.ger.rodando) return;

    const anterior = apenasFalhas ? G.ger : null;
    const ger = G.ger = {
      total: jobs.length, feitos: 0, rodando: true, cancelado: false, abort: new AbortController(),
      itens: anterior ? anterior.itens : [], falhas: [], descartadas: anterior ? anterior.descartadas : 0,
      duplicadas: anterior ? anterior.duplicadas : 0, semConferencia: 0, parada: ""
    };
    renderSaida(); renderResumo();
    $("#ia-saida").scrollIntoView({ behavior: "smooth", block: "start" });

    const base = {
      etapa: G.etapa, nivel: G.aj.nivel, dificuldade: G.aj.dificuldade, estilos: G.aj.estilos, nAlt: nAltEfetivo(),
      comentario: G.aj.comentario, extra: G.aj.extra.trim(), tituloPrograma: G.titulo, sinal: ger.abort.signal
    };
    const existentes = new Set(todas().map(q => norm(q.enunciado)));
    let prox = 0;

    async function trabalhador() {
      while (prox < jobs.length && !ger.cancelado) {
        const job = jobs[prox++];
        try {
          const evitar = ger.itens.filter(x => x.q.materia === job.materia).map(x => x.q.enunciado.replace(/\s+/g, " ").slice(0, 90));
          const r = await IA.gerarLote({ ...base, ...job, evitar });
          const qs = r.questoes;
          ger.descartadas += r.descartadas;
          if (G.aj.conferir) {
            try {
              const conf = await IA.conferirLote({ questoes: qs, sinal: ger.abort.signal });
              qs.forEach((q, k) => {
                const c = conf[k];
                if (!c) return;
                if (c.resposta && c.resposta !== q.gabarito) q.alerta = `A conferência automática chegou na alternativa ${c.resposta}, mas o gabarito da IA é ${q.gabarito}. Resolva você mesmo antes de confiar.`;
                else if (c.problema) q.alerta = "A conferência automática apontou: " + c.problema;
              });
            } catch (e) {
              if (e.codigo === "cancelado") throw e;
              ger.semConferencia++;
            }
          }
          qs.forEach(q => {
            const chave = norm(q.enunciado);
            if (existentes.has(chave)) { ger.duplicadas++; return; }
            existentes.add(chave);
            ger.itens.push({ q, sel: !q.alerta });
          });
        } catch (e) {
          if (e.codigo === "cancelado") return;
          ger.falhas.push({ job, erro: e.message || String(e) });
          if (e.codigo === "chave" || e.codigo === "modelo") { ger.parada = e.message; ger.cancelado = true; ger.abort.abort(); }
        }
        ger.feitos++;
        if (S.view === "ia") renderSaida();
      }
    }
    await Promise.all(Array.from({ length: Math.min(CONCORRENCIA, jobs.length) }, trabalhador));
    ger.rodando = false;
    if (S.view === "ia") { renderSaida(); renderResumo(); }
  }

  /* ==========================================================
     SAÍDA: progresso e revisão
     ========================================================== */
  function renderSaida() {
    const el = $("#ia-saida"); if (!el) return;
    const g = G.ger;
    if (!g) { el.innerHTML = ""; return; }
    const sel = g.itens.filter(x => x.sel).length;
    const alertas = g.itens.filter(x => x.q.alerta).length;
    // Preserva o estado de abertura dos itens da revisão enquanto o progresso atualiza
    const abertos = new Set($$("#ia-lista details[open]").map(d => d.dataset.k));

    el.innerHTML = `
    <div class="secao ia-saida">
      <h2>${g.rodando ? "Gerando…" : "Revisão das questões geradas"}</h2>
      ${g.rodando ? `
        <div class="progresso-ia">
          <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${g.total}" aria-valuenow="${g.feitos}"><i style="width:${(g.feitos / g.total) * 100}%"></i></div>
          <p>${g.feitos} de ${g.total} ${plural(g.total, "lote", "lotes")} concluídos · ${fmtN(g.itens.length)} prontas${g.falhas.length ? ` · ${g.falhas.length} ${plural(g.falhas.length, "falha", "falhas")}` : ""}</p>
          <button type="button" class="btn suave" data-act="ia-cancelar">Cancelar</button>
        </div>` : ""}
      ${g.parada ? `<div class="alerta-ia"><strong>Geração interrompida:</strong> ${esc(g.parada)}</div>` : ""}
      ${!g.rodando && g.falhas.length ? `<div class="alerta-ia"><strong>${g.falhas.length} ${plural(g.falhas.length, "lote falhou", "lotes falharam")}:</strong> ${esc(g.falhas[0].erro)}
        ${g.parada ? "" : ` <button type="button" class="btn mini" data-act="ia-retry">Tentar de novo os que falharam</button>`}</div>` : ""}
      ${!g.rodando && g.itens.length ? `<p class="nota">${fmtN(g.itens.length)} geradas${alertas ? `, ${alertas} com alerta da conferência (desmarcadas)` : ""}${g.duplicadas ? `, ${g.duplicadas} repetidas descartadas` : ""}${g.descartadas ? `, ${g.descartadas} inválidas descartadas` : ""}${g.semConferencia ? `. A conferência falhou em ${g.semConferencia} ${plural(g.semConferencia, "lote", "lotes")}` : ""}. Questões de IA podem ter erros: leia o enunciado e o gabarito antes de salvar.</p>` : ""}
      ${g.itens.length ? `
        <div class="acoes">
          <button type="button" class="btn primario" data-act="ia-salvar" ${sel ? "" : "disabled"} ${g.rodando ? "disabled" : ""}>Salvar ${sel} no banco</button>
          <button type="button" class="btn" data-act="ia-salvar-sim" ${sel ? "" : "disabled"} ${g.rodando ? "disabled" : ""}>Salvar e fazer simulado agora</button>
          <button type="button" class="btn suave" data-act="ia-sel-todas">Marcar todas</button>
          <button type="button" class="btn suave" data-act="ia-sel-limpas">Só as sem alerta</button>
          <button type="button" class="btn suave" data-act="ia-json" ${sel ? "" : "disabled"}>Baixar JSON</button>
          <button type="button" class="btn suave perigo" data-act="ia-descartar" ${g.rodando ? "disabled" : ""}>Descartar tudo</button>
        </div>
        <div id="ia-lista">
          ${g.itens.map((x, k) => `
          <details class="rev ${x.q.alerta ? "errada" : "certa"}" data-k="${k}" ${abertos.has(String(k)) ? "open" : ""}>
            <summary>
              <input type="checkbox" data-ia-sel="${k}" ${x.sel ? "checked" : ""} aria-label="Incluir questão ${k + 1}">
              <span class="rev-n">${k + 1}</span>
              <span>${esc(x.q.materia)}</span>
              ${x.q.assunto ? `<span class="tag suave">${esc(x.q.assunto)}</span>` : ""}
              ${x.q.dificuldade ? `<span class="tag suave">${SP.ROTULO_DIF[x.q.dificuldade]}</span>` : ""}
              ${x.q.alerta ? `<span class="flag-rev">conferir</span>` : ""}
            </summary>
            <div class="rev-corpo">${htmlQuestaoRevisao({ ...x.q, ia: true, fonte: "" }, null)}</div>
          </details>`).join("")}
        </div>` : (!g.rodando ? `<div class="vazio">Nenhuma questão foi gerada.</div>` : "")}
    </div>`;
  }

  function montarParaSalvar() {
    const fonte = "Gerada por IA" + (G.titulo ? " · " + G.titulo : ` · ${G.etapa}`);
    return G.ger.itens.filter(x => x.sel).map(x => ({
      ...x.q, id: novoId("ia"), etapa: G.etapa, fonte, ia: true, ano: null, imagem: ""
    }));
  }
  function aposSalvar(lista) {
    const ids = new Set(lista.map(q => q.comentario + q.enunciado));
    G.ger.itens = G.ger.itens.filter(x => !ids.has(x.q.comentario + x.q.enunciado));
    if (!G.ger.itens.length && !G.ger.falhas.length) G.ger = null;
  }
  function salvar(simular) {
    const lista = montarParaSalvar();
    if (!lista.length) return;
    const n = adicionarQuestoes(lista);
    if (!n) return;
    toast(`${fmtN(n)} ${plural(n, "salva", "salvas")} no banco (${G.etapa}).`);
    aposSalvar(lista);
    if (simular) {
      S.cfg.etapa = G.etapa; S.cfg.anos = []; S.cfg.exemplos = null;
      SP.normalizarMaterias(S.cfg);
      const ids = new Set(lista.map(q => q.id));
      const qs = todas().filter(q => ids.has(q.id));
      S.cfg.qtd = Math.max(S.cfg.qtd, qs.length);
      SP.iniciar(embaralhar(qs));
    } else { renderSaida(); renderResumo(); }
  }

  /* ==========================================================
     EDITAL: ler arquivo/link/texto e analisar
     ========================================================== */
  function infoEdital(msg, erro) {
    G.edital.info = msg;
    const el = $("#ia-edital-info"); if (el) { el.textContent = msg; el.classList.toggle("erro-txt", !!erro); }
  }
  async function lerArquivo(arq) {
    infoEdital("Lendo o arquivo…");
    try {
      const r = await PDFTexto.extrair(arq, (p, t) => infoEdital(`Lendo página ${p} de ${t}…`));
      G.edital.texto = r.texto; G.edital.nome = arq.name;
      if (r.texto.trim().length < 80) { infoEdital("Quase nenhum texto foi lido. Se o PDF for escaneado (imagem), copie o texto de outra fonte.", true); return; }
      infoEdital(`${arq.name}: ${r.paginas ? r.paginas + " páginas, " : ""}${r.texto.length.toLocaleString("pt-BR")} caracteres lidos. Clique em “Analisar edital com IA”.`);
    } catch (e) { infoEdital(e.message, true); }
  }
  async function buscarUrl() {
    const url = ($("#ia-url").value || "").trim();
    if (!url) { infoEdital("Informe o link direto do PDF.", true); return; }
    infoEdital("Baixando…");
    try {
      const r = await PDFTexto.extrairDeUrl(url);
      G.edital.texto = r.texto; G.edital.nome = url;
      infoEdital(`${r.texto.length.toLocaleString("pt-BR")} caracteres lidos do link. Clique em “Analisar edital com IA”.`);
    } catch (e) { infoEdital(e.message, true); }
  }

  async function analisar() {
    const colado = ($("#ia-texto") && $("#ia-texto").value || "").trim();
    if (colado.length >= 80) G.edital.texto = colado;
    if (G.edital.texto.trim().length < 80) { infoEdital("Envie um arquivo, um link ou cole o texto do edital primeiro.", true); return; }
    await IA.statusServidor();
    const pronta = IA.prontaParaUsar();
    if (!pronta.ok) { toast(pronta.motivo); abrirConfig(); return; }
    const btn = $("#ia-analisar"); btn.disabled = true;
    const abort = new AbortController();
    try {
      infoEdital("A IA está lendo o edital…");
      const r = await IA.analisarEdital(G.edital.texto, {
        etapa: G.etapa, sinal: abort.signal,
        onProgresso: (i, n) => infoEdital(n > 1 ? `Lendo trecho ${i + 1} de ${n}…` : "A IA está lendo o edital…")
      });
      if (!r.materias.length) {
        infoEdital(G.etapa === "Personalizado"
          ? "Não encontrei conteúdo programático nesse texto."
          : "Não encontrei conteúdo programático das matérias conhecidas nesse texto. Confira se enviou a parte certa do edital, ou use a etapa Personalizado.", true);
        return;
      }
      G.titulo = r.titulo || G.edital.nome.replace(/\.[a-z0-9]+$/i, "") || "Edital";
      G.obs = r.observacoes || "";
      G.programa = r.materias.map(m => novoItem(m.materia, m.conteudos));
      infoEdital(`Pronto: ${r.materias.length} ${plural(r.materias.length, "matéria", "matérias")} encontradas` + (r.trechosTotal > r.trechosUsados ? ` (edital longo: analisei os ${r.trechosUsados} trechos mais relevantes de ${r.trechosTotal})` : "") + ". Ajuste a lista abaixo.");
      renderPrograma(); renderResumo();
    } catch (e) {
      infoEdital(e.message || "Falha ao analisar o edital.", true);
    } finally { if ($("#ia-analisar")) $("#ia-analisar").disabled = false; }
  }

  async function salvarEdital() {
    const nome = await perguntar("Nome para este programa", G.titulo || "Meu edital");
    if (!nome) return;
    const eds = editaisSalvos();
    eds.unshift({
      id: novoId("ed"), titulo: nome, etapa: G.etapa, criadoEm: new Date().toISOString(),
      materias: G.programa.map(m => ({ materia: m.materia, conteudos: m.conteudos.map(c => c.t) }))
    });
    if (gravarLS(LS.editais, eds.slice(0, 30))) { G.titulo = nome; toast("Programa salvo em “Meus editais”."); renderPrograma(); renderFontePainel(); }
  }

  /* ==========================================================
     CONFIGURAR IA
     ========================================================== */
  async function abrirConfig() {
    const st = await IA.statusServidor();
    const c = IA.config();
    const d = document.createElement("dialog");
    d.className = "dlg grande";
    const prov = (id) => IA.PROVEDORES[id];
    d.innerHTML = `
    <form id="f-ia">
      <h2>Configurar a IA</h2>
      ${st.disponivel ? `
      <fieldset class="gab">
        <legend>Como usar</legend>
        <label><input type="radio" name="modo" value="servidor" ${c.modo === "servidor" ? "checked" : ""}> IA do servidor (${esc(st.provedor || "")}${st.modelo ? " · " + esc(st.modelo) : ""})</label>
        <label><input type="radio" name="modo" value="navegador" ${c.modo !== "servidor" ? "checked" : ""}> Minha própria chave</label>
      </fieldset>
      <label id="lbl-codigo" ${st.exigeCodigo ? "" : "hidden"}>Código de acesso
        <input type="password" name="codigo" autocomplete="off" value="${esc(c.codigo)}">
      </label>` : `<input type="hidden" name="modo" value="navegador">`}
      <div id="bloco-chave">
        <div class="par">
          <label>Provedor
            <select name="provedor">${Object.keys(IA.PROVEDORES).map(id => `<option value="${id}" ${c.provedor === id ? "selected" : ""}>${esc(prov(id).nome)}</option>`).join("")}</select>
          </label>
          <label>Modelo
            <input name="modelo" type="text" list="dl-modelos" value="${esc(c.modelo)}" autocomplete="off">
            <datalist id="dl-modelos"></datalist>
          </label>
        </div>
        <label>Chave de API
          <input name="chave" type="password" autocomplete="off" value="${esc(c.chave)}" placeholder="Cole a chave aqui">
        </label>
        <p class="dica" id="dica-prov"></p>
        <p class="dica"><b>Segurança:</b> a chave fica guardada só neste navegador e é enviada direto ao provedor. Não use em computador compartilhado, e prefira uma chave com limite de gastos. Quem hospeda o site pode, em vez disso, ativar a IA do servidor (veja o README).</p>
      </div>
      <div id="msg-ia"></div>
      <div class="dlg-acoes">
        <button type="button" class="btn suave perigo" data-esquecer>Esquecer chave</button>
        <button type="button" class="btn" data-testar>Testar conexão</button>
        <button type="button" class="btn suave" data-fechar>Fechar</button>
        <button type="submit" class="btn primario">Salvar</button>
      </div>
    </form>`;
    document.body.appendChild(d);
    d.addEventListener("close", () => d.remove());
    const f = $("#f-ia", d);
    const ler = () => {
      const fd = new FormData(f);
      return { modo: fd.get("modo") || "navegador", provedor: fd.get("provedor") || c.provedor, modelo: String(fd.get("modelo") || "").trim(),
        chave: String(fd.get("chave") || "").trim(), codigo: String(fd.get("codigo") || "").trim() };
    };
    const sincronizar = (trocouProv) => {
      const v = ler();
      if (trocouProv) f.elements.modelo.value = prov(v.provedor).modelo;
      $("#dl-modelos", d).innerHTML = prov(v.provedor).modelos.map(m => `<option value="${esc(m)}">`).join("");
      $("#dica-prov", d).innerHTML = `${esc(prov(v.provedor).dica)} <a href="${esc(prov(v.provedor).link)}" target="_blank" rel="noopener">Criar chave</a>`;
      $("#bloco-chave", d).hidden = v.modo === "servidor";
      const lc = $("#lbl-codigo", d); if (lc) lc.hidden = v.modo !== "servidor" || !st.exigeCodigo;
    };
    f.addEventListener("change", e => sincronizar(e.target.name === "provedor"));
    sincronizar(false);
    const msg = (t, erro) => { $("#msg-ia", d).innerHTML = `<div class="msg-import ${erro ? "erro" : ""}">${esc(t)}</div>`; };
    $("[data-fechar]", d).addEventListener("click", () => d.close());
    $("[data-esquecer]", d).addEventListener("click", () => { f.elements.chave.value = ""; f.elements.codigo.value = ""; msg("Chave removida do formulário. Clique em Salvar para apagá-la deste navegador."); });
    $("[data-testar]", d).addEventListener("click", async () => {
      IA.salvarConfig({ ...c, ...ler() });
      msg("Testando…");
      try { await IA.testar(); msg("Conexão funcionando."); } catch (e) { msg(e.message || "Falhou.", true); }
    });
    f.addEventListener("submit", ev => {
      ev.preventDefault();
      const v = ler();
      if (v.modo !== "servidor" && !v.chave) { msg("Informe a chave de API ou escolha a IA do servidor.", true); return; }
      IA.salvarConfig({ ...c, ...v });
      d.close(); toast("Configuração salva."); atualizarStatusIA();
    });
    d.showModal();
  }

  /* ==========================================================
     EVENTOS
     ========================================================== */
  SP.views.ia = viewIA;
  const naTela = () => S.view === "ia";
  const iStr = (s) => s.split(":").map(Number);

  SP.ouvintes.click.push((e, b) => {
    if (!naTela()) return false;
    const d = b.dataset;
    const mat = (i) => G.programa[Number(i)];
    if (d.pmRm !== undefined) { G.programa.splice(Number(d.pmRm), 1); renderPrograma(); renderResumo(); return true; }
    if (d.pmAll !== undefined) { const [i, v] = iStr(d.pmAll); mat(i).conteudos.forEach(c => { c.on = !!v; }); renderPrograma(); renderResumo(); return true; }
    if (d.ptRm !== undefined) { const [i, k] = iStr(d.ptRm); mat(i).conteudos.splice(k, 1); renderPrograma(); renderResumo(); return true; }
    if (d.pmAdd !== undefined) { adicionarConteudo(Number(d.pmAdd)); return true; }
    if (d.edUsar) {
      const ed = editaisSalvos().find(x => x.id === d.edUsar);
      if (ed) { G.etapa = ETAPA_IDS.includes(ed.etapa) ? ed.etapa : G.etapa; G.titulo = ed.titulo; G.obs = ""; G.programa = ed.materias.map(m => novoItem(m.materia, m.conteudos)); G.fonte = "salvo"; viewIA(); toast("Programa carregado."); }
      return true;
    }
    if (d.edDel) {
      confirmar("Excluir este edital salvo?", "Excluir", "Cancelar").then(ok => { if (ok) { gravarLS(LS.editais, editaisSalvos().filter(x => x.id !== d.edDel)); renderFontePainel(); } });
      return true;
    }
    return false;
  });

  function adicionarConteudo(i) {
    const inp = $(`[data-pm-novo="${i}"]`);
    const t = (inp && inp.value || "").trim();
    if (!t) return;
    G.programa[i].conteudos.push({ t, on: true });
    renderPrograma(); renderResumo();
    const det = $$("#ia-programa details")[i]; if (det) { det.open = true; const novo = $(`[data-pm-novo="${i}"]`); if (novo) novo.focus(); }
  }

  function adicionarMateria() {
    const inp = $("#ia-nova-materia");
    const nome = (inp.value || "").trim();
    if (!nome) return;
    let final = nome;
    if (G.etapa !== "Personalizado") {
      final = IA.mapearMateria(nome);
      if (!final) { toast(`Em ${G.etapa} use uma matéria da lista, ou escolha a etapa Personalizado para nomes livres.`); return; }
    }
    if (G.programa.some(m => m.materia === final)) { toast("Essa matéria já está na lista."); return; }
    G.programa.push(novoItem(final, []));
    renderPrograma(); renderResumo();
    $("#ia-nova-materia").focus();
  }

  Object.assign(SP.acoes, {
    "ia-todas": () => { G.programa.forEach(m => { m.on = true; }); renderPrograma(); renderResumo(); },
    "ia-nenhuma": () => { G.programa.forEach(m => { m.on = false; }); renderPrograma(); renderResumo(); },
    "ia-recarregar-ref": () => { carregarReferencia(); renderPrograma(); renderResumo(); renderFontePainel(); },
    "ia-add-materia": adicionarMateria,
    "ia-url": buscarUrl,
    "ia-analisar": analisar,
    "ia-salvar-edital": salvarEdital,
    "ia-config": abrirConfig,
    "ia-gerar": () => gerar(false),
    "ia-retry": () => gerar(true),
    "ia-cancelar": () => { if (G.ger) { G.ger.cancelado = true; G.ger.abort.abort(); G.ger.parada = "Geração cancelada. As questões já geradas continuam abaixo."; } },
    "ia-sel-todas": () => { G.ger.itens.forEach(x => { x.sel = true; }); renderSaida(); },
    "ia-sel-limpas": () => { G.ger.itens.forEach(x => { x.sel = !x.q.alerta; }); renderSaida(); },
    "ia-salvar": () => salvar(false),
    "ia-salvar-sim": () => salvar(true),
    "ia-json": () => baixar("questoes-ia-simulado-plus.json", JSON.stringify(montarParaSalvar(), null, 2)),
    "ia-descartar": async () => { if (await confirmar("Descartar as questões geradas que ainda não foram salvas?", "Descartar", "Voltar")) { G.ger = null; renderSaida(); renderResumo(); } }
  });

  SP.ouvintes.change.push(e => {
    if (!naTela()) return false;
    const t = e.target;
    if (t.name === "ia-etapa") {
      G.etapa = t.value;
      if (G.fonte === "ref") carregarReferencia();
      else if (G.etapa !== "Personalizado") G.programa = G.programa.filter(m => MATERIA_AREA[m.materia]);
      renderEtapaDica(); renderFontePainel(); renderPrograma(); renderAjPers(); renderResumo(); return true;
    }
    if (t.name === "ia-fonte") {
      G.fonte = t.value;
      if (G.fonte === "ref") carregarReferencia();
      else if (G.fonte === "manual") { G.titulo = ""; G.obs = ""; G.programa = []; }
      renderFontePainel(); renderPrograma(); renderResumo(); return true;
    }
    if (t.id === "ia-arquivo") { if (t.files[0]) lerArquivo(t.files[0]); return true; }
    if (t.dataset.pmOn !== undefined) { G.programa[Number(t.dataset.pmOn)].on = t.checked; renderPrograma(); renderResumo(); return true; }
    if (t.dataset.pt !== undefined) { const [i, k] = iStr(t.dataset.pt); G.programa[i].conteudos[k].on = t.checked; const s = t.closest("details").querySelector("summary"); const m = G.programa[i]; s.textContent = `Conteúdos (${m.conteudos.filter(c => c.on).length} de ${m.conteudos.length})`; return true; }
    if (t.dataset.iaSel !== undefined) { G.ger.itens[Number(t.dataset.iaSel)].sel = t.checked; const sel = G.ger.itens.filter(x => x.sel).length; $$('[data-act="ia-salvar"]').forEach(b => { b.textContent = `Salvar ${sel} no banco`; b.disabled = !sel || G.ger.rodando; }); return true; }
    if (t.dataset.estilo) { const a = G.aj.estilos; const i = a.indexOf(t.dataset.estilo); if (t.checked && i < 0) a.push(t.dataset.estilo); if (!t.checked && i >= 0) a.splice(i, 1); salvarAj(); return true; }
    const mapa = { "ia-dif": () => { G.aj.dificuldade = t.value; }, "ia-nivel": () => { G.aj.nivel = t.value; }, "ia-nalt": () => { G.aj.nAlt = Number(t.value); },
      "ia-coment": () => { G.aj.comentario = t.checked; }, "ia-conferir": () => { G.aj.conferir = t.checked; renderResumo(); } };
    if (mapa[t.id]) { mapa[t.id](); salvarAj(); return true; }
    return false;
  });

  SP.ouvintes.input.push(e => {
    if (!naTela()) return false;
    const t = e.target;
    if (t.dataset.pmQtd !== undefined) { const v = Math.max(0, Math.min(QTD_MAX, parseInt(t.value, 10) || 0)); G.programa[Number(t.dataset.pmQtd)].qtd = v; renderResumo(); return true; }
    if (t.id === "ia-extra") { G.aj.extra = t.value; salvarAj(); return true; }
    return false;
  });

  document.addEventListener("keydown", e => {
    if (!naTela() || e.key !== "Enter") return;
    const t = e.target;
    if (t.dataset && t.dataset.pmNovo !== undefined) { e.preventDefault(); adicionarConteudo(Number(t.dataset.pmNovo)); }
    else if (t.id === "ia-nova-materia") { e.preventDefault(); adicionarMateria(); }
  });
})();

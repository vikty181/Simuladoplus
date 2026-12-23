/* ==========================================================
   Montar simulado → fazer simulado → resultado
   ========================================================== */
(() => {
  "use strict";
  const { S, app, LETRAS, LS, $, $$, esc, pad, plural, pct, fmtN, fmtTempo, embaralhar, alternar, lerLS, gravarLS,
    toast, confirmar, todas, filtrar, usarExemplos, areasDaEtapa, materiasDaEtapa, daEtapa, tagsQuestao,
    htmlQuestaoRevisao, htmlBarras, htmlBarrasAreas, normalizarMaterias, ir, chaveMat, rotuloMateria } = SP;

  /* ==========================================================
     1. MONTAR SIMULADO
     ========================================================== */
  function viewHome() {
    const cfg = S.cfg;
    normalizarMaterias(cfg);
    const qs = todas().filter(q => daEtapa(q, cfg.etapa));
    const anos = Array.from(new Set(qs.map(q => q.ano).filter(Boolean))).sort((a, b) => b - a);
    cfg.anos = cfg.anos.filter(a => anos.includes(a));
    const temExemplo = qs.some(q => q.exemplo);
    const semReais = !qs.some(q => !q.exemplo);
    const temIA = qs.some(q => q.ia);
    const areas = areasDaEtapa(cfg.etapa);
    const semMaterias = !areas.some(a => a.materias.length);
    const temSoArea = (a) => cfg.etapa !== "Personalizado" && qs.some(q => !q.materia && q.area === a.id);

    app.innerHTML = `
    <section class="pagina">
      <div class="intro">
        <h1>Monte seu simulado</h1>
        <p>Escolha a etapa, selecione áreas e matérias e monte sua sessão. Use o modo prova ou estudo, com correção e comentários.</p>
      </div>

      ${semReais ? `
      <div class="aviso-banco">
        <span>${cfg.etapa === "Personalizado"
          ? "Você ainda não tem questões personalizadas."
          : `Seu banco ainda não tem questões de ${esc(cfg.etapa)}${temExemplo ? `. Por enquanto o site usa ${qs.length} questões de exemplo só para você testar` : ""}.`}
          Gere questões com IA a partir do edital ou adicione as suas.</span>
        <button type="button" class="btn mini primario" data-act="ir-ia">Gerar com IA</button>
        <button type="button" class="btn mini" data-act="ir-banco">Adicionar questões</button>
      </div>` : ""}

      <form id="form-config" class="layout-home" autocomplete="off">
        <fieldset aria-label="Áreas e matérias">
          <div class="areas-topo">
            <h2>Áreas e matérias</h2>
            <div class="acoes">
              <button type="button" class="link" data-act="marcar-tudo">Marcar tudo</button>
              <button type="button" class="link" data-act="limpar-tudo">Limpar</button>
            </div>
          </div>
          ${semMaterias ? `<div class="vazio"><p>Nenhuma matéria personalizada ainda. Elas aparecem aqui quando você gera ou adiciona questões na etapa Personalizado.</p>
            <button type="button" class="btn primario" data-act="ir-ia">Gerar questões com IA</button></div>` : areas.map(a => `
            <div class="area">
              <label class="area-cab">
                <input type="checkbox" data-area-check="${a.id}">
                <span>${esc(a.nome)}</span>
                <em class="n"></em>
              </label>
              ${(a.materias.length > 1 || a.sempreLista) ? `
              <div class="materias">
                ${a.materias.map(m => `
                  <label class="mat">
                    <input type="checkbox" data-materia="${esc(m)}">
                    <span>${esc(m)}</span>
                    <em class="n"></em>
                  </label>`).join("")}
                ${temSoArea(a) ? `
                  <label class="mat">
                    <input type="checkbox" data-materia="${AREA_TOKEN(a.id)}">
                    <span>Só da área (sem matéria definida)</span>
                    <em class="n"></em>
                  </label>` : ""}
              </div>` : ""}
            </div>`).join("")}
          ${cfg.etapa === "Personalizado" ? "" : `<p class="dica">Em Inglês e Espanhol, marque só a língua estrangeira que você escolheu na inscrição.</p>`}
        </fieldset>

        <aside class="painel">
          <h2>Ajustes</h2>

          <div class="campo seletor-etapa">
            <label for="etapa-simulada">Etapa</label>
            <select id="etapa-simulada">
              ${ETAPAS.map(e => `<option value="${esc(e.id)}" ${cfg.etapa === e.id ? "selected" : ""}>${esc(e.nome)} — ${esc(e.detalhe)}</option>`).join("")}
            </select>
            <p class="dica">O banco e os anos disponíveis são filtrados pela etapa escolhida.</p>
          </div>

          ${FORMATOS_PROVA[cfg.etapa] ? `
          <fieldset id="bloco-montagem">
            <legend>Montagem do simulado</legend>
            <label class="radio"><input type="radio" name="montagem" value="livre"><span><b>Livre</b>: você escolhe matérias, quantidade e tempo.</span></label>
            <label class="radio"><input type="radio" name="montagem" value="prova"><span><b>Formato da prova ${esc(cfg.etapa)}</b>: monta o caderno por dia e por área, como na prova real.</span></label>
            <div id="opcoes-prova"></div>
          </fieldset>` : ""}

          ${anos.length ? `
          <fieldset>
            <legend>Ano da prova</legend>
            <div class="chips">
              ${anos.map(a => `<label class="chip"><input type="checkbox" data-ano="${a}"><span>${a}</span></label>`).join("")}
            </div>
            <p class="dica">Sem nenhum ano marcado, entram todos.</p>
          </fieldset>` : ""}

          ${(temIA || qs.some(q => !q.exemplo && !q.ia)) ? `
          <fieldset>
            <legend>Origem das questões</legend>
            <label class="check"><input id="usar-provas" type="checkbox"><span>Provas importadas e questões minhas</span></label>
            <label class="check"><input id="usar-ia" type="checkbox"><span>Geradas por IA</span></label>
          </fieldset>` : ""}

          <div class="campo">
            <label for="qtd">Quantidade de questões</label>
            <div class="inline">
              <input id="qtd" type="number" min="1" inputmode="numeric" value="${cfg.qtd}">
              <button type="button" class="btn suave mini" data-act="qtd-todas">Todas</button>
            </div>
          </div>

          <div class="campo">
            <label for="ordem">Ordem das questões</label>
            <select id="ordem">
              <option value="aleatoria">Aleatória (mistura as matérias)</option>
              <option value="original">Mesma ordem do banco</option>
            </select>
          </div>

          <fieldset>
            <legend>Modo</legend>
            <label class="radio"><input type="radio" name="modo" value="final"><span><b>Prova</b>: o gabarito só aparece no final.</span></label>
            <label class="radio"><input type="radio" name="modo" value="estudo"><span><b>Estudo</b>: mostra o gabarito e o comentário depois de cada resposta.</span></label>
          </fieldset>

          <div class="campo">
            <label class="check"><input id="tempo-on" type="checkbox"><span>Usar cronômetro regressivo</span></label>
            <div class="inline sub">
              <input id="minutos" type="number" min="1" inputmode="numeric" value="${cfg.minutos}" aria-label="Minutos de prova">
              <span>minutos</span>
            </div>
          </div>

          ${temExemplo ? `<label class="check"><input id="exemplos-on" type="checkbox"><span>Incluir questões de exemplo (não são da UPE)</span></label>` : ""}

          <div id="resumo" class="resumo" aria-live="polite"></div>
          <button id="btn-iniciar" type="submit" class="btn primario grande">Iniciar simulado</button>
        </aside>
      </form>
    </section>`;
    sincronizarHome();
  }

  /* ---------- formato da prova (ENEM, SSA 1, 2 e 3) ---------- */
  const modoProva = () => S.cfg.montagem === "prova" && !!FORMATOS_PROVA[S.cfg.etapa];
  const horas = (min) => `${Math.floor(min / 60)}h${min % 60 ? pad(min % 60) : ""}`;
  const diasEscolhidos = (cfg) => {
    const fmt = FORMATOS_PROVA[cfg.etapa];
    return cfg.dia === "ambos" ? fmt.dias : fmt.dias.filter(d => d.id === (cfg.dia || "1"));
  };

  // Monta o caderno: para cada dia e área, na ordem da prova, sorteia (ou pega em ordem) as questões do banco.
  function planejarProva(cfg, embaralhado) {
    const dias = diasEscolhidos(cfg);
    const pool = filtrar(cfg);
    const qs = [], secoes = [], faltas = [];
    let minutos = 0;
    dias.forEach(dia => {
      minutos += dia.minutos;
      dia.areas.forEach(ar => {
        const grupo = pool.filter(q => q.area === ar.id);
        const ord = embaralhado && cfg.ordem === "aleatoria" ? embaralhar(grupo) : grupo;
        const esc_ = ord.slice(0, ar.n);
        secoes.push({
          titulo: (dias.length > 1 ? dia.nome + " · " : "") + AREA_CURTO[ar.id],
          area: ar.id, previstas: ar.n, inicio: qs.length, fim: qs.length + esc_.length - 1
        });
        qs.push(...esc_);
        if (esc_.length < ar.n) faltas.push({ area: ar.id, faltam: ar.n - esc_.length });
      });
    });
    const rotulo = `${cfg.etapa} · ${cfg.dia === "ambos" ? "2 dias" : (dias[0] ? dias[0].nome : "")}`;
    return { qs, secoes: secoes.filter(s => s.fim >= s.inicio), faltas, minutos, rotulo };
  }

  function renderOpcoesProva() {
    const el = $("#opcoes-prova");
    if (!el) return;
    if (!modoProva()) { el.innerHTML = ""; return; }
    const cfg = S.cfg, fmt = FORMATOS_PROVA[cfg.etapa];
    const dia = cfg.dia || "1";
    const pool = filtrar(cfg), disp = {};
    pool.forEach(q => { disp[q.area] = (disp[q.area] || 0) + 1; });
    const lista = diasEscolhidos(cfg).map(d => `
      <li><b>${esc(d.nome)}</b> · ${horas(d.minutos)}<br>
        ${d.areas.map(a => {
          const tem = disp[a.id] || 0;
          return `<span style="${tem < a.n ? "color:var(--erro)" : ""}">${esc(AREA_CURTO[a.id])}: ${a.n} questões (no banco: ${tem})</span>`;
        }).join(" · ")}</li>`).join("");
    el.innerHTML = `
      <div class="chips" role="radiogroup" aria-label="Dia da prova" style="margin:.6rem 0">
        ${[["1", "1º dia"], ["2", "2º dia"], ["ambos", "Os 2 dias juntos"]].map(([v, t]) => `<label class="chip"><input type="radio" name="dia" value="${v}" ${dia === v ? "checked" : ""}><span>${t}</span></label>`).join("")}
      </div>
      <ul style="list-style:none;padding:0;margin:0 0 .6rem;display:grid;gap:.5rem;font-size:.92rem">${lista}</ul>
      <label class="check"><input id="tempo-prova" type="checkbox" ${cfg.tempoProva === false ? "" : "checked"}><span>Usar o tempo da prova (cronômetro regressivo)</span></label>
      ${dia === "ambos" ? `<p class="dica">Dica: na prova real os dias são separados. Fazer os 2 juntos soma o tempo dos dois.</p>` : ""}
      <p class="dica">${esc(fmt.obs)}</p>
      <p class="dica">A ordem das questões vale <i>dentro de cada área</i>. Use as matérias à esquerda para escolher a língua estrangeira (Inglês ou Espanhol).</p>`;
  }

  // matérias da área + a opção "só da área", quando ela aparece na tela
  function itensDaArea(a) {
    const tk = AREA_TOKEN(a.id);
    return a.materias.concat($(`[data-materia="${tk}"]`) ? [tk] : []);
  }

  function sincronizarHome() {
    const cfg = S.cfg;
    const base = filtrar(cfg, { ignorarMateria: true });
    const porMat = {};
    base.forEach(q => { const k = chaveMat(q); porMat[k] = (porMat[k] || 0) + 1; });

    $$("[data-materia]").forEach(el => {
      const m = el.dataset.materia;
      el.checked = cfg.materias.includes(m);
      const n = el.closest("label") && el.closest("label").querySelector(".n");
      if (n) n.textContent = fmtN(porMat[m] || 0);
    });
    areasDaEtapa(cfg.etapa).forEach(a => {
      const box = $(`[data-area-check="${a.id}"]`);
      if (!box) return;
      const itens = itensDaArea(a);
      const marcadas = itens.filter(m => cfg.materias.includes(m)).length;
      box.checked = itens.length > 0 && marcadas === itens.length;
      box.indeterminate = marcadas > 0 && marcadas < itens.length;
      const total = itens.reduce((s, m) => s + (porMat[m] || 0), 0);
      box.closest("label").querySelector(".n").textContent = fmtN(total);
    });
    $$("[data-ano]").forEach(el => { el.checked = cfg.anos.includes(Number(el.dataset.ano)); });

    $("#ordem").value = cfg.ordem;
    $$('input[name="modo"]').forEach(r => { r.checked = r.value === cfg.modo; });
    $("#tempo-on").checked = cfg.tempo;
    $("#minutos").disabled = !cfg.tempo;
    const ex = $("#exemplos-on");
    if (ex) ex.checked = usarExemplos(cfg);
    const up = $("#usar-provas"), ui = $("#usar-ia");
    if (up) up.checked = cfg.usarProvas;
    if (ui) ui.checked = cfg.usarIA;
    const qtdEl = $("#qtd"), minEl = $("#minutos");
    if (document.activeElement !== qtdEl) qtdEl.value = cfg.qtd;
    if (document.activeElement !== minEl) minEl.value = cfg.minutos;

    $$('input[name="montagem"]').forEach(r => { r.checked = r.value === (cfg.montagem || "livre"); });
    const prova = modoProva();
    ["#qtd", "#tempo-on", "#minutos"].forEach(sel => { const e = $(sel); if (e) e.disabled = prova || (sel === "#minutos" && !cfg.tempo); });
    const btTodas = $('[data-act="qtd-todas"]'); if (btTodas) btTodas.disabled = prova;
    renderOpcoesProva();
    if (prova) {
      const p = planejarProva(cfg, false);
      const previstas = p.secoes.reduce((s, x) => s + x.previstas, 0);
      $("#resumo").innerHTML = p.qs.length
        ? `<strong>${fmtN(p.qs.length)}</strong><span>de ${previstas} previstas na prova · ${horas(p.minutos)} de tempo${p.faltas.length ? ` · <b>faltam ${p.faltas.map(f => `${f.faltam} de ${AREA_CURTO[f.area]}`).join(", ")}</b> no seu banco` : ""}.</span>`
        : `Seu banco não tem questões dessas áreas com os filtros atuais. Gere questões com IA, importe provas ou marque mais matérias.`;
      $("#btn-iniciar").disabled = !p.qs.length;
      return;
    }

    const disp = filtrar(cfg).length;
    const n = Math.min(cfg.qtd, disp);
    $("#resumo").innerHTML = disp
      ? `<strong>${fmtN(n)}</strong><span>${disp === n ? "É tudo o que está disponível com esses filtros." : `de ${disp} disponíveis com esses filtros.`}</span>`
      : `Nenhuma questão com esses filtros. Marque outra matéria, gere questões com IA ou adicione questões no banco.`;
    $("#btn-iniciar").disabled = !disp;
  }

  function iniciar(qsDadas, over = {}) {
    const cfg = S.cfg;
    let qs = qsDadas, prova = null;
    if (!qs && modoProva()) {
      prova = planejarProva(cfg, true);
      if (!prova.qs.length) return;
      qs = prova.qs;
      if (prova.faltas.length) toast(`Faltaram questões no banco: ${prova.faltas.map(f => `${f.faltam} de ${AREA_CURTO[f.area]}`).join(", ")}. O simulado usa as que existem.`);
    } else if (!qs) {
      const pool = filtrar(cfg);
      if (!pool.length) return;
      qs = (cfg.ordem === "aleatoria" ? embaralhar(pool) : pool).slice(0, Math.max(1, Math.min(cfg.qtd, pool.length)));
    }
    const modo = over.modo || cfg.modo;
    const usaTempo = over.tempo !== undefined ? over.tempo : cfg.tempo;
    S.sim = {
      qs, resp: {}, marc: new Set(), atual: 0,
      inicio: Date.now(),
      limite: prova ? (cfg.tempoProva === false ? null : prova.minutos * 60) : (usaTempo ? cfg.minutos * 60 : null),
      secoes: prova ? prova.secoes : null,
      rotulo: prova ? prova.rotulo : "",
      modo,
      timer: null
    };
    gravarLS(LS.prefs, cfg);
    ir("sim");
  }
  SP.iniciar = iniciar;

  /* ==========================================================
     2. SIMULADO
     ========================================================== */
  function viewSim(focoSel) {
    const sim = S.sim;
    const i = sim.atual, q = sim.qs[i], n = sim.qs.length;
    const marcada = sim.resp[q.id];
    const revelar = sim.modo === "estudo" && !!marcada;
    const feitas = Object.keys(sim.resp).length;
    const acertou = marcada === q.gabarito;
    const sec = sim.secoes && sim.secoes.find(s => i >= s.inicio && i <= s.fim);

    app.innerHTML = `
    <section class="pagina">
      <div class="sim-topo">
        <div class="progresso">
          <span>Questão ${i + 1} de ${n}</span>
          <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${feitas}"><i style="width:${(feitas / n) * 100}%"></i></div>
          <small>${feitas} ${plural(feitas, "respondida", "respondidas")}</small>
        </div>
        <div id="cronometro" class="cronometro"></div>
        <button type="button" class="btn" data-act="finalizar">Finalizar simulado</button>
      </div>

      <div class="sim-grade">
        <article class="questao">
          <header class="q-meta">${sec ? `<span class="tag">${esc(sec.titulo)} · ${i - sec.inicio + 1}/${sec.fim - sec.inicio + 1}</span>` : ""}${tagsQuestao(q)}</header>
          ${q.texto ? `<div class="texto-base">${esc(q.texto)}</div>` : ""}
          ${q.imagem ? `<figure class="figura"><img src="${esc(q.imagem)}" alt="Figura da questão"></figure>` : ""}
          <p class="enunciado">${esc(q.enunciado)}</p>

          <div class="alts" role="group" aria-label="Alternativas">
            ${q.alternativas.map((txt, k) => {
              const L = LETRAS[k];
              let cls = "alt";
              if (marcada === L) cls += " sel";
              if (revelar) {
                if (L === q.gabarito) cls += " certa";
                else if (L === marcada) cls += " errada";
              }
              return `<button type="button" class="${cls}" data-alt="${L}" aria-pressed="${marcada === L}" ${revelar ? 'aria-disabled="true"' : ""}>
                <span class="bolha">${L}</span><span class="alt-txt">${esc(txt)}</span></button>`;
            }).join("")}
          </div>

          ${revelar ? `
          <div class="feedback ${acertou ? "ok" : "erro"}">
            <strong>${acertou ? "Correto!" : `Não foi dessa vez. A resposta certa é a ${q.gabarito}.`}</strong>
            ${q.comentario ? `<p>${esc(q.comentario)}</p>` : ""}
            ${q.fonte ? `<p class="fonte">Fonte: ${esc(q.fonte)}</p>` : ""}
            ${q.ia ? `<p class="fonte">Questão criada por IA: se algo parecer estranho, confira em outra fonte.</p>` : ""}
          </div>` : ""}

          <footer class="q-nav">
            <button type="button" class="btn suave" data-act="anterior" ${i === 0 ? "disabled" : ""}>Anterior</button>
            <button type="button" class="btn suave ${sim.marc.has(q.id) ? "ativo" : ""}" data-act="marcar" aria-pressed="${sim.marc.has(q.id)}">${sim.marc.has(q.id) ? "Tirar marca de revisão" : "Marcar para revisar"}</button>
            ${marcada && !revelar ? `<button type="button" class="btn suave" data-act="limpar-resp">Limpar resposta</button>` : ""}
            <button type="button" class="btn primario" data-act="${i === n - 1 ? "finalizar" : "proxima"}">${i === n - 1 ? "Finalizar" : "Próxima"}</button>
          </footer>
        </article>

        <aside class="cartao" aria-label="Cartão-resposta">
          <h2>Cartão-resposta</h2>
          <div class="cartao-linhas">
            ${sim.qs.map((qq, k) => {
              const r = sim.resp[qq.id];
              const sc = sim.secoes && sim.secoes.find(s => s.inicio === k);
              const cab = sc ? `<div style="font:700 .74rem var(--ui);text-transform:uppercase;letter-spacing:.03em;color:var(--suave);margin:.7rem 0 .15rem .3rem">${esc(sc.titulo)}</div>` : "";
              return `${cab}<div class="linha ${k === i ? "atual" : ""} ${sim.marc.has(qq.id) ? "marcada" : ""}">
                <button type="button" class="num" data-ir="${k}" aria-label="Ir para a questão ${k + 1}">${k + 1}</button>
                ${LETRAS.map((L, li) => {
                  if (li >= qq.alternativas.length) return `<span class="b vazia" aria-hidden="true"></span>`;
                  let c = "b";
                  if (r === L) {
                    c += " cheia";
                    if (sim.modo === "estudo") c += (L === qq.gabarito ? " certa" : " errada");
                  }
                  return `<button type="button" class="${c}" data-bolha="${k}:${L}" aria-pressed="${r === L}" aria-label="Questão ${k + 1}, alternativa ${L}">${L}</button>`;
                }).join("")}
              </div>`;
            }).join("")}
          </div>
          <div class="legenda">
            <span><i class="amostra-marca"></i> marcada para revisão</span>
            <span>Atalhos: A–E responde, ← → navega</span>
          </div>
        </aside>
      </div>
    </section>`;

    const atual = $(".linha.atual");
    const caixa = $(".cartao-linhas");
    if (atual && caixa) caixa.scrollTop = atual.offsetTop - caixa.clientHeight / 2 + atual.clientHeight / 2;

    if (!sim.timer) sim.timer = setInterval(tick, 1000);
    tick();
    if (focoSel) { const el = $(focoSel); if (el) el.focus({ preventScroll: true }); }
  }

  function tick() {
    const sim = S.sim, el = $("#cronometro");
    if (!sim || !el || S.view !== "sim") return;
    const decorrido = (Date.now() - sim.inicio) / 1000;
    if (sim.limite) {
      const resta = sim.limite - decorrido;
      el.textContent = "Restam " + fmtTempo(resta);
      el.classList.toggle("urgente", resta <= 300);
      if (resta <= 0) { toast("Tempo esgotado. O simulado foi finalizado."); finalizar(); }
    } else {
      el.textContent = "Tempo " + fmtTempo(decorrido);
    }
  }

  function responder(k, L, focoSel) {
    const sim = S.sim, q = sim.qs[k];
    if (!q || LETRAS.indexOf(L) >= q.alternativas.length) return;
    if (sim.modo === "estudo" && sim.resp[q.id]) return;
    if (sim.resp[q.id] === L) delete sim.resp[q.id];
    else sim.resp[q.id] = L;
    sim.atual = k;
    viewSim(focoSel);
  }

  function mover(delta, focoSel) {
    const sim = S.sim;
    const novo = sim.atual + delta;
    if (novo < 0 || novo >= sim.qs.length) return;
    sim.atual = novo;
    viewSim(focoSel);
    window.scrollTo(0, 0);
  }

  async function pedirFinalizar() {
    const sim = S.sim;
    const brancas = sim.qs.length - Object.keys(sim.resp).length;
    const msg = brancas
      ? `Você deixou ${fmtN(brancas)} em branco. Finalizar mesmo assim?`
      : "Finalizar o simulado e ver o resultado?";
    if (await confirmar(msg, "Finalizar", "Continuar simulado")) finalizar();
  }

  function finalizar() {
    const sim = S.sim;
    if (!sim) return;
    clearInterval(sim.timer);
    $$("dialog[open]").forEach(d => d.close());

    const decorrido = Math.round((Date.now() - sim.inicio) / 1000);
    const duracao = sim.limite ? Math.min(decorrido, sim.limite) : decorrido;
    const itens = sim.qs.map(q => {
      const resp = sim.resp[q.id] || null;
      return { id: q.id, materia: q.materia, area: q.area || "", assunto: q.assunto, resp, gab: q.gabarito, ok: resp === q.gabarito };
    });
    const acertos = itens.filter(x => x.ok).length;
    const respondidas = itens.filter(x => x.resp).length;

    // Histórico: só entram questões que não são de exemplo
    const porMateria = {}, porArea = {}, porAssunto = {};
    let totalReal = 0, acertosReais = 0;
    itens.forEach((it, k) => {
      if (sim.qs[k].exemplo) return;
      totalReal++;
      if (it.ok) acertosReais++;
      if (it.materia) {
        const p = porMateria[it.materia] || (porMateria[it.materia] = { t: 0, a: 0 });
        p.t++; if (it.ok) p.a++;
      }
      if (it.area) {
        const pr = porArea[it.area] || (porArea[it.area] = { t: 0, a: 0 });
        pr.t++; if (it.ok) pr.a++;
      }
      if (it.assunto) {
        const ch = (it.materia || AREA_CURTO[it.area] || "Geral") + " · " + it.assunto;
        const pa = porAssunto[ch] || (porAssunto[ch] = { t: 0, a: 0 });
        pa.t++; if (it.ok) pa.a++;
      }
    });
    const soExemplos = totalReal === 0;
    if (!soExemplos) {
      const hist = lerLS(LS.hist, []);
      hist.unshift({ data: new Date().toISOString(), etapa: S.cfg.etapa, total: totalReal, acertos: acertosReais, duracao, porMateria, porArea, porAssunto, prova: sim.rotulo || "" });
      gravarLS(LS.hist, hist.slice(0, 100));
    }

    // Caderno de erros: errou entra; acertou depois sai; em branco não muda
    const erros = SP.lerErros();
    itens.forEach((it, k) => {
      if (sim.qs[k].exemplo || !it.resp) return;
      if (it.ok) delete erros[it.id];
      else {
        const e = erros[it.id] || { n: 0 };
        e.n = (e.n || 0) + 1; e.em = new Date().toISOString();
        e.alts = e.alts || {};
        e.alts[it.resp] = (e.alts[it.resp] || 0) + 1;      // ex.: { B: 2, D: 1 }
        erros[it.id] = e;
      }
    });
    gravarLS(LS.erros, erros);

    S.resultado = {
      total: itens.length, acertos, respondidas, duracao, itens,
      qs: sim.qs, marcadas: Array.from(sim.marc), rotulo: sim.rotulo || "", secoes: sim.secoes || null, soExemplos
    };
    S.filtroRev = "todas";
    S.sim = null;
    ir("resultado");
  }

  /* ==========================================================
     3. RESULTADO
     ========================================================== */
  function viewResultado() {
    const r = S.resultado;
    const erradas = r.respondidas - r.acertos;
    const brancas = r.total - r.respondidas;
    const porMat = {}, porArea = {}, assuntosErrados = {};
    r.itens.forEach(it => {
      if (it.materia) {
        const p = porMat[it.materia] || (porMat[it.materia] = { t: 0, a: 0 });
        p.t++; if (it.ok) p.a++;
      }
      if (it.area) {
        const pr = porArea[it.area] || (porArea[it.area] = { t: 0, a: 0 });
        pr.t++; if (it.ok) pr.a++;
      }
      if (!it.ok && it.resp && it.assunto) { const ch = (it.materia || AREA_CURTO[it.area] || "Geral") + " · " + it.assunto; assuntosErrados[ch] = (assuntosErrados[ch] || 0) + 1; }
    });
    const refazer = r.total - r.acertos;
    const reforco = Object.entries(assuntosErrados).sort((a, b) => b[1] - a[1]).slice(0, 6);

    app.innerHTML = `
    <section class="pagina">
      <div class="res-topo">
        ${r.rotulo ? `<span class="tag">${esc(r.rotulo)}</span>` : ""}
        <h1>Você acertou ${r.acertos} de ${r.total}</h1>
        <p>${pct(r.acertos, r.total)}% de aproveitamento em ${fmtTempo(r.duracao)}. ${erradas} ${plural(erradas, "errada", "erradas")} e ${brancas} em branco.</p>
        <div class="acoes">
          <button type="button" class="btn primario" data-act="refazer" ${refazer ? "" : "disabled"}>Refazer as que errei ou deixei em branco (${refazer})</button>
          <button type="button" class="btn" data-act="novo">Novo simulado</button>
          <button type="button" class="btn suave" data-act="ir-desempenho">Ver desempenho geral</button>
        </div>
        ${r.soExemplos ? `<p class="nota">Este simulado usou só questões de exemplo, então não entrou no seu histórico de desempenho.</p>` : `<p class="nota">As questões que você errou foram para o seu <button type="button" class="link" data-act="ir-erros">caderno de erros</button>.</p>`}
      </div>

      ${r.secoes && r.secoes.length ? `
      <div class="secao">
        <h2>Por parte da prova</h2>
        <div class="grupo-barras">
          ${r.secoes.map(s => {
            const its = r.itens.slice(s.inicio, s.fim + 1), a = its.filter(x => x.ok).length, p = pct(a, its.length);
            return `<div class="barra-linha"><span>${esc(s.titulo)}</span><div class="trilho" role="img" aria-label="${p}% de acertos"><i style="width:${p}%"></i></div><span class="bl-val">${a}/${its.length} (${p}%)</span></div>`;
          }).join("")}
        </div>
      </div>` : ""}

      ${Object.keys(porArea).length ? `
      <div class="secao">
        <h2>Desempenho por área de conhecimento</h2>
        ${htmlBarrasAreas(porArea)}
      </div>` : ""}

      ${Object.keys(porMat).length ? `
      <div class="secao">
        <h2>Desempenho por matéria</h2>
        ${htmlBarras(porMat)}
      </div>` : ""}

      ${reforco.length ? `
      <div class="secao">
        <h2>Assuntos para reforçar</h2>
        <ul class="lista-reforco">${reforco.map(([a, n]) => `<li><span>${esc(a)}</span><b>${n} ${plural(n, "erro", "erros")}</b></li>`).join("")}</ul>
      </div>` : ""}

      <div class="secao">
        <h2>Revisão das questões</h2>
        <div class="filtros" id="filtros-rev">
          ${[["todas", "Todas"], ["erradas", "Erradas"], ["branco", "Em branco"], ["marcadas", "Marcadas para revisão"]]
            .map(([v, t]) => `<button type="button" class="btn mini suave" data-filtro="${v}">${t}</button>`).join("")}
        </div>
        <div id="revisao"></div>
      </div>
    </section>`;
    renderRevisao();
  }

  function renderRevisao() {
    const r = S.resultado, f = S.filtroRev;
    $$("#filtros-rev button").forEach(b => b.classList.toggle("ativo", b.dataset.filtro === f));
    const html = r.qs.map((q, k) => {
      const it = r.itens[k];
      const status = !it.resp ? "branco" : (it.ok ? "certa" : "errada");
      const marcada = r.marcadas.includes(q.id);
      if (f === "erradas" && status !== "errada") return "";
      if (f === "branco" && status !== "branco") return "";
      if (f === "marcadas" && !marcada) return "";
      const rotulo = { certa: "Acertou", errada: "Errou", branco: "Em branco" }[status];
      return `<details class="rev ${status}">
        <summary>
          <span class="rev-n">${k + 1}</span>
          <span>${esc(rotuloMateria(q))}</span>
          ${marcada ? `<span class="flag-rev">revisar</span>` : ""}
          <span class="rev-status">${rotulo}${it.resp && !it.ok ? ` (marcou ${it.resp}, certa ${it.gab})` : ""}${!it.resp ? ` (certa ${it.gab})` : ""}</span>
        </summary>
        <div class="rev-corpo">${htmlQuestaoRevisao(q, it.resp)}</div>
      </details>`;
    }).join("");
    $("#revisao").innerHTML = html || `<div class="vazio">Nenhuma questão neste filtro.</div>`;
  }

  function refazerErradas() {
    const r = S.resultado;
    if (!r) return;
    const qs = r.qs.filter((q, k) => !r.itens[k].ok);
    if (qs.length) iniciar(embaralhar(qs));
  }

  /* ==========================================================
     EVENTOS
     ========================================================== */
  Object.assign(SP.views, { home: viewHome, sim: viewSim, resultado: viewResultado });

  SP.ouvintes.click.push((e, b) => {
    const d = b.dataset, sim = S.sim;
    if (d.alt && sim) { responder(sim.atual, d.alt, `[data-alt="${d.alt}"]`); return true; }
    if (d.bolha && sim) { const [k, L] = d.bolha.split(":"); responder(Number(k), L); return true; }
    if (d.ir !== undefined && sim) { sim.atual = Number(d.ir); viewSim(); return true; }
    if (d.filtro) { S.filtroRev = d.filtro; renderRevisao(); return true; }
    return false;
  });

  Object.assign(SP.acoes, {
    "marcar-tudo": () => { S.cfg.materias = materiasDaEtapa(S.cfg.etapa); gravarLS(LS.prefs, S.cfg); sincronizarHome(); },
    "limpar-tudo": () => { S.cfg.materias = []; gravarLS(LS.prefs, S.cfg); sincronizarHome(); },
    "qtd-todas": () => { S.cfg.qtd = Math.max(1, filtrar(S.cfg).length); gravarLS(LS.prefs, S.cfg); sincronizarHome(); },
    "ir-banco": () => ir("banco"),
    "ir-ia": () => ir("ia"),
    "ir-erros": () => ir("erros"),
    "ir-desempenho": () => ir("historico"),
    "novo": () => ir("home"),
    "refazer": refazerErradas,
    "anterior": () => mover(-1, '[data-act="anterior"]'),
    "proxima": () => mover(1, '[data-act="proxima"]'),
    "marcar": () => {
      const sim = S.sim, id = sim.qs[sim.atual].id;
      if (sim.marc.has(id)) sim.marc.delete(id); else sim.marc.add(id);
      viewSim('[data-act="marcar"]');
    },
    "limpar-resp": () => { const sim = S.sim; delete sim.resp[sim.qs[sim.atual].id]; viewSim(); },
    "finalizar": pedirFinalizar
  });

  SP.ouvintes.change.push(e => {
    const t = e.target;
    if (S.view !== "home") return false;
    const cfg = S.cfg;
    if (t.id === "etapa-simulada") {
      cfg.etapa = t.value; cfg.anos = []; cfg.exemplos = null;
      normalizarMaterias(cfg);
      gravarLS(LS.prefs, cfg); viewHome(); return true;
    }
    if (t.dataset.materia !== undefined) alternar(cfg.materias, t.dataset.materia, t.checked);
    else if (t.dataset.areaCheck !== undefined) itensDaArea(areasDaEtapa(cfg.etapa).find(a => a.id === t.dataset.areaCheck)).forEach(m => alternar(cfg.materias, m, t.checked));
    else if (t.dataset.ano !== undefined) alternar(cfg.anos, Number(t.dataset.ano), t.checked);
    else if (t.id === "ordem") cfg.ordem = t.value;
    else if (t.name === "modo") cfg.modo = t.value;
    else if (t.id === "tempo-on") cfg.tempo = t.checked;
    else if (t.id === "exemplos-on") cfg.exemplos = t.checked;
    else if (t.id === "usar-provas") cfg.usarProvas = t.checked;
    else if (t.id === "usar-ia") cfg.usarIA = t.checked;
    else if (t.name === "montagem") cfg.montagem = t.value;
    else if (t.name === "dia") cfg.dia = t.value;
    else if (t.id === "tempo-prova") cfg.tempoProva = t.checked;
    else return false;
    gravarLS(LS.prefs, cfg);
    sincronizarHome();
    return true;
  });

  SP.ouvintes.input.push(e => {
    const t = e.target;
    if (S.view !== "home") return false;
    if (t.id === "qtd") { const v = parseInt(t.value, 10); if (v > 0) { S.cfg.qtd = v; gravarLS(LS.prefs, S.cfg); sincronizarHome(); } return true; }
    if (t.id === "minutos") { const v = parseInt(t.value, 10); if (v > 0) { S.cfg.minutos = v; gravarLS(LS.prefs, S.cfg); } return true; }
    return false;
  });

  SP.ouvintes.submit.push(e => {
    if (e.target.id === "form-config") { e.preventDefault(); iniciar(); return true; }
    return false;
  });

  document.addEventListener("keydown", e => {
    if (S.view !== "sim" || !S.sim || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest("input, textarea, select, dialog")) return;
    const k = e.key.toLowerCase();
    if (k === "arrowright") { mover(1); return; }
    if (k === "arrowleft") { mover(-1); return; }
    if (k.length === 1) {
      const idx = "abcde".indexOf(k) >= 0 ? "abcde".indexOf(k) : "12345".indexOf(k);
      if (idx >= 0 && idx < S.sim.qs[S.sim.atual].alternativas.length) responder(S.sim.atual, LETRAS[idx], `[data-alt="${LETRAS[idx]}"]`);
    }
  });
})();

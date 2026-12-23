/* ==========================================================
   Banco de questões: lista, filtros, adicionar/editar,
   importar JSON, backup e restauração.
   ========================================================== */
(() => {
  "use strict";
  const { S, app, LETRAS, LS, $, $$, esc, plural, fmtN, cortar, lerLS, gravarLS, toast, confirmar, baixar, novoId,
    todas, custom, salvarCustom, invalidar, validarQuestao, htmlQuestaoRevisao, ir, ROTULO_DIF, rotuloMateria, chaveMat } = SP;

  const tipoOrigem = (q) => {
    if (q.exemplo) return "exemplo";
    if (q.ia) return "ia";
    if (q.origem === "arquivo" || String(q.id).startsWith("pdf-")) return "prova";
    return "manual";
  };
  const ROTULO_ORIGEM = { exemplo: "exemplo", ia: "IA", prova: "prova", manual: "minha" };

  function gruposArea(sel) {
    return `<optgroup label="Por área de conhecimento (todas as matérias da área)">${AREAS.map(a => `<option value="area:${a.id}" ${sel === "area:" + a.id ? "selected" : ""}>${esc(AREA_CURTO[a.id])}</option>`).join("")}</optgroup>` +
      `<optgroup label="Só a área (sem matéria definida)">${AREAS_SO_AREA.map(a => `<option value="${AREA_TOKEN(a.id)}" ${sel === AREA_TOKEN(a.id) ? "selected" : ""}>${esc(AREA_CURTO[a.id])} (só área)</option>`).join("")}</optgroup>`;
  }

  function opcoesMateria(selecionada) {
    const extras = Array.from(new Set(todas().filter(q => q.materia && !MATERIA_AREA[q.materia]).map(q => q.materia))).sort((a, b) => a.localeCompare(b, "pt-BR"));
    return `<option value="">Todas as matérias e áreas</option>` + gruposArea(selecionada) +
      AREAS.map(a => `<optgroup label="${esc(a.nome)}">${a.materias.map(m => `<option ${selecionada === m ? "selected" : ""}>${esc(m)}</option>`).join("")}</optgroup>`).join("") +
      (extras.length ? `<optgroup label="${esc(AREA_PERSONALIZADA.nome)}">${extras.map(m => `<option ${selecionada === m ? "selected" : ""}>${esc(m)}</option>`).join("")}</optgroup>` : "");
  }

  function viewBanco() {
    const qs = todas();
    const reais = qs.filter(q => !q.exemplo).length;
    const ia = qs.filter(q => q.ia).length;

    app.innerHTML = `
    <section class="pagina">
      <div class="intro">
        <h1>Banco de questões</h1>
        <p>${fmtN(qs.length)} no total: ${reais - ia} de provas ou suas, ${ia} geradas por IA e ${qs.length - reais} de exemplo.</p>
      </div>

      <details class="ajuda">
        <summary>Como colocar questões aqui</summary>
        <ol>
          <li><b>Geradas por IA:</b> abra <b>Gerador IA</b>, escolha a etapa, envie o edital (ou use o conteúdo de referência) e gere.</li>
          <li><b>De provas em PDF:</b> use <b>Importar PDF</b> para separar as questões de uma prova e associar o gabarito.</li>
          <li><b>Poucas questões:</b> use <b>Adicionar questão</b> e preencha o formulário.</li>
          <li><b>Muitas questões:</b> monte um arquivo JSON e use <b>Importar JSON</b> (veja o formato em <b>Baixar modelo</b>), ou edite <code>js/questoes.js</code> no VS Code.</li>
          <li><b>Figuras e gráficos:</b> salve a imagem na pasta <code>img/</code> e informe o caminho no campo “imagem”.</li>
          <li>Tudo fica salvo <b>neste navegador</b>. Use <b>Backup completo</b> de vez em quando: ele guarda questões, histórico, caderno de erros e editais.</li>
        </ol>
      </details>

      <div class="barra-ferr">
        <input type="text" id="busca" placeholder="Buscar por enunciado, assunto ou fonte" aria-label="Buscar questões" value="${esc(S.banco.busca)}">
        <select id="filtro-etapa" aria-label="Filtrar por etapa">
          <option value="">Todas as etapas</option>
          ${ETAPAS.map(e => `<option value="${esc(e.id)}" ${S.banco.etapa === e.id ? "selected" : ""}>${esc(e.nome)}</option>`).join("")}
        </select>
        <select id="filtro-mat" aria-label="Filtrar por matéria">${opcoesMateria(S.banco.materia)}</select>
        <select id="filtro-origem" aria-label="Filtrar por origem">
          ${[["", "Todas as origens"], ["ia", "Geradas por IA"], ["prova", "De provas / arquivo"], ["manual", "Adicionadas por mim"], ["exemplo", "Exemplos"]]
            .map(([v, t]) => `<option value="${v}" ${S.banco.origem === v ? "selected" : ""}>${t}</option>`).join("")}
        </select>
      </div>
      <div class="barra-ferr">
        <button type="button" class="btn primario" data-act="add-questao">Adicionar questão</button>
        <button type="button" class="btn" data-act="ir-ia">Gerar com IA</button>
        <a class="btn" href="importador.html">Importar PDF</a>
        <button type="button" class="btn" data-act="importar">Importar JSON</button>
        <span class="espaco"></span>
        <button type="button" class="btn suave" data-act="exportar" ${custom().length ? "" : "disabled"}>Exportar questões</button>
        <button type="button" class="btn suave" data-act="modelo">Baixar modelo</button>
        <button type="button" class="btn suave" data-act="backup">Backup completo</button>
        <button type="button" class="btn suave" data-act="restaurar">Restaurar backup</button>
        ${custom().length ? `<button type="button" class="btn suave perigo" data-act="apagar-minhas">Apagar minhas questões</button>` : ""}
      </div>

      <div id="lista-banco"></div>
    </section>`;
    renderListaBanco();
  }

  function renderListaBanco() {
    const { busca, materia, etapa, origem, limite } = S.banco;
    const termo = busca.trim().toLowerCase();
    const achadas = todas().filter(q =>
      (!materia || (materia.startsWith("area:") ? q.area === materia.slice(5) : chaveMat(q) === materia)) &&
      (!etapa || (q.exemplo ? false : q.etapa === etapa)) &&
      (!origem || tipoOrigem(q) === origem) &&
      (!termo || (q.enunciado + " " + q.assunto + " " + q.fonte + " " + rotuloMateria(q)).toLowerCase().includes(termo))
    );
    const mostrar = achadas.slice(0, limite);

    $("#lista-banco").innerHTML = achadas.length ? `
      ${mostrar.map(q => `
        <details class="item">
          <summary>
            <span class="tag">${esc(rotuloMateria(q))}</span>
            ${q.exemplo ? "" : `<span class="tag suave">${esc(q.etapa)}</span>`}
            ${q.ano ? `<span class="tag suave">${q.ano}</span>` : ""}
            ${q.ia ? `<span class="tag ia">IA</span>` : (q.exemplo ? `<span class="tag aviso">exemplo</span>` : `<span class="tag suave">${ROTULO_ORIGEM[tipoOrigem(q)]}</span>`)}
            ${q.alerta ? `<span class="tag aviso">conferir</span>` : ""}
            <span class="resumo-q">${esc(cortar(q.enunciado.replace(/\s+/g, " "), 130))}</span>
          </summary>
          <div class="item-corpo">
            ${htmlQuestaoRevisao(q, null)}
            ${q.origem === "navegador"
              ? `<div class="acoes-item">
                   <button type="button" class="btn suave mini" data-edit="${esc(q.id)}">Editar</button>
                   <button type="button" class="btn suave perigo mini" data-del="${esc(q.id)}">Excluir esta questão</button>
                 </div>`
              : `<p class="nota">Esta questão vem do arquivo <code>js/questoes.js</code>. Para alterá-la, edite o arquivo.</p>`}
          </div>
        </details>`).join("")}
      ${achadas.length > mostrar.length ? `<div class="mais"><button type="button" class="btn" data-act="mais">Mostrar mais (${achadas.length - mostrar.length} restantes)</button></div>` : ""}
    ` : `<div class="vazio">Nenhuma questão encontrada.</div>`;
  }

  /* ---------- formulário de questão (nova ou edição) ---------- */
  function abrirFormQuestao(existente) {
    const q = existente || {};
    const etapaAtual = q.etapa || (S.cfg.etapa) || ETAPA_PADRAO;
    const alts = Array.isArray(q.alternativas) ? q.alternativas : [];
    const d = document.createElement("dialog");
    d.className = "dlg grande";
    d.innerHTML = `
    <form id="f-questao">
      <h2>${existente ? "Editar questão" : "Adicionar questão"}</h2>
      <div class="par">
        <label>Etapa
          <select name="etapa" required>
            ${ETAPAS.map(e => `<option value="${esc(e.id)}" ${e.id === etapaAtual ? "selected" : ""}>${esc(e.nome)}</option>`).join("")}
          </select>
        </label>
        <label>Matéria
          <input name="materia" type="text" list="dl-materias" placeholder="Escolha ou digite (ou deixe vazio e escolha a área)" value="${esc(q.materia || "")}">
          <datalist id="dl-materias">${MATERIAS_PADRAO.map(m => `<option value="${esc(m)}">`).join("")}</datalist>
        </label>
        <label>Ano da prova (opcional)
          <input name="ano" type="number" min="2000" max="2100" placeholder="2023" value="${q.ano || ""}">
        </label>
      </div>
      <p class="dica">Em SSA e ENEM a matéria precisa ser uma da lista. Na etapa Personalizado você pode digitar qualquer nome.</p>
      <label>Área de conhecimento (use quando não souber a matéria)
        <select name="area">
          <option value="">Definida pela matéria</option>
          ${AREAS.map(a => `<option value="${a.id}" ${q.area === a.id ? "selected" : ""}>${esc(a.nome)}</option>`).join("")}
        </select>
      </label>
      <label>Fonte (opcional)
        <input name="fonte" type="text" placeholder="UPE – SSA 2023, questão 12" value="${esc(q.fonte || "")}">
      </label>
      <div class="par">
        <label>Assunto (opcional)
          <input name="assunto" type="text" placeholder="Ex.: Concordância verbal" value="${esc(q.assunto || "")}">
        </label>
        <label>Dificuldade (opcional)
          <select name="dificuldade">
            <option value="">Não informada</option>
            ${Object.keys(ROTULO_DIF).map(k => `<option value="${k}" ${q.dificuldade === k ? "selected" : ""}>${ROTULO_DIF[k]}</option>`).join("")}
          </select>
        </label>
      </div>
      <label>Texto-base (opcional)
        <textarea name="texto" rows="4">${esc(q.texto || "")}</textarea>
      </label>
      <label>Imagem (opcional, caminho na pasta img/)
        <input name="imagem" type="text" placeholder="img/ssa-2023-q12.png" value="${esc(q.imagem || "")}">
      </label>
      <label>Enunciado
        <textarea name="enunciado" rows="3" required>${esc(q.enunciado || "")}</textarea>
      </label>
      ${LETRAS.map((L, i) => `<label class="alt-campo"><span class="bolha">${L}</span><input name="alt${L}" type="text" ${i < 4 ? "required" : ""} aria-label="Alternativa ${L}" placeholder="Alternativa ${L}${i === 4 ? " (opcional só na etapa Personalizado)" : ""}" value="${esc(alts[i] || "")}"></label>`).join("")}
      <fieldset class="gab">
        <legend>Gabarito</legend>
        ${LETRAS.map(L => `<label><input type="radio" name="gabarito" value="${L}" ${String(q.gabarito).toUpperCase() === L ? "checked" : ""} required> ${L}</label>`).join("")}
      </fieldset>
      <label>Comentário ou resolução (opcional)
        <textarea name="comentario" rows="2">${esc(q.comentario || "")}</textarea>
      </label>
      <div class="dlg-acoes">
        <button type="button" class="btn suave" data-fechar>Cancelar</button>
        <button type="submit" class="btn primario">${existente ? "Salvar alterações" : "Salvar questão"}</button>
      </div>
    </form>`;
    document.body.appendChild(d);
    d.addEventListener("close", () => d.remove());
    $("[data-fechar]", d).addEventListener("click", () => d.close());
    $("#f-questao", d).addEventListener("submit", ev => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const alternativas = LETRAS.map(L => String(f.get("alt" + L) || "").trim()).filter((x, i) => i < 4 || x);
      const nova = {
        ...(existente || {}),
        id: existente ? existente.id : novoId(),
        etapa: f.get("etapa"),
        materia: String(f.get("materia") || "").trim(),
        area: f.get("area") || "",
        ano: f.get("ano") || null,
        fonte: f.get("fonte"),
        assunto: f.get("assunto"),
        dificuldade: f.get("dificuldade"),
        texto: f.get("texto"),
        imagem: f.get("imagem"),
        enunciado: f.get("enunciado"),
        alternativas,
        gabarito: f.get("gabarito"),
        comentario: f.get("comentario")
      };
      delete nova.origem;
      const erro = validarQuestao(nova);
      if (erro) { toast("Não deu para salvar: " + erro + "."); return; }
      const lista = custom().filter(x => String(x.id) !== String(nova.id)).concat(nova);
      if (!salvarCustom(lista)) return;
      d.close();
      toast(existente ? "Questão atualizada." : "Questão salva.");
      viewBanco();
    });
    d.showModal();
  }

  /* ---------- importar JSON ---------- */
  function abrirImportar() {
    const d = document.createElement("dialog");
    d.className = "dlg grande";
    d.innerHTML = `
    <form id="f-import">
      <h2>Importar questões (JSON)</h2>
      <p class="nota">Cole uma lista de questões ou escolha um arquivo .json. Use “Baixar modelo” para ver o formato. Em vez de <code>materia</code> você pode informar <code>area</code>: <code>linguagens</code>, <code>humanas</code>, <code>matematica</code> ou <code>natureza</code>. Questões com o mesmo <code>id</code> substituem as que já estão salvas.</p>
      <label>Arquivo
        <input type="file" id="arq-json" accept=".json,application/json">
      </label>
      <label>Ou cole o JSON aqui
        <textarea id="txt-json" rows="8" placeholder='[ { "materia": "Matemática", "enunciado": "…", "alternativas": ["…","…","…","…","…"], "gabarito": "C" } ]'></textarea>
      </label>
      <label>Etapa para questões que não informam a etapa
        <select id="etapa-padrao-json">${ETAPAS.map(e => `<option value="${esc(e.id)}" ${e.id === S.cfg.etapa ? "selected" : ""}>${esc(e.nome)}</option>`).join("")}</select>
      </label>
      <div id="msg-import"></div>
      <div class="dlg-acoes">
        <button type="button" class="btn suave" data-fechar>Fechar</button>
        <button type="submit" class="btn primario">Importar</button>
      </div>
    </form>`;
    document.body.appendChild(d);
    d.addEventListener("close", () => d.remove());
    $("[data-fechar]", d).addEventListener("click", () => d.close());
    $("#arq-json", d).addEventListener("change", async ev => {
      const arq = ev.target.files[0];
      if (arq) $("#txt-json", d).value = await arq.text();
    });
    $("#f-import", d).addEventListener("submit", ev => {
      ev.preventDefault();
      const msg = $("#msg-import", d);
      const mostrar = (texto, erro) => { msg.innerHTML = `<div class="msg-import ${erro ? "erro" : ""}">${esc(texto)}</div>`; };
      let dados;
      try { dados = JSON.parse($("#txt-json", d).value); }
      catch (e) { mostrar("Esse texto não é um JSON válido. Confira vírgulas, aspas e colchetes.", true); return; }
      const lista = Array.isArray(dados) ? dados : (dados && Array.isArray(dados.questoes) ? dados.questoes : null);
      if (!lista) { mostrar("O JSON precisa ser uma lista de questões (ou um objeto com o campo “questoes”).", true); return; }
      const etapaPadrao = $("#etapa-padrao-json", d).value;

      const novas = [], problemas = [];
      lista.forEach((q, i) => {
        const cand = q && typeof q === "object" ? { ...q, etapa: ETAPA_IDS.includes(q.etapa) ? q.etapa : etapaPadrao } : q;
        const erro = validarQuestao(cand);
        if (erro) { problemas.push(`Item ${i + 1}: ${erro}`); return; }
        novas.push({ ...cand, id: cand.id != null && String(cand.id).trim() ? String(cand.id) : novoId(), gabarito: String(cand.gabarito).toUpperCase() });
      });
      if (novas.length && !SP.adicionarQuestoes(novas)) return;
      let texto = `${fmtN(novas.length)} importada${novas.length === 1 ? "" : "s"}.`;
      if (problemas.length) texto += `\n${problemas.length} ignorada${problemas.length === 1 ? "" : "s"}:\n` + problemas.slice(0, 6).join("\n") + (problemas.length > 6 ? "\n…" : "");
      mostrar(texto, !novas.length);
      if (novas.length) { S.banco.limite = 100; viewBanco(); }
    });
    d.showModal();
  }

  const MODELO = [
    {
      id: "ssa2-2023-mat-01",
      etapa: "SSA 2",
      materia: "Matemática",
      ano: 2023,
      fonte: "UPE – SSA 2 2023, questão 1",
      assunto: "Funções",
      dificuldade: "media",
      texto: "",
      imagem: "",
      enunciado: "Escreva aqui o enunciado.",
      alternativas: ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D", "Alternativa E"],
      gabarito: "C",
      comentario: "Resolução (opcional)."
    }
  ];

  /* ---------- backup completo ---------- */
  function fazerBackup() {
    const dados = {
      app: "Simulado+", versao: 2, exportadoEm: new Date().toISOString(),
      questoes: custom(), historico: lerLS(LS.hist, []), erros: SP.lerErros(), editais: lerLS(LS.editais, [])
    };
    const dia = new Date().toISOString().slice(0, 10);
    baixar(`simulado-plus-backup-${dia}.json`, JSON.stringify(dados, null, 2));
    toast("Backup baixado. Guarde o arquivo em um lugar seguro.");
  }

  function restaurarBackup() {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = ".json,application/json";
    inp.addEventListener("change", async () => {
      const arq = inp.files[0];
      if (!arq) return;
      let dados;
      try { dados = JSON.parse(await arq.text()); } catch (e) { toast("Esse arquivo não é um JSON válido."); return; }
      if (!dados || dados.app !== "Simulado+" || !Array.isArray(dados.questoes)) {
        toast("Esse arquivo não parece um backup do Simulado+. Para listas de questões, use Importar JSON.");
        return;
      }
      if (!(await confirmar(`Restaurar o backup? Ele será mesclado com o que já existe aqui (${dados.questoes.length} questões no arquivo).`, "Restaurar", "Cancelar"))) return;

      const boas = dados.questoes.filter(q => !validarQuestao(q));
      if (boas.length && !SP.adicionarQuestoes(boas.map(q => ({ ...q, id: String(q.id || novoId()) })))) return;

      const hist = lerLS(LS.hist, []);
      const vistos = new Set(hist.map(h => h.data));
      (Array.isArray(dados.historico) ? dados.historico : []).forEach(h => { if (h && h.data && !vistos.has(h.data)) hist.push(h); });
      hist.sort((a, b) => String(b.data).localeCompare(String(a.data)));
      gravarLS(LS.hist, hist.slice(0, 100));

      const erros = SP.lerErros();
      Object.entries(dados.erros && typeof dados.erros === "object" ? dados.erros : {}).forEach(([id, v]) => {
        if (!erros[id] || (v && v.n > erros[id].n)) erros[id] = v;
      });
      gravarLS(LS.erros, erros);

      const eds = lerLS(LS.editais, []);
      const ids = new Set(eds.map(e => e.id));
      (Array.isArray(dados.editais) ? dados.editais : []).forEach(e => { if (e && e.id && !ids.has(e.id)) eds.push(e); });
      gravarLS(LS.editais, eds);

      toast(`Backup restaurado: ${fmtN(boas.length)} e o restante dos dados.`);
      viewBanco();
    });
    inp.click();
  }

  /* ---------- eventos ---------- */
  SP.views.banco = viewBanco;
  SP.abrirFormQuestao = abrirFormQuestao;

  SP.ouvintes.click.push((e, b) => {
    const d = b.dataset;
    if (d.edit) {
      const q = custom().find(x => String(x.id) === d.edit);
      if (q) abrirFormQuestao(q);
      return true;
    }
    if (d.del) {
      confirmar("Excluir esta questão do seu banco?", "Excluir", "Cancelar").then(ok => {
        if (!ok) return;
        salvarCustom(custom().filter(q => String(q.id) !== d.del));
        viewBanco();
      });
      return true;
    }
    return false;
  });

  Object.assign(SP.acoes, {
    "add-questao": () => abrirFormQuestao(),
    "importar": abrirImportar,
    "exportar": () => baixar("minhas-questoes-simulado-plus.json", JSON.stringify(custom(), null, 2)),
    "modelo": () => baixar("modelo-questoes-simulado-plus.json", JSON.stringify(MODELO, null, 2)),
    "backup": fazerBackup,
    "restaurar": restaurarBackup,
    "mais": () => { S.banco.limite += 100; renderListaBanco(); },
    "apagar-minhas": async () => {
      if (await confirmar(`Apagar as ${custom().length} questões salvas neste navegador? Isso não afeta o arquivo js/questoes.js.`, "Apagar", "Cancelar")) {
        salvarCustom([]); viewBanco(); toast("Questões apagadas.");
      }
    }
  });

  SP.ouvintes.change.push(e => {
    const t = e.target;
    if (S.view !== "banco") return false;
    const mapa = { "filtro-mat": "materia", "filtro-etapa": "etapa", "filtro-origem": "origem" };
    if (!mapa[t.id]) return false;
    S.banco[mapa[t.id]] = t.value; S.banco.limite = 100; renderListaBanco();
    return true;
  });
  SP.ouvintes.input.push(e => {
    if (S.view === "banco" && e.target.id === "busca") { S.banco.busca = e.target.value; S.banco.limite = 100; renderListaBanco(); return true; }
    return false;
  });
})();

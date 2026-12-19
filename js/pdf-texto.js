/* ==========================================================
   Leitura de texto de arquivos no navegador.
   PDF (via pdf.js, carregado sob demanda), TXT e MD.
   PDFs escaneados (só imagem) não têm texto: precisam de OCR.
   ========================================================== */
(() => {
  "use strict";
  const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  const WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  let carregando = null;

  function carregarPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (carregando) return carregando;
    carregando = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = PDFJS;
      s.onload = () => {
        if (!window.pdfjsLib) return reject(new Error("O leitor de PDF não iniciou."));
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER;
        resolve(window.pdfjsLib);
      };
      s.onerror = () => { carregando = null; reject(new Error("Não consegui carregar o leitor de PDF (precisa de internet).")); };
      document.head.appendChild(s);
    });
    return carregando;
  }

  // Agrupa os itens de uma coluna em linhas (mesma altura) e devolve o texto.
  function linhasDe(itens) {
    const mapa = new Map();
    itens.forEach(it => {
      const y = Math.round(it.y / 3) * 3;
      if (!mapa.has(y)) mapa.set(y, []);
      mapa.get(y).push(it);
    });
    return Array.from(mapa.entries()).sort((a, b) => b[0] - a[0])
      .map(([, arr]) => arr.sort((a, b) => a.x - b.x).map(i => i.s).join(" ").replace(/\s+/g, " ").trim())
      .filter(Boolean);
  }

  function textoDaPagina(conteudo, largura) {
    const itens = conteudo.items
      .filter(i => i.str && i.str.trim())
      .map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width || 0 }));
    if (!itens.length) return "";
    const meio = largura / 2;
    const esq = itens.filter(i => i.x < meio - 4);
    const dir = itens.filter(i => i.x >= meio - 4);
    const cruzam = itens.filter(i => i.x < meio - 4 && i.x + i.w > meio + 4).length;
    const duasColunas = esq.length > itens.length * 0.25 && dir.length > itens.length * 0.25 && cruzam < itens.length * 0.04;
    const linhas = duasColunas ? linhasDe(esq).concat(linhasDe(dir)) : linhasDe(itens);
    return linhas.join("\n");
  }

  async function extrairPdf(dados, onProgresso) {
    const lib = await carregarPdfJs();
    const pdf = await lib.getDocument({ data: new Uint8Array(dados) }).promise;
    const paginas = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      if (onProgresso) onProgresso(p, pdf.numPages);
      const pag = await pdf.getPage(p);
      const vp = pag.getViewport({ scale: 1 });
      paginas.push(textoDaPagina(await pag.getTextContent(), vp.width));
    }
    return { texto: paginas.join("\n\n"), paginas: pdf.numPages };
  }

  // arquivo: File do <input type="file">
  async function extrair(arquivo, onProgresso) {
    const nome = (arquivo.name || "").toLowerCase();
    if (/\.(txt|md|csv)$/.test(nome) || (arquivo.type || "").startsWith("text/")) {
      return { texto: await arquivo.text(), paginas: 0 };
    }
    if (nome.endsWith(".pdf") || arquivo.type === "application/pdf") {
      return extrairPdf(await arquivo.arrayBuffer(), onProgresso);
    }
    throw new Error("Formato não suportado. Envie um PDF, TXT ou MD.");
  }

  // Link direto: tenta o servidor PHP (sem CORS); se não houver, tenta direto do navegador.
  async function extrairDeUrl(url, extra = {}) {
    try {
      const r = await fetch("api/import-pdf.php", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, ...extra })
      });
      const tipo = r.headers.get("content-type") || "";
      if (tipo.includes("json")) {
        const j = await r.json();
        if (j.ok) return { texto: j.text || "", paginas: j.pages || 0 };
        throw new Error(j.error || "Falha ao importar o PDF pelo servidor.");
      }
    } catch (e) {
      if (!(e instanceof TypeError)) throw e;
    }
    let r;
    try { r = await fetch(url); }
    catch (e) { throw new Error("O site do link bloqueia a leitura direta (CORS) e não há servidor PHP ativo. Baixe o PDF e envie o arquivo."); }
    if (!r.ok) throw new Error("O servidor do link respondeu " + r.status + ".");
    return extrairPdf(await r.arrayBuffer());
  }

  window.PDFTexto = { extrair, extrairDeUrl, textoDaPagina };
})();

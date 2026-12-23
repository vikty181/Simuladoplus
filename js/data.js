/* ==========================================================
   Etapas, áreas e matérias do Simulado+

   ETAPAS  → tipos de prova que o site entende.
   AREAS   → organização das matérias (vale para SSA e ENEM).

   O nome da matéria usado nas questões (campo "materia")
   precisa ser exatamente igual ao escrito abaixo. Só a etapa
   "Personalizado" aceita matérias com nomes livres.
   ========================================================== */

const ETAPAS = [
  { id: "SSA 1", nome: "SSA 1", detalhe: "1ª série · UPE" },
  { id: "SSA 2", nome: "SSA 2", detalhe: "2ª série · UPE" },
  { id: "SSA 3", nome: "SSA 3", detalhe: "3ª série · UPE" },
  { id: "ENEM", nome: "ENEM", detalhe: "Exame Nacional do Ensino Médio" },
  { id: "Personalizado", nome: "Personalizado", detalhe: "Matérias e conteúdos definidos por você" }
];
const ETAPA_IDS = ETAPAS.map(e => e.id);
const ETAPA_PADRAO = "SSA 2";

const AREAS = [
  {
    id: "linguagens",
    nome: "Linguagens e suas Tecnologias",
    materias: ["Língua Portuguesa", "Inglês", "Espanhol"]
  },
  {
    id: "humanas",
    nome: "Ciências Humanas e Sociais Aplicadas",
    materias: ["História", "Geografia", "Filosofia", "Sociologia"]
  },
  {
    id: "matematica",
    nome: "Matemática e suas Tecnologias",
    materias: ["Matemática"]
  },
  {
    id: "natureza",
    nome: "Ciências da Natureza e suas Tecnologias",
    materias: ["Física", "Química", "Biologia"]
  }
];

// Área usada para matérias de nome livre (etapa Personalizado)
const AREA_PERSONALIZADA = { id: "personalizado", nome: "Matérias personalizadas", materias: [] };

// Atalho: matéria → área
const MATERIA_AREA = {};
AREAS.forEach(area => area.materias.forEach(m => { MATERIA_AREA[m] = area; }));
const MATERIAS_PADRAO = AREAS.flatMap(a => a.materias);
const areaDaMateria = (m) => MATERIA_AREA[m] || AREA_PERSONALIZADA;

// ---- Área de conhecimento: usada quando a questão não tem matéria definida ----
const AREA_POR_ID = {};
AREAS.forEach(a => { AREA_POR_ID[a.id] = a; });
const AREA_CURTO = { linguagens: "Linguagens", humanas: "Ciências Humanas", matematica: "Matemática", natureza: "Ciências da Natureza" };
// "Só da área" faz sentido nas áreas com mais de uma matéria (Matemática tem uma só)
const AREAS_SO_AREA = AREAS.filter(a => a.materias.length > 1);
const AREA_TOKEN = (id) => "@area:" + id;

// Reconhece nomes de área: "Linguagens", "Ciências Humanas", "Natureza", "Ciências da Natureza e suas Tecnologias"…
function areaPorNome(txt) {
  const n = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const t = n(txt);
  if (!t) return null;
  if (AREA_POR_ID[t]) return AREA_POR_ID[t];
  const exata = AREAS.find(a => n(a.nome) === t);
  if (exata) return exata;
  if (/^(linguagens|linguagens e codigos|codigos e linguagens)( e suas tecnologias)?$/.test(t)) return AREA_POR_ID.linguagens;
  if (/^(ciencias )?humanas/.test(t)) return AREA_POR_ID.humanas;
  if (/^matematica e suas tecnologias$/.test(t)) return AREA_POR_ID.matematica;
  if (/^(ciencias )?(da )?natureza/.test(t) || t === "ciencias naturais") return AREA_POR_ID.natureza;
  return null;
}


/* ==========================================================
   FORMATOS DE PROVA (usados em "Montar simulado → Formato da prova")
   Cada dia lista as áreas, na ordem da prova, com o nº de questões,
   e o tempo em minutos. Para mudar um formato, edite os números aqui.
   Fontes: UPE/imprensa (SSA 1 e 2: 45 questões/dia, 4 h) e Inep (ENEM).
   ========================================================== */
const FORMATOS_PROVA = {
  "SSA 1": {
    obs: "SSA 1 (UPE): 2 dias com 45 questões e 4 horas cada. 1º dia: Linguagens (23) e Ciências Humanas (22). 2º dia: Matemática (22) e Ciências da Natureza (23).",
    dias: [
      { id: "1", nome: "1º dia", minutos: 240, areas: [{ id: "linguagens", n: 23 }, { id: "humanas", n: 22 }] },
      { id: "2", nome: "2º dia", minutos: 240, areas: [{ id: "matematica", n: 22 }, { id: "natureza", n: 23 }] }
    ]
  },
  "SSA 2": {
    obs: "SSA 2 (UPE): 2 dias com 45 questões e 4 horas cada. 1º dia: Linguagens (23) e Ciências Humanas (22). 2º dia: Matemática (22) e Ciências da Natureza (23).",
    dias: [
      { id: "1", nome: "1º dia", minutos: 240, areas: [{ id: "linguagens", n: 23 }, { id: "humanas", n: 22 }] },
      { id: "2", nome: "2º dia", minutos: 240, areas: [{ id: "matematica", n: 22 }, { id: "natureza", n: 23 }] }
    ]
  },
  "SSA 3": {
    estimado: true,
    obs: "SSA 3 (UPE, edição 2026/2027): 1º dia com 45 questões de Linguagens e Ciências Humanas (mais redação, que não é gerada aqui); 2º dia com 50 questões de Matemática e Ciências da Natureza. A divisão entre as áreas e o tempo são ESTIMATIVAS (a UPE já mudou o formato do SSA 3 entre edições): confira o manual do ano e ajuste em js/data.js.",
    dias: [
      { id: "1", nome: "1º dia", minutos: 240, areas: [{ id: "linguagens", n: 23 }, { id: "humanas", n: 22 }] },
      { id: "2", nome: "2º dia", minutos: 240, areas: [{ id: "matematica", n: 25 }, { id: "natureza", n: 25 }] }
    ]
  },
  "ENEM": {
    obs: "ENEM: 1º dia com 45 questões de Linguagens (40 de Português e 5 de Inglês ou Espanhol) e 45 de Ciências Humanas, mais redação (não gerada aqui), em 5h30. 2º dia com 45 de Ciências da Natureza e 45 de Matemática, em 5h.",
    dias: [
      { id: "1", nome: "1º dia", minutos: 330, areas: [{ id: "linguagens", n: 45 }, { id: "humanas", n: 45 }] },
      { id: "2", nome: "2º dia", minutos: 300, areas: [{ id: "natureza", n: 45 }, { id: "matematica", n: 45 }] }
    ]
  }
};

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

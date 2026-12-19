/* ==========================================================
   BANCO DE QUESTÕES

   As 11 questões abaixo são EXEMPLOS criados para testar o site
   (marcadas com exemplo: true). Elas NÃO são questões da UPE.

   Para usar questões reais (SSA 1, 2, 3, ENEM ou personalizado), baixe as provas e os
   gabaritos oficiais e adicione-as aqui (ou pelo próprio site,
   em "Banco de questões" → "Adicionar questão" / "Importar JSON").
   Depois pode apagar os exemplos.

   FORMATO DE CADA QUESTÃO
   {
     id: "ssa2-2023-mat-01",        // único; se repetir, a última vence
     materia: "Matemática",         // igual a um nome em js/data.js
     ano: 2023,                     // ano da prova (opcional)
     fonte: "UPE – SSA 2 2023, questão 1",   // de onde veio (opcional)
     assunto: "Funções",            // opcional
     texto: "",                     // texto-base, se houver (opcional)
     imagem: "img/ssa2-2023-01.png",// figura/gráfico, se houver (opcional)
     enunciado: "…",
     alternativas: ["…", "…", "…", "…", "…"],   // exatamente 5 (A a E)
     gabarito: "C",                 // A, B, C, D ou E
     comentario: "…"                // resolução (opcional)
   }

   Imagens: coloque os arquivos na pasta img/ e use o caminho
   relativo no campo "imagem".
   ========================================================== */

const BANCO_QUESTOES = [
  {
    id: "exemplo-lp-01",
    exemplo: true,
    materia: "Língua Portuguesa",
    fonte: "Exemplo do site (não é questão da UPE)",
    assunto: "Concordância verbal",
    enunciado: "Assinale a alternativa em que o verbo está corretamente flexionado de acordo com a norma-padrão.",
    alternativas: [
      "Haviam muitos alunos na sala.",
      "Fazem dois anos que estudo inglês.",
      "Existe muitos livros na biblioteca.",
      "Houve muitos problemas durante a prova.",
      "Devem haver soluções para esse impasse."
    ],
    gabarito: "D",
    comentario: "Haver no sentido de existir ou ocorrer é impessoal e fica na 3ª pessoa do singular (havia, houve, deve haver). Fazer indicando tempo decorrido também é impessoal, e “existir” concorda com o sujeito (existem muitos livros)."
  },
  {
    id: "exemplo-ing-01",
    exemplo: true,
    materia: "Inglês",
    fonte: "Exemplo do site (não é questão da UPE)",
    assunto: "Simple past",
    enunciado: "Choose the option that correctly completes the sentence: “Yesterday, my sister ___ to the library after school.”",
    alternativas: ["went", "go", "goes", "going", "gone"],
    gabarito: "A",
    comentario: "“Yesterday” indica passado simples, e o passado de “go” é “went”."
  },
  {
    id: "exemplo-esp-01",
    exemplo: true,
    materia: "Espanhol",
    fonte: "Exemplo do site (não é questão da UPE)",
    assunto: "Pretérito indefinido",
    enunciado: "Elige la opción que completa correctamente la frase: “Ayer yo ___ al mercado con mi abuela.”",
    alternativas: ["voy", "iré", "fui", "vaya", "ir"],
    gabarito: "C",
    comentario: "“Ayer” pede pretérito indefinido; a forma de “ir” na 1ª pessoa do singular é “fui”."
  },
  {
    id: "exemplo-his-01",
    exemplo: true,
    materia: "História",
    fonte: "Exemplo do site (não é questão da UPE)",
    assunto: "Revolução Industrial",
    enunciado: "A Primeira Revolução Industrial teve início, no século XVIII, em qual país?",
    alternativas: ["França", "Alemanha", "Itália", "Estados Unidos", "Inglaterra"],
    gabarito: "E",
    comentario: "A Inglaterra reunia carvão e ferro em abundância, capital acumulado, mercado consumidor e mão de obra liberada pelos cercamentos no campo."
  },
  {
    id: "exemplo-geo-01",
    exemplo: true,
    materia: "Geografia",
    fonte: "Exemplo do site (não é questão da UPE)",
    assunto: "Biomas brasileiros",
    enunciado: "Qual é o maior bioma brasileiro em extensão territorial?",
    alternativas: ["Cerrado", "Amazônia", "Caatinga", "Mata Atlântica", "Pampa"],
    gabarito: "B",
    comentario: "A Amazônia ocupa cerca de metade do território brasileiro."
  },
  {
    id: "exemplo-fil-01",
    exemplo: true,
    materia: "Filosofia",
    fonte: "Exemplo do site (não é questão da UPE)",
    assunto: "Racionalismo moderno",
    enunciado: "A frase “Penso, logo existo” é associada a qual filósofo?",
    alternativas: ["Platão", "Aristóteles", "Kant", "Descartes", "Nietzsche"],
    gabarito: "D",
    comentario: "É o cogito de René Descartes, ponto de partida da sua busca por uma certeza indubitável."
  },
  {
    id: "exemplo-soc-01",
    exemplo: true,
    materia: "Sociologia",
    fonte: "Exemplo do site (não é questão da UPE)",
    assunto: "Clássicos da Sociologia",
    enunciado: "Émile Durkheim definiu como objeto de estudo da Sociologia:",
    alternativas: ["a mais-valia", "o fato social", "a ação social", "o poder carismático", "o panóptico"],
    gabarito: "B",
    comentario: "Para Durkheim, fatos sociais são modos de agir, pensar e sentir exteriores ao indivíduo e dotados de poder coercitivo."
  },
  {
    id: "exemplo-mat-01",
    exemplo: true,
    materia: "Matemática",
    fonte: "Exemplo do site (não é questão da UPE)",
    assunto: "Funções",
    enunciado: "Se f(x) = 2x + 3, o valor de f(4) é:",
    alternativas: ["8", "9", "10", "11", "12"],
    gabarito: "D",
    comentario: "f(4) = 2 · 4 + 3 = 11."
  },
  {
    id: "exemplo-fis-01",
    exemplo: true,
    materia: "Física",
    fonte: "Exemplo do site (não é questão da UPE)",
    assunto: "Cinemática",
    enunciado: "Um carro percorre 120 km em 2 h com velocidade constante. Sua velocidade, em km/h, é:",
    alternativas: ["40", "50", "60", "70", "80"],
    gabarito: "C",
    comentario: "v = Δs / Δt = 120 / 2 = 60 km/h."
  },
  {
    id: "exemplo-qui-01",
    exemplo: true,
    materia: "Química",
    fonte: "Exemplo do site (não é questão da UPE)",
    assunto: "Tabela periódica",
    enunciado: "O símbolo químico do sódio é:",
    alternativas: ["S", "So", "Sd", "Na", "N"],
    gabarito: "D",
    comentario: "Na vem do latim natrium."
  },
  {
    id: "exemplo-bio-01",
    exemplo: true,
    materia: "Biologia",
    fonte: "Exemplo do site (não é questão da UPE)",
    assunto: "Citologia",
    enunciado: "Qual organela celular é a principal responsável pela respiração celular aeróbia?",
    alternativas: ["Ribossomo", "Lisossomo", "Mitocôndria", "Complexo golgiense", "Retículo endoplasmático liso"],
    gabarito: "C",
    comentario: "É na mitocôndria que ocorrem o ciclo de Krebs e a cadeia respiratória, com grande produção de ATP."
  }
];

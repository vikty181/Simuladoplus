/* ==========================================================
   Conteúdos de REFERÊNCIA por etapa e matéria.

   São listas gerais, organizadas pela série do Ensino Médio.
   NÃO são o edital oficial: servem para quem quer gerar
   questões sem enviar um edital. Para seguir o edital da
   UPE ou de outra prova, use "Enviar edital" no gerador.
   ========================================================== */
const PROGRAMAS_REF = {
  "SSA 1": {
    "Língua Portuguesa": ["Interpretação e compreensão de textos", "Gêneros e tipos textuais", "Funções da linguagem", "Variação linguística", "Ortografia, acentuação e fonologia", "Morfologia: classes de palavras e formação de palavras", "Trovadorismo, Humanismo e Classicismo", "Quinhentismo, Barroco e Arcadismo"],
    "Inglês": ["Compreensão de textos em inglês", "Cognatos e falsos cognatos", "Simple present e verb to be", "Pronomes, artigos e substantivos", "Vocabulário e palavras de ligação"],
    "Espanhol": ["Comprensión de textos en español", "Heterosemánticos (falsos amigos) e heterogenéricos", "Presente de indicativo", "Artículos, pronombres y demostrativos", "Vocabulario básico y conectores"],
    "História": ["Pré-história e primeiras civilizações", "Grécia e Roma Antigas", "Idade Média e feudalismo", "Renascimento, Reformas e Absolutismo", "Expansão marítima e conquista da América", "Brasil Colônia: economia e sociedade"],
    "Geografia": ["Cartografia e orientação", "Estrutura geológica, relevo e solos", "Clima e vegetação", "Hidrografia e recursos hídricos", "Questões ambientais", "População: demografia e migrações"],
    "Filosofia": ["Do mito à razão", "Filósofos pré-socráticos", "Sócrates, Platão e Aristóteles", "Teoria do conhecimento", "Lógica e argumentação"],
    "Sociologia": ["Surgimento da Sociologia", "Durkheim, Marx e Weber", "Cultura, identidade e diversidade", "Socialização e instituições sociais"],
    "Matemática": ["Conjuntos e conjuntos numéricos", "Razão, proporção e porcentagem", "Função afim", "Função quadrática", "Função exponencial", "Função logarítmica", "Progressões aritmética e geométrica"],
    "Física": ["Grandezas, unidades e notação científica", "Cinemática: MU e MUV", "Queda livre e lançamentos", "Vetores", "Leis de Newton", "Trabalho, energia e potência"],
    "Química": ["Matéria, substâncias e misturas", "Estrutura atômica", "Tabela periódica", "Ligações químicas", "Funções inorgânicas", "Reações químicas e balanceamento"],
    "Biologia": ["Origem da vida", "Composição química da célula", "Citologia: membrana, organelas e núcleo", "Metabolismo energético: fotossíntese e respiração", "Divisão celular", "Reprodução e embriologia"]
  },
  "SSA 2": {
    "Língua Portuguesa": ["Interpretação de textos verbais e não verbais", "Sintaxe: termos da oração", "Período composto: coordenação e subordinação", "Concordância verbal e nominal", "Regência e crase", "Pontuação", "Figuras de linguagem e semântica", "Romantismo", "Realismo, Naturalismo, Parnasianismo e Simbolismo"],
    "Inglês": ["Interpretação de textos", "Past simple e past continuous", "Present continuous e futuro (will / going to)", "Modal verbs", "Comparativos e superlativos", "Estratégias de leitura: skimming e scanning"],
    "Espanhol": ["Comprensión lectora", "Pretéritos (perfecto, indefinido, imperfecto)", "Futuro e imperativo", "Verbos irregulares", "Comparativos y superlativos", "Preposiciones y conectores"],
    "História": ["Iluminismo e Revolução Industrial", "Revolução Francesa e Era Napoleônica", "Independência dos EUA e da América Latina", "Brasil: Primeiro Reinado e Período Regencial", "Brasil: Segundo Reinado", "Escravidão e abolição", "Imperialismo e neocolonialismo"],
    "Geografia": ["Espaço agrário e questão agrária", "Industrialização brasileira", "Urbanização e problemas urbanos", "Energia e recursos minerais", "Transportes e circulação", "Meio ambiente e sustentabilidade"],
    "Filosofia": ["Filosofia medieval", "Racionalismo e empirismo", "Kant e o criticismo", "Ética e moral", "Filosofia política: contratualismo"],
    "Sociologia": ["Estratificação e desigualdade social", "Trabalho e capitalismo", "Estado, poder e política", "Movimentos sociais"],
    "Matemática": ["Trigonometria no triângulo e no ciclo", "Funções trigonométricas", "Matrizes e determinantes", "Sistemas lineares", "Análise combinatória", "Probabilidade", "Geometria plana: áreas e semelhança", "Geometria espacial: prismas e cilindros"],
    "Física": ["Termometria e dilatação", "Calorimetria e mudanças de estado", "Gases e termodinâmica", "Óptica geométrica: espelhos e lentes", "Movimento ondulatório e acústica", "Estática e hidrostática"],
    "Química": ["Cálculos químicos e estequiometria", "Soluções e concentração", "Propriedades coligativas", "Termoquímica", "Cinética química", "Equilíbrio químico e pH"],
    "Biologia": ["Genética mendeliana", "Heredogramas e grupos sanguíneos", "Genética molecular: DNA, RNA e síntese proteica", "Evolução: Darwin e neodarwinismo", "Taxonomia e vírus", "Bactérias, protistas e fungos"]
  },
  "SSA 3": {
    "Língua Portuguesa": ["Interpretação de textos e intertextualidade", "Coesão e coerência", "Texto dissertativo-argumentativo", "Pré-Modernismo", "Modernismo: 1ª, 2ª e 3ª fases", "Literatura contemporânea", "Revisão de gramática: sintaxe, concordância e regência"],
    "Inglês": ["Interpretação de textos de diferentes gêneros", "Present perfect", "Conditionals (tipos 0, 1 e 2)", "Passive voice", "Reported speech", "Relative clauses e phrasal verbs"],
    "Espanhol": ["Comprensión de textos de diversos géneros", "Presente de subjuntivo", "Condicionales", "Voz pasiva y perífrasis verbales", "Discurso indirecto", "Marcadores discursivos"],
    "História": ["República Velha", "Era Vargas", "Primeira e Segunda Guerras Mundiais", "Guerra Fria", "Ditadura militar e redemocratização no Brasil", "Mundo contemporâneo e globalização"],
    "Geografia": ["Geopolítica e Nova Ordem Mundial", "Globalização e blocos econômicos", "Conflitos contemporâneos", "Regionalização do Brasil e Nordeste", "Demografia mundial e migrações", "Questões ambientais globais"],
    "Filosofia": ["Nietzsche e a crítica da moral", "Marx e a filosofia política contemporânea", "Existencialismo", "Escola de Frankfurt e indústria cultural", "Filosofia da ciência", "Ética, cidadania e direitos humanos"],
    "Sociologia": ["Cidadania e direitos humanos", "Globalização e sociedade de consumo", "Indústria cultural e mídia", "Violência, gênero e raça", "Pensamento sociológico brasileiro"],
    "Matemática": ["Geometria analítica: ponto, reta e circunferência", "Polinômios e equações algébricas", "Números complexos", "Estatística: média, mediana e desvio", "Geometria espacial: pirâmides, cones e esferas", "Matemática financeira", "Revisão de funções e probabilidade"],
    "Física": ["Eletrostática", "Eletrodinâmica: corrente, resistores e circuitos", "Eletromagnetismo", "Gravitação universal", "Impulso e quantidade de movimento", "Física moderna"],
    "Química": ["Eletroquímica: pilhas e eletrólise", "Química orgânica: funções e nomenclatura", "Isomeria", "Reações orgânicas", "Radioatividade", "Química ambiental"],
    "Biologia": ["Botânica", "Zoologia", "Fisiologia humana", "Ecologia: cadeias, ciclos e relações", "Biotecnologia e engenharia genética", "Saúde pública e doenças"]
  },
  "ENEM": {
    "Língua Portuguesa": ["Interpretação de textos e gêneros textuais", "Variação linguística", "Funções da linguagem e figuras de linguagem", "Coesão, coerência e intertextualidade", "Movimentos literários brasileiros", "Linguagem e tecnologias da comunicação"],
    "Inglês": ["Leitura e interpretação de textos", "Vocabulário em contexto", "Gêneros textuais (tirinhas, anúncios, notícias)", "Estruturas gramaticais em contexto"],
    "Espanhol": ["Lectura e interpretación de textos", "Vocabulario en contexto", "Géneros textuales (anuncios, tiras, noticias)", "Estructuras gramaticales en contexto"],
    "História": ["Antiguidade e Idade Média", "Brasil Colônia e Império", "República brasileira e Era Vargas", "Ditadura militar e redemocratização", "Guerras Mundiais e Guerra Fria", "Cidadania, movimentos sociais e direitos"],
    "Geografia": ["Cartografia e escalas", "Relevo, clima, vegetação e hidrografia", "Urbanização e industrialização", "Questões agrárias e agronegócio", "Globalização e geopolítica", "Meio ambiente e sustentabilidade"],
    "Filosofia": ["Ética e política", "Teoria do conhecimento", "Filósofos clássicos e modernos", "Filosofia contemporânea"],
    "Sociologia": ["Clássicos da Sociologia", "Cultura, identidade e diversidade", "Desigualdade e trabalho", "Cidadania, Estado e movimentos sociais"],
    "Matemática": ["Razão, proporção, regra de três e escalas", "Porcentagem e juros", "Estatística: leitura de gráficos e tabelas", "Probabilidade e análise combinatória", "Funções (afim, quadrática, exponencial)", "Geometria plana e espacial", "Sequências e progressões"],
    "Física": ["Mecânica: cinemática, dinâmica e energia", "Termologia e termodinâmica", "Ondulatória, óptica e acústica", "Eletricidade e circuitos", "Eletromagnetismo", "Física no cotidiano e tecnologias"],
    "Química": ["Estequiometria e soluções", "Funções inorgânicas e orgânicas", "Termoquímica e cinética", "Equilíbrio químico", "Eletroquímica", "Química ambiental e sociedade"],
    "Biologia": ["Citologia e metabolismo", "Genética e biotecnologia", "Evolução e taxonomia", "Ecologia e meio ambiente", "Fisiologia humana e saúde", "Botânica e zoologia"]
  },
  "Personalizado": {}
};

// Retorna uma cópia editável: [{ materia, conteudos:[…] }]
function programaDeReferencia(etapa) {
  const prog = PROGRAMAS_REF[etapa] || {};
  return Object.keys(prog).map(m => ({ materia: m, conteudos: prog[m].slice() }));
}

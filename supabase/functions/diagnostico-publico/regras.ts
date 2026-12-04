// Regras do Autodiagnóstico de Governança — CONFIDENCIAL (metodologia Polímata).
// Roda só no servidor. O navegador recebe apenas o texto das perguntas.
//
// Base: questionário Polímata de autodiagnóstico (práticas IBGC para empresas
// de capital fechado, adaptadas ao porte e ao momento da empresa), acrescido
// de D4.4 (tecnologia e LGPD) e da dimensão D7 (finanças e caixa).

export const VERSAO = "2026.12-v7";

export type Perfil = { propriedade: "A1" | "A2" | "A3"; fase: "B1" | "B2" | "B3"; familia: "C0" | "C1" | "C2" | "C3" };

export const DIMENSOES: { id: string; nome: string; descricao: string }[] = [
  { id: "D0", nome: "Direcionamento Estratégico", descricao: "Propósito, plano estratégico e os indicadores usados para acompanhar o rumo da empresa." },
  { id: "D1", nome: "Sócios e Propriedade", descricao: "Regras da sociedade e separação entre o patrimônio dos sócios e o da empresa." },
  { id: "D2", nome: "Instâncias de Decisão", descricao: "Onde e como as decisões estratégicas são tomadas, registradas e acompanhadas." },
  { id: "D3", nome: "Diretoria e Gestão", descricao: "Papéis, limites de aprovação e metas de quem conduz a empresa." },
  { id: "D8", nome: "Processos e Controles Internos", descricao: "Como as atividades são feitas e conferidas para evitar erros, perdas e desvios." },
  { id: "D4", nome: "Riscos e Integridade", descricao: "Conhecimento dos riscos do negócio, regras de conduta, canal de denúncias, conflitos de interesse e gestão de fornecedores." },
  { id: "D7", nome: "Finanças e Caixa", descricao: "Confiabilidade dos números, visibilidade do caixa, destino dos recursos, margem e orçamento." },
  { id: "D6", nome: "Família Empresária", descricao: "Regras para familiares na empresa, sucessão e acordos da família." }, // avaliada à parte, fora da aderência geral
];

// Pesos por fase do negócio (eixo B). Partem dos pesos do questionário original
// (D0–D5; "Riscos e Integridade" soma os antigos D4 e D5), mantidos na proporção
// e multiplicados por 0,70. Controles Internos (D8) e Finanças (D7) têm 15% cada.
const PESOS_ORIGINAIS: Record<string, Record<string, number>> = {
  B1: { D0: 35, D1: 30, D2: 5,  D3: 15, D4: 15 },
  B2: { D0: 20, D1: 22, D2: 18, D3: 20, D4: 20 },
  B3: { D0: 12, D1: 20, D2: 28, D3: 18, D4: 22 },
};
export function peso(fase: string, dim: string) {
  if (dim === "D7" || dim === "D8") return 15;
  if (dim === "D6") return 15; // só como referência para ordenar prioridades
  return PESOS_ORIGINAIS[fase][dim] * 0.70;
}

// Frentes de serviço da Polímata, mostradas ao cliente em "Como a Polímata pode ajudar"
// (o que fazemos, nunca o passo a passo).
export const FRENTES: Record<string, { nome: string; descricao: string }> = {
  societaria: { nome: "Governança Societária e Familiar", descricao: "Estruturamos as regras entre sócios e família: contrato e acordo de sócios, separação patrimonial, sucessão e protocolo familiar." },
  decisao:    { nome: "Instâncias de Decisão", descricao: "Organizamos os fóruns de decisão: reuniões de sócios e diretoria, regimentos e atas, conselho consultivo e avaliação da gestão." },
  estrategia: { nome: "Estratégia e Gestão", descricao: "Apoiamos a definição de propósito, plano estratégico, metas e papéis, com indicadores para acompanhar o rumo da empresa." },
  controles:  { nome: "Controles Internos", descricao: "Mapeamos processos, desenhamos e testamos controles e acompanhamos os planos de ação, para reduzir erros, perdas e desvios." },
  riscos:     { nome: "Riscos, Compliance e Integridade", descricao: "Mapeamos os riscos do negócio e estruturamos código de conduta, canal de denúncias, regras para conflitos de interesse e critérios para escolher e acompanhar fornecedores." },
  financeira: { nome: "Gestão Financeira", descricao: "Organizamos números e caixa: DRE gerencial, fluxo de caixa, destino dos recursos e orçamento." },
};
const FRENTE_DA_PERGUNTA: Record<string, string> = {
  "D0.1": "estrategia", "D0.2": "estrategia", "D0.3": "financeira",
  "D1.1": "societaria", "D1.2": "societaria", "D1.3": "societaria",
  "D2.1": "decisao", "D2.2": "decisao", "D2.3": "decisao",
  "D3.1": "estrategia", "D3.2": "controles", "D3.3": "estrategia",
  "D8.1": "controles", "D8.2": "controles", "D4.2": "controles", "D4.4": "controles",
  "D4.1": "riscos", "D5.1": "riscos", "D5.2": "riscos", "D5.3": "riscos", "D5.4": "riscos",
  "D4.3": "financeira", "D7.1": "financeira", "D7.5": "financeira", "D7.2": "financeira", "D7.3": "financeira", "D7.4": "financeira",
  "D6.1": "societaria", "D6.2": "societaria", "D6.3": "societaria",
};

export type Pergunta = {
  id: string; dim: string; titulo: string;
  exigivel: (p: Perfil) => boolean;
  porque: string;   // mostrado ao cliente quando a prática é prioritária (consequência, não receita)
  servico: string;  // uso interno
  base: string;     // uso interno
};

const sempre = () => true;
const maisDeUmSocio = (p: Perfil) => p.propriedade !== "A1";
const foraDaFaseInicial = (p: Perfil) => p.fase !== "B1";
const familiar = (p: Perfil) => p.familia !== "C0";
const segundaGeracao = (p: Perfil) => p.familia === "C2" || p.familia === "C3";

export const PERGUNTAS: Pergunta[] = [
  { id: "D0.1", dim: "D0", titulo: "Propósito e valores", exigivel: sempre,
    porque: "Sem propósito e valores claros, decisões difíceis ficam sem um critério comum.",
    servico: "Propósito, valores e cultura", base: "IBGC 6ª ed., princípios; COSO 2013, princípio 1" },
  { id: "D0.2", dim: "D0", titulo: "Planejamento estratégico", exigivel: sempre,
    porque: "Sem plano, a empresa reage ao mercado em vez de conduzir o próprio crescimento.",
    servico: "Planejamento estratégico", base: "IBGC 6ª ed., cap. 3; COSO 2013, princípio 6" },
  { id: "D0.3", dim: "D0", titulo: "Relatórios gerenciais e indicadores", exigivel: sempre,
    porque: "Decidir pelo saldo bancário esconde problemas de margem e de caixa até que seja tarde.",
    servico: "DRE gerencial e painel de indicadores", base: "COSO 2013, princípios 13 e 14" },

  { id: "D1.1", dim: "D1", titulo: "Contrato social", exigivel: sempre,
    porque: "Um contrato social genérico não define quem decide o quê, justamente quando há divergência.",
    servico: "Revisão societária", base: "IBGC 6ª ed., cap. 1 (Sócios)" },
  { id: "D1.2", dim: "D1", titulo: "Acordo de sócios", exigivel: maisDeUmSocio,
    porque: "Sem acordo de sócios, saídas, conflitos e sucessões se tornam disputas sem regras definidas.",
    servico: "Acordo de sócios", base: "IBGC 6ª ed., cap. 1 (Sócios)" },
  { id: "D1.3", dim: "D1", titulo: "Patrimônio dos sócios × patrimônio da empresa", exigivel: sempre,
    porque: "A mistura de patrimônio expõe os sócios a responsabilização pessoal e distorce o resultado da empresa.",
    servico: "Governança patrimonial e política de remuneração dos sócios", base: "Código Civil art. 50 (Lei 13.874/2019); IBGC 6ª ed., cap. 1" },

  { id: "D2.1", dim: "D2", titulo: "Onde as decisões estratégicas são tomadas", exigivel: sempre,
    porque: "Decisões sem fórum nem registro se perdem, se repetem e não têm acompanhamento.",
    servico: "Rito de reuniões de sócios e diretoria", base: "IBGC 6ª ed., caps. 1 e 2" },
  { id: "D2.2", dim: "D2", titulo: "Conselho consultivo ou de administração", exigivel: foraDaFaseInicial,
    porque: "Sem visão externa, os sócios decidem sozinhos questões que já exigem um olhar de fora.",
    servico: "Estruturação de conselho consultivo", base: "IBGC 6ª ed., cap. 2 (Conselho)" },
  { id: "D2.3", dim: "D2", titulo: "Avaliação da gestão", exigivel: foraDaFaseInicial,
    porque: "Sem critérios definidos, a gestão desconhece o que se espera dela, e os sócios não têm parâmetros para avaliá-la.",
    servico: "Avaliação da diretoria e do conselho", base: "IBGC 6ª ed., caps. 2 e 3" },

  { id: "D3.1", dim: "D3", titulo: "Papéis e responsabilidades", exigivel: sempre,
    porque: "Funções pouco claras geram retrabalho, lacunas e dependência de poucas pessoas.",
    servico: "Cargos e responsabilidades", base: "COSO 2013, princípios 3 e 5" },
  { id: "D3.2", dim: "D3", titulo: "Alçadas de aprovação", exigivel: sempre,
    porque: "Sem limites claros de aprovação, ou tudo depende dos sócios, ou qualquer pessoa pode assumir compromissos em nome da empresa.",
    servico: "Política de alçadas", base: "COSO 2013, princípio 10 (autorização)" },
  { id: "D3.3", dim: "D3", titulo: "Metas e desempenho dos gestores", exigivel: sempre,
    porque: "Sem metas, o desempenho depende do esforço individual, não de direção.",
    servico: "Metas e avaliação de desempenho", base: "IBGC 6ª ed., cap. 3; COSO 2013, princípio 5" },

  { id: "D8.1", dim: "D8", titulo: "Processos documentados", exigivel: sempre,
    porque: "Processos conhecidos apenas por quem os executa se perdem com a saída dessas pessoas e se repetem com erros.",
    servico: "Mapeamento de processos e POPs", base: "COSO 2013, princípio 12; IIA Três Linhas" },
  { id: "D8.2", dim: "D8", titulo: "Controles nas áreas críticas", exigivel: sempre,
    porque: "Sem controles definidos nas áreas críticas, erros e desvios só aparecem quando já se converteram em prejuízo.",
    servico: "Matriz de riscos e controles e desenho dos controles", base: "COSO 2013, princípios 10 e 12" },

  { id: "D4.1", dim: "D4", titulo: "Gestão de riscos", exigivel: sempre,
    porque: "Riscos não mapeados aparecem como surpresa: autuações, ações judiciais e perdas.",
    servico: "Matriz de riscos e controles", base: "COSO ERM 2017; ISO 31000:2018" },
  { id: "D4.2", dim: "D8", titulo: "Controles financeiros", exigivel: sempre,
    porque: "Quando a mesma pessoa compra, aprova e paga, erros e fraudes passam sem ser vistos.",
    servico: "Controles internos financeiros", base: "COSO 2013, princípio 10; IIA Três Linhas" },
  { id: "D4.3", dim: "D7", titulo: "Confiabilidade dos números", exigivel: sempre,
    porque: "Números pouco confiáveis comprometem crédito, negociação com bancos e qualquer decisão.",
    servico: "Fechamento e revisão contábil", base: "COSO 2013, princípios 13 e 16" },
  { id: "D4.4", dim: "D8", titulo: "Tecnologia e dados pessoais", exigivel: sempre,
    porque: "Dados sem proteção podem ser perdidos ou vazados, com sanções previstas na LGPD.",
    servico: "Controles de TI e adequação à LGPD", base: "COSO 2013, princípio 11; Lei 13.709/2018 (LGPD)" },

  { id: "D5.1", dim: "D4", titulo: "Código de conduta", exigivel: sempre,
    porque: "Sem regras de conduta escritas, cada pessoa adota o próprio critério, e a empresa responde por todos.",
    servico: "Código de conduta", base: "IBGC 6ª ed., cap. 5; Decreto 11.129/2022, art. 57" },
  { id: "D5.2", dim: "D4", titulo: "Canal de denúncias", exigivel: sempre,
    porque: "Sem canal seguro, problemas graves chegam tarde, ou não chegam.",
    servico: "Canal de denúncias", base: "IBGC 6ª ed., cap. 5; Decreto 11.129/2022, art. 57" },
  { id: "D5.3", dim: "D4", titulo: "Conflitos de interesse", exigivel: sempre,
    porque: "Transações com partes relacionadas sem regra corroem a confiança entre sócios e geram risco fiscal.",
    servico: "Política de partes relacionadas", base: "IBGC 6ª ed., cap. 5 (Conflito de interesses)" },
  { id: "D5.4", dim: "D4", titulo: "Gestão de fornecedores", exigivel: sempre,
    porque: "Sem critérios para escolher e acompanhar fornecedores, a empresa herda os problemas deles: falhas de entrega, fraudes e passivos trabalhistas, fiscais e de corrupção.",
    servico: "Gestão de fornecedores e terceiros (due diligence)", base: "Decreto 11.129/2022, art. 57, XIII; COSO 2013, princípio 7; ISO 37001" },

  { id: "D7.1", dim: "D7", titulo: "Visibilidade do caixa", exigivel: sempre,
    porque: "Sem visibilidade do caixa, a empresa só percebe a falta de recursos quando ela já se instalou.",
    servico: "Fluxo de caixa projetado", base: "COSO 2013, princípio 13; CPC 03" },
  { id: "D7.5", dim: "D7", titulo: "Destino dos recursos", exigivel: sempre,
    porque: "Sem visibilidade sobre o destino dos recursos, a empresa pode faturar bem e, ainda assim, não gerar caixa.",
    servico: "Gestão de caixa e classificação de despesas", base: "CPC 03 (Demonstração dos Fluxos de Caixa); COSO 2013, princípio 13" },
  { id: "D7.2", dim: "D7", titulo: "Recebimentos e inadimplência", exigivel: sempre,
    porque: "Recebimentos sem rotina se convertem em capital parado e inadimplência crescente.",
    servico: "Gestão de crédito e cobrança", base: "COSO 2013, princípio 10" },
  { id: "D7.3", dim: "D7", titulo: "Margem e formação de preço", exigivel: sempre,
    porque: "Sem margem conhecida, a empresa pode vender mais e lucrar menos.",
    servico: "Formação de preço e análise de margem", base: "COSO 2013, princípio 13" },
  { id: "D7.4", dim: "D7", titulo: "Orçamento e dívidas", exigivel: sempre,
    porque: "Sem orçamento acompanhado, desvios de gasto e o peso das dívidas passam despercebidos.",
    servico: "Gestão orçamentária e da dívida", base: "COSO 2013, princípios 6 e 16" },

  { id: "D6.1", dim: "D6", titulo: "Familiares trabalhando na empresa", exigivel: familiar,
    porque: "Sem regras para familiares, decisões sobre pessoas se transformam em conflitos familiares.",
    servico: "Política de familiares na empresa", base: "IBGC, Governança da família empresária" },
  { id: "D6.2", dim: "D6", titulo: "Sucessão", exigivel: familiar,
    porque: "Sucessão sem plano é uma das principais causas de descontinuidade de empresas familiares.",
    servico: "Plano de sucessão", base: "IBGC, Governança da família empresária" },
  { id: "D6.3", dim: "D6", titulo: "Fórum e acordos da família", exigivel: segundaGeracao,
    porque: "Quando família e empresa se misturam, conflitos pessoais chegam às decisões do negócio.",
    servico: "Protocolo familiar e conselho de família", base: "IBGC, Governança da família empresária" },
];

export const VALORES_VALIDOS = new Set(["0", "1", "2", "3", "4", "ns"]);

// Perguntas-sentinela: alerta interno, seja qual for a média.
const SENTINELAS: { pergunta: string; dispara: (v: string) => boolean; alerta: string }[] = [
  { pergunta: "D1.3", dispara: (v) => v === "0" || v === "1" || v === "ns", alerta: "Patrimônio dos sócios e da empresa misturado: risco de confusão patrimonial (CC art. 50)." },
  { pergunta: "D8.2", dispara: (v) => v === "0" || v === "ns", alerta: "Áreas críticas sem controles definidos: a empresa depende só da confiança nas pessoas." },
  { pergunta: "D4.2", dispara: (v) => v === "0" || v === "ns", alerta: "A mesma pessoa compra, aprova, paga e concilia: risco alto de erro e fraude." },
  { pergunta: "D4.3", dispara: (v) => v === "0" || v === "ns", alerta: "Contabilidade só para o fisco: nenhuma base confiável para decidir." },
  { pergunta: "D5.3", dispara: (v) => v === "0" || v === "1" || v === "ns", alerta: "Conflitos de interesse sem regra: risco de distribuição disfarçada de lucros e de conflito entre sócios." },
  { pergunta: "D3.2", dispara: (v) => v === "0", alerta: "Sem alçadas: qualquer pessoa compra, contrata ou paga." },
  { pergunta: "D7.1", dispara: (v) => v === "0" || v === "ns", alerta: "Nenhuma projeção de caixa: decisões financeiras no escuro." },
  { pergunta: "D7.5", dispara: (v) => v === "0" || v === "ns", alerta: "Destino dos recursos desconhecido: o dinheiro sai sem registro de para onde foi." },
  { pergunta: "D4.4", dispara: (v) => v === "0" || v === "ns", alerta: "Dados sem cópia de segurança: risco de perda de informação e de incidente LGPD." },
  { pergunta: "D6.2", dispara: (v) => v === "0" || v === "ns", alerta: "Sucessão nunca tratada em empresa familiar: risco de continuidade." },
];

// Estágios (nomes IBGC, faixas Polímata). Autodeclaração: "Avançado" só com verificação.
export function estagio(idx: number) {
  if (idx < 20) return { nome: "Embrionário", faixa: "0–19%", leitura: "As práticas de governança ainda não existem ou dependem exclusivamente dos sócios." };
  if (idx < 40) return { nome: "Inicial", faixa: "20–39%", leitura: "As primeiras práticas surgiram, mas são informais e pouco consistentes." };
  if (idx < 60) return { nome: "Básico", faixa: "40–59%", leitura: "Os fundamentos estão formalizados; faltam regularidade e acompanhamento." };
  if (idx < 80) return { nome: "Sólido", faixa: "60–79%", leitura: "As práticas são formais, regulares e acompanhadas." };
  return { nome: "Sólido", faixa: "80–100% (declarado)", leitura: "As respostas indicam governança avançada. Por ser autodeclaração, o estágio Avançado depende de verificação independente das práticas." };
}

const ORDEM_DIM = ["D1", "D7", "D8", "D4", "D0", "D3", "D2", "D6"]; // desempate

export function perguntasDoPerfil(p: Perfil) {
  return PERGUNTAS.filter((q) => (q.dim === "D6" ? familiar(p) && q.exigivel(p) : q.exigivel(p)));
}

export function calcular(perfil: Perfil, respostas: Record<string, string>) {
  const exigiveis = perguntasDoPerfil(perfil);
  const val = (id: string) => (respostas[id] === "ns" ? 0 : Number(respostas[id]));

  const indices: Record<string, number | null> = {};
  for (const d of DIMENSOES) {
    const qs = exigiveis.filter((q) => q.dim === d.id);
    indices[d.id] = qs.length ? Math.round((qs.reduce((s, q) => s + val(q.id), 0) / (4 * qs.length)) * 100) : null;
  }

  const dimsIndice = DIMENSOES.filter((d) => d.id !== "D6");
  const somaPesos = dimsIndice.reduce((s, d) => s + peso(perfil.fase, d.id), 0);
  const geral = Math.round(dimsIndice.reduce((s, d) => s + (indices[d.id] ?? 0) * peso(perfil.fase, d.id), 0) / somaPesos);
  const est = estagio(geral);

  const prioridades = exigiveis
    .filter((q) => val(q.id) < 3)
    .map((q) => ({ q, nota: (4 - val(q.id)) * peso(perfil.fase, q.dim) }))
    .sort((a, b) => b.nota - a.nota || ORDEM_DIM.indexOf(a.q.dim) - ORDEM_DIM.indexOf(b.q.dim))
    .slice(0, 3)
    .map(({ q }) => ({ id: q.id, titulo: q.titulo, dimensao: DIMENSOES.find((d) => d.id === q.dim)!.nome, porque: q.porque }));

  // Como a Polímata pode ajudar: as frentes ligadas às práticas prioritárias, sem repetir
  const ajuda: { frente: string; nome: string; descricao: string; praticas: string[] }[] = [];
  for (const p of prioridades) {
    const f = FRENTE_DA_PERGUNTA[p.id];
    let item = ajuda.find((a) => a.frente === f);
    if (!item) { item = { frente: f, nome: FRENTES[f].nome, descricao: FRENTES[f].descricao, praticas: [] }; ajuda.push(item); }
    item.praticas.push(p.titulo);
  }

  const naoSei = exigiveis.filter((q) => respostas[q.id] === "ns").map((q) => q.id);
  const opacidade = naoSei.length / exigiveis.length > 0.3;

  // Práticas que ainda não contam para o perfil: aparecem como "próximo estágio"
  const proximoEstagio = PERGUNTAS
    .filter((q) => !q.exigivel(perfil) && (q.dim !== "D6" || familiar(perfil)))
    .map((q) => q.titulo);

  const dimensoesCliente = DIMENSOES.filter((d) => indices[d.id] !== null)
    .map((d) => ({ nome: d.nome, descricao: d.descricao, indice: indices[d.id], separada: d.id === "D6" }));

  const resultadoCliente = {
    versao: VERSAO,
    indice: geral,
    estagio: est,
    dimensoes: dimensoesCliente,
    prioridades,
    ajuda,
    opacidade,
    proximo_estagio: proximoEstagio,
  };

  const alertas = SENTINELAS.filter((s) => respostas[s.pergunta] !== undefined && s.dispara(respostas[s.pergunta]))
    .map((s) => ({ pergunta: s.pergunta, alerta: s.alerta }));
  if (opacidade) alertas.push({ pergunta: "—", alerta: `Opacidade: ${naoSei.length} de ${exigiveis.length} respostas foram "Não sei".` });

  const lacunas = exigiveis.filter((q) => val(q.id) < 3)
    .map((q) => ({ pergunta: q.id, titulo: q.titulo, resposta: respostas[q.id], servico: q.servico, base: q.base }));

  const relatorioInterno = {
    versao: VERSAO,
    geral_pct: geral,
    nivel: est.nome,
    perfil,
    pesos: Object.fromEntries(dimsIndice.map((d) => [d.id, Math.round(peso(perfil.fase, d.id) * 10) / 10])),
    dimensoes: DIMENSOES.map((d) => ({ id: d.id, nome: d.nome, pct: indices[d.id] })),
    alertas,
    lacunas,
    servicos_sugeridos: [...new Set(lacunas.map((l) => l.servico))],
    nao_sei: naoSei,
    prioridades: prioridades.map((p) => p.id),
  };

  return { resultadoCliente, relatorioInterno };
}

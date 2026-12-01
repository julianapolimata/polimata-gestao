// Regras do Diagnóstico de Governança — CONFIDENCIAL (metodologia Polímata).
// Este arquivo roda só no servidor. O navegador recebe apenas as perguntas.

export const VERSAO = "2026.12-v1";

// Escala padrão: 0 Não · 1 Parcial/informal · 2 Sim, com falhas · 3 Sim, estruturado
// "ns" = Não sei (vale 0 e é marcado) · "na" = Não se aplica (sai do cálculo)

export type Dimensao = {
  id: string;
  nome: string;
  risco: string; // texto mostrado ao cliente quando a dimensão é prioritária
};

export const DIMENSOES: Dimensao[] = [
  { id: "estrategia", nome: "Estratégia e direção",
    risco: "Sem objetivos e metas claros, as decisões tendem a ser reativas e o esforço da equipe se dispersa." },
  { id: "socios", nome: "Sócios e decisão",
    risco: "Sem regras claras entre os sócios, divergências, saídas ou sucessões podem travar decisões e colocar o patrimônio em disputa." },
  { id: "patrimonio", nome: "Separação patrimonial",
    risco: "A mistura entre as finanças pessoais e as da empresa pode gerar passivos fiscais e trabalhistas e levar à responsabilização pessoal dos sócios." },
  { id: "caixa", nome: "Caixa e capital de giro",
    risco: "Com pouca visibilidade do caixa, a empresa fica exposta a apertos de liquidez e a decisões tomadas no susto." },
  { id: "resultado", nome: "Resultado e planejamento",
    risco: "Sem informação confiável de resultado e margem, a empresa pode faturar mais e, ainda assim, perder dinheiro sem perceber." },
  { id: "processos", nome: "Processos e controles",
    risco: "Processos que dependem de pessoas e sem limites de aprovação aumentam o risco de erros, desperdícios e fraudes." },
  { id: "riscos", nome: "Riscos e conformidade",
    risco: "Riscos não mapeados (fiscais, trabalhistas e de conduta) costumam aparecer na forma de autuações, ações judiciais e danos à reputação." },
  { id: "pessoas", nome: "Pessoas e estrutura",
    risco: "Funções pouco definidas e dependência de pessoas-chave deixam a operação frágil diante de ausências e do crescimento." },
  { id: "tecnologia", nome: "Tecnologia e dados",
    risco: "Informações dispersas e acessos sem controle elevam o risco de perda de dados, vazamentos e sanções da LGPD." },
];

// Ordem de desempate das prioridades (mais sensível primeiro)
export const ORDEM_PRIORIDADE = ["patrimonio", "caixa", "riscos", "resultado", "socios", "processos", "estrategia", "pessoas", "tecnologia"];

export type Pergunta = {
  id: string;
  dim: string;
  na: boolean;        // aceita "Não se aplica"
  base: string;       // referência metodológica (uso interno)
  servico: string;    // serviço Polímata ligado à lacuna (uso interno)
};

export const PERGUNTAS: Pergunta[] = [
  { id: "E1", dim: "estrategia", na: false, base: "COSO 2013, princípio 6; IBGC 6ª ed., cap. 2", servico: "Planejamento estratégico" },
  { id: "E2", dim: "estrategia", na: false, base: "COSO 2013, princípio 6; ISO 31000", servico: "Planejamento estratégico" },
  { id: "E3", dim: "estrategia", na: false, base: "COSO 2013, princípios 14 e 16", servico: "Painel de indicadores / OKRs" },

  { id: "S1", dim: "socios", na: true,  base: "IBGC 6ª ed., cap. 1 (Sócios)", servico: "Acordo de sócios / governança familiar" },
  { id: "S2", dim: "socios", na: false, base: "IBGC 6ª ed., princípio da transparência e responsabilização", servico: "Estruturação de rito decisório" },
  { id: "S3", dim: "socios", na: false, base: "IBGC 6ª ed., cap. 2 (Conselho)", servico: "Conselho consultivo / reunião de sócios" },
  { id: "S4", dim: "socios", na: false, base: "IBGC, Governança em empresas familiares (sucessão)", servico: "Plano de sucessão" },

  { id: "P1", dim: "patrimonio", na: false, base: "Código Civil art. 50 (Lei 13.874/2019); IBGC, conflito de interesses", servico: "Governança patrimonial" },
  { id: "P2", dim: "patrimonio", na: false, base: "IBGC 6ª ed., cap. 1; Código Civil art. 50", servico: "Política de remuneração dos sócios" },
  { id: "P3", dim: "patrimonio", na: true,  base: "IBGC 6ª ed., partes relacionadas", servico: "Política de partes relacionadas" },
  { id: "P4", dim: "patrimonio", na: false, base: "Código Civil art. 50; COSO 2013, princípio 10", servico: "Governança patrimonial" },

  { id: "C1", dim: "caixa", na: false, base: "COSO 2013, princípio 13; CPC 03", servico: "Fluxo de caixa projetado" },
  { id: "C2", dim: "caixa", na: false, base: "COSO 2013, princípio 10", servico: "Rotina de conciliação bancária" },
  { id: "C3", dim: "caixa", na: false, base: "COSO 2013, princípio 10", servico: "Gestão de contas a receber" },
  { id: "C4", dim: "caixa", na: false, base: "COSO ERM 2017 (apetite a risco)", servico: "Política de caixa e capital de giro" },
  { id: "C5", dim: "caixa", na: true,  base: "COSO 2013, princípio 13", servico: "Gestão da dívida" },

  { id: "R1", dim: "resultado", na: false, base: "COSO 2013, princípio 13", servico: "Rotina de fechamento mensal" },
  { id: "R2", dim: "resultado", na: false, base: "IBGC 6ª ed., prestação de contas; COSO princípio 14", servico: "DRE gerencial" },
  { id: "R3", dim: "resultado", na: false, base: "COSO 2013, princípios 6 e 16", servico: "Gestão orçamentária" },
  { id: "R4", dim: "resultado", na: false, base: "COSO 2013, princípio 13", servico: "Análise de margem" },
  { id: "R5", dim: "resultado", na: false, base: "COSO 2013, princípio 13", servico: "Formação de preço" },

  { id: "PR1", dim: "processos", na: false, base: "COSO 2013, princípio 12", servico: "Mapeamento de processos" },
  { id: "PR2", dim: "processos", na: false, base: "COSO 2013, princípio 10 (autorização)", servico: "Política de alçadas" },
  { id: "PR3", dim: "processos", na: false, base: "COSO 2013, princípio 10; IIA Três Linhas", servico: "Segregação de funções" },
  { id: "PR4", dim: "processos", na: true,  base: "COSO 2013, princípio 10; CPC 16", servico: "Controle de estoques e ativos" },

  { id: "RC1", dim: "riscos", na: false, base: "COSO ERM 2017; ISO 31000:2018", servico: "Matriz de riscos e controles" },
  { id: "RC2", dim: "riscos", na: false, base: "COSO ERM 2017 (conformidade)", servico: "Gestão de conformidade fiscal" },
  { id: "RC3", dim: "riscos", na: true,  base: "CLT art. 3º; COSO ERM 2017", servico: "Revisão de contratos de prestadores" },
  { id: "RC4", dim: "riscos", na: false, base: "Lei 12.846/2013; Decreto 11.129/2022 art. 57", servico: "Programa de integridade" },

  { id: "PE1", dim: "pessoas", na: false, base: "COSO 2013, princípios 3 e 5", servico: "Cargos e responsabilidades" },
  { id: "PE2", dim: "pessoas", na: false, base: "COSO 2013, princípio 4; IBGC (sucessão)", servico: "Plano de continuidade e sucessão" },
  { id: "PE3", dim: "pessoas", na: false, base: "COSO 2013, princípio 1 (ambiente de controle)", servico: "Pesquisa de clima e cultura" },

  { id: "T1", dim: "tecnologia", na: false, base: "COSO 2013, princípio 13", servico: "Diagnóstico de sistemas de gestão" },
  { id: "T2", dim: "tecnologia", na: false, base: "COSO 2013, princípio 11", servico: "Controles gerais de TI" },
  { id: "T3", dim: "tecnologia", na: false, base: "LGPD (Lei 13.709/2018)", servico: "Adequação à LGPD" },
];

// Perguntas-sentinela: acendem alerta no relatório interno, seja qual for a média.
type Sentinela = { pergunta: string; dispara: (v: string) => boolean; alerta: string };
const baixo = (v: string) => v === "0" || v === "1" || v === "ns";
const nulo = (v: string) => v === "0" || v === "ns";

export const SENTINELAS: Sentinela[] = [
  { pergunta: "P1", dispara: baixo, alerta: "Finanças pessoais e da empresa misturadas: risco de confusão patrimonial (CC art. 50)." },
  { pergunta: "P4", dispara: baixo, alerta: "Recebimentos de clientes fora das contas da empresa: receita fora dos registros auditáveis." },
  { pergunta: "P3", dispara: nulo,  alerta: "Operações com sócios ou familiares sem formalização: risco de distribuição disfarçada de lucros." },
  { pergunta: "RC2", dispara: baixo, alerta: "Situação fiscal sem acompanhamento: possível passivo tributário desconhecido." },
  { pergunta: "RC3", dispara: nulo, alerta: "Prestadores PJ sem revisão de contrato: risco de reconhecimento de vínculo (CLT art. 3º)." },
  { pergunta: "C1", dispara: (v) => v === "0" || v === "ns", alerta: "Nenhuma projeção de caixa: decisões financeiras sem visibilidade." },
  { pergunta: "R1", dispara: nulo, alerta: "Contabilidade sem fechamento mensal: nenhuma base confiável para decidir." },
  { pergunta: "PE2", dispara: nulo, alerta: "Operação depende totalmente do dono: risco de continuidade." },
];

export const VALORES_VALIDOS = new Set(["0", "1", "2", "3", "ns", "na"]);

// Régua Polímata aplicada à autoavaliação (teto em N3)
export function nivel(pct: number) {
  if (pct < 25) return { codigo: "N1", nome: "Inicial", descricao: "As práticas de governança ainda não estão estruturadas." };
  if (pct < 58) return { codigo: "N2", nome: "Informal", descricao: "Há práticas em uso, mas dependem de pessoas e não estão formalizadas." };
  return { codigo: "N3", nome: "Padronizado", descricao: "As práticas estão definidas e são aplicadas com regularidade, conforme declarado." };
}

export function calcular(respostas: Record<string, string>) {
  const porDim: Record<string, { soma: number; max: number; ns: number }> = {};
  for (const d of DIMENSOES) porDim[d.id] = { soma: 0, max: 0, ns: 0 };

  for (const p of PERGUNTAS) {
    const v = respostas[p.id];
    if (v === "na") continue;
    const acc = porDim[p.dim];
    acc.max += 3;
    if (v === "ns") { acc.ns++; continue; }
    acc.soma += Number(v);
  }

  const dimensoes = DIMENSOES.map((d) => {
    const a = porDim[d.id];
    const pct = a.max ? Math.round((a.soma / a.max) * 100) : null;
    return { id: d.id, nome: d.nome, pct, nivel: pct === null ? null : nivel(pct).codigo };
  });

  const validas = dimensoes.filter((d) => d.pct !== null) as { id: string; nome: string; pct: number; nivel: string }[];
  const geralPct = validas.length ? Math.round(validas.reduce((s, d) => s + d.pct, 0) / validas.length) : 0;
  const geral = nivel(geralPct);

  const prioridades = [...validas]
    .sort((a, b) => a.pct - b.pct || ORDEM_PRIORIDADE.indexOf(a.id) - ORDEM_PRIORIDADE.indexOf(b.id))
    .slice(0, 3)
    .map((d) => ({ id: d.id, nome: d.nome, risco: DIMENSOES.find((x) => x.id === d.id)!.risco }));

  // ---- Visão do cliente: nível, gráfico por dimensão e 3 prioridades
  const resultadoCliente = {
    versao: VERSAO,
    nivel: geral,
    dimensoes: dimensoes.map((d) => ({ nome: d.nome, pct: d.pct })),
    prioridades: prioridades.map((p) => ({ nome: p.nome, risco: p.risco })),
  };

  // ---- Visão interna: alertas, lacunas ligadas a serviços, "não sei"
  const alertas = SENTINELAS.filter((s) => {
    const v = respostas[s.pergunta];
    return v !== undefined && v !== "na" && s.dispara(v);
  }).map((s) => ({ pergunta: s.pergunta, alerta: s.alerta }));

  const lacunas = PERGUNTAS.filter((p) => ["0", "1", "ns"].includes(respostas[p.id]))
    .map((p) => ({ pergunta: p.id, dim: p.dim, resposta: respostas[p.id], servico: p.servico, base: p.base }));

  const servicos = [...new Set(lacunas.map((l) => l.servico))];
  const naoSei = PERGUNTAS.filter((p) => respostas[p.id] === "ns").map((p) => p.id);

  const relatorioInterno = {
    versao: VERSAO,
    geral_pct: geralPct,
    nivel: geral.codigo,
    dimensoes,
    alertas,
    lacunas,
    servicos_sugeridos: servicos,
    nao_sei: naoSei,
  };

  return { resultadoCliente, relatorioInterno };
}

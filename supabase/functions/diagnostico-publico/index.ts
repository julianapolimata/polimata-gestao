// Diagnóstico de Governança — função PÚBLICA (sem login).
// Só faz duas coisas, e só com um convite válido:
//   abrir:  confere o convite e devolve os dados pré-preenchidos;
//   enviar: valida as respostas, calcula o resultado e grava (uma vez por convite).
// Acessa o banco por conexão direta; o schema "diagnostico" não é exposto na API.

import postgres from "npm:postgres@3.4.5";
import { calcular, perguntasDoPerfil, RETIRADAS, VALORES_VALIDOS, VERSAO, type Perfil } from "./regras.ts";
import { emailAvisoInterno, emailResultado } from "./emails.ts";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 2, prepare: false });
const CHAVE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const ORIGENS = [
  /^https:\/\/polimatagrc\.com\.br$/,
  /^https:\/\/www\.polimatagrc\.com\.br$/,
  /^https:\/\/polimata-site-[a-z0-9-]+-julianapolimatas-projects\.vercel\.app$/,
];

function cors(origem: string | null) {
  const ok = origem && ORIGENS.some((r) => r.test(origem));
  return {
    "Access-Control-Allow-Origin": ok ? origem! : "https://polimatagrc.com.br",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Vary": "Origin",
  };
}

function json(body: unknown, status: number, origem: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...cors(origem) },
  });
}

async function hmac(texto: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(CHAVE), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashToken(token: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- CNPJ
function cnpjValido(v: unknown): string | null {
  const d = String(v ?? "").replace(/\D/g, "");
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return null;
  const dv = (base: string) => {
    let soma = 0, peso = base.length - 7;
    for (const ch of base) { soma += Number(ch) * peso--; if (peso < 2) peso = 9; }
    const r = soma % 11; return r < 2 ? 0 : 11 - r;
  };
  const d1 = dv(d.slice(0, 12)), d2 = dv(d.slice(0, 12) + d1);
  return d.endsWith(`${d1}${d2}`) ? d : null;
}

// Dados públicos do CNPJ (Receita Federal, via BrasilAPI). Não guardamos nomes de sócios.
async function consultarReceita(cnpj: string) {
  try {
    const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const j = await r.json();
    const t = (v: unknown, max = 200) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
    return {
      razao_social: t(j.razao_social),
      nome_fantasia: t(j.nome_fantasia),
      municipio: t(j.municipio, 100),
      uf: t(j.uf, 2),
      cnae: j.cnae_fiscal ? String(j.cnae_fiscal).slice(0, 10) : null,
      cnae_descricao: t(j.cnae_fiscal_descricao),
      abertura: t(j.data_inicio_atividade, 10),
      porte: t(j.porte, 60),
      situacao: t(j.descricao_situacao_cadastral, 40),
      qtd_socios: Array.isArray(j.qsa) ? j.qsa.length : null,
    };
  } catch {
    return null;
  }
}

const TOKEN_OK = /^[A-Za-z0-9_-]{32,64}$/;
const INVALIDO = { ok: false, erro: "convite_invalido" };

// ---------- validação do perfil
const ENUMS: Record<string, string[]> = {
  cargo: ["socio", "diretor", "gestor", "assessor", "outro"],
  segmento: ["industria", "comercio", "servicos", "agro", "saude", "tecnologia", "construcao", "outro"],
  funcionarios: ["ate9", "10a49", "50a99", "100a249", "250a499", "500mais"],
  cnpjs: ["1", "2a3", "4mais"],
  propriedade: ["A1", "A2", "A3"],
  fase: ["B1", "B2", "B3"],
  familia: ["C0", "C1", "C2", "C3"],
  faturamento: ["ate360k", "360ka4_8", "4_8a78", "78a300", "300mais"],
};
const MOTIVOS = ["crescimento", "sucessao", "socio_investidor", "financeiro", "exigencia", "organizacao", "outro"];

function texto(v: unknown, min: number, max: number) {
  if (typeof v !== "string") return null;
  const t = v.trim().replace(/\s+/g, " ");
  return t.length >= min && t.length <= max ? t : null;
}

function validarPerfil(p: any) {
  if (!p || typeof p !== "object") return null;
  const out: Record<string, unknown> = {};
  out.nome = texto(p.nome, 2, 120);
  out.empresa = texto(p.empresa, 2, 160);
  out.cidade_uf = texto(p.cidade_uf, 2, 100);
  out.cnpj = cnpjValido(p.cnpj);
  out.email = typeof p.email === "string" && /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(p.email.trim()) ? p.email.trim().toLowerCase() : null;
  for (const k of ["cargo", "segmento", "funcionarios", "cnpjs", "propriedade", "fase", "familia"]) {
    out[k] = ENUMS[k].includes(p[k]) ? p[k] : null;
  }
  if (!Array.isArray(p.motivacao) || p.motivacao.length < 1 || p.motivacao.length > MOTIVOS.length ||
      !p.motivacao.every((m: unknown) => typeof m === "string" && MOTIVOS.includes(m))) return null;
  out.motivacao = [...new Set(p.motivacao)];
  if (Object.values(out).some((v) => v === null)) return null;

  // opcionais
  if (p.whatsapp) {
    const d = String(p.whatsapp).replace(/\D/g, "");
    if (d.length < 10 || d.length > 13) return null;
    out.whatsapp = d;
  }
  for (const k of ["faturamento"]) {
    if (p[k]) { if (!ENUMS[k].includes(p[k])) return null; out[k] = p[k]; }
  }
  if (p.motivacao_outro) { const e = texto(p.motivacao_outro, 1, 200); if (!e) return null; out.motivacao_outro = e; }
  return out;
}

function validarRespostas(r: any, perfil: Perfil) {
  if (!r || typeof r !== "object") return null;
  const esperadas = perguntasDoPerfil(perfil);
  const out: Record<string, string> = {};
  for (const q of esperadas) {
    const v = r[q.id];
    if (typeof v !== "string" || !VALORES_VALIDOS.has(v)) return null;
    out[q.id] = v;
  }
  // Só as perguntas que contam para o perfil; nada a mais
  if (Object.keys(r).filter((k) => !RETIRADAS.has(k)).length !== esperadas.length) return null;
  return out;
}

async function convitePorToken(token: string) {
  const h = await hashToken(token);
  const [c] = await sql`
    select id, contato_nome, contato_email, empresa
      from diagnostico.convites
     where token_hash = ${h} and usado_em is null and cancelado_em is null and expira_em > now()`;
  return c ?? null;
}

Deno.serve(async (req) => {
  const origem = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origem) });
  if (req.method !== "POST") return json({ ok: false }, 405, origem);
  if (!origem || !ORIGENS.some((r) => r.test(origem))) return json({ ok: false }, 403, origem);

  const bruto = await req.text();
  if (bruto.length > 20000) return json({ ok: false }, 413, origem);
  let corpo: any;
  try { corpo = JSON.parse(bruto); } catch { return json({ ok: false }, 400, origem); }

  const token = corpo?.token;
  if (typeof token !== "string" || !TOKEN_OK.test(token)) return json(INVALIDO, 404, origem);

  try {
    // Anti-abuso por origem (hash, nunca o IP)
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "desconhecido";
    const origemHash = await hmac("diag:" + ip);
    const [{ n }] = await sql`
      select count(*)::int as n from diagnostico.envios_controle
       where origem_hash = ${origemHash} and criado_em > now() - interval '1 hour'`;
    if (n >= 30) return json({ ok: false, erro: "muitas_tentativas" }, 429, origem);
    await sql`insert into diagnostico.envios_controle (origem_hash) values (${origemHash})`;

    if (corpo.acao === "abrir") {
      const c = await convitePorToken(token);
      if (!c) return json(INVALIDO, 404, origem);
      return json({ ok: true, prefill: { nome: c.contato_nome, email: c.contato_email, empresa: c.empresa }, email_fixo: !!c.contato_email }, 200, origem);
    }

    if (corpo.acao === "cnpj") {
      const c = await convitePorToken(token);
      if (!c) return json(INVALIDO, 404, origem);
      const cnpj = cnpjValido(corpo.cnpj);
      if (!cnpj) return json({ ok: false, erro: "cnpj_invalido" }, 400, origem);
      const receita = await consultarReceita(cnpj);
      if (!receita) return json({ ok: false, erro: "cnpj_indisponivel" }, 200, origem);
      return json({ ok: true, receita: {
        razao_social: receita.razao_social, nome_fantasia: receita.nome_fantasia,
        municipio: receita.municipio, uf: receita.uf, situacao: receita.situacao,
      } }, 200, origem);
    }

    if (corpo.acao === "enviar") {
      if (corpo.hp) return json({ ok: true, resultado: null }, 200, origem); // armadilha para robôs
      if (corpo.consentimento !== true) return json({ ok: false, erro: "consentimento" }, 400, origem);
      const perfil = validarPerfil(corpo.perfil);
      const respostas = perfil ? validarRespostas(corpo.respostas, perfil as unknown as Perfil) : null;
      if (!perfil || !respostas) return json({ ok: false, erro: "dados_invalidos" }, 400, origem);

      const receita = await consultarReceita(perfil.cnpj as string);
      if (receita) perfil.receita = receita;

      const { resultadoCliente, relatorioInterno } = calcular(perfil as unknown as Perfil, respostas);
      const h = await hashToken(token);

      const gravado = await sql.begin(async (tx) => {
        const [c] = await tx`
          select id, contato_email from diagnostico.convites
           where token_hash = ${h} and usado_em is null and cancelado_em is null and expira_em > now()
           for update`;
        if (!c) return false;
        // O convite é exclusivo do e-mail para o qual foi enviado
        if (c.contato_email && String(c.contato_email).toLowerCase() !== perfil.email) return "email";
        await tx`update diagnostico.convites set usado_em = now() where id = ${c.id}`;
        await tx`
          insert into diagnostico.respostas
            (convite_id, versao, perfil, respostas, resultado_cliente, relatorio_interno, consentimento_em)
          values (${c.id}, ${VERSAO}, ${tx.json(perfil)}, ${tx.json(respostas)},
                  ${tx.json(resultadoCliente)}, ${tx.json(relatorioInterno)}, now())`;
        return true;
      });
      if (gravado === "email") return json({ ok: false, erro: "email_diferente" }, 403, origem);
      if (!gravado) return json(INVALIDO, 404, origem);

      // E-mails: resultado para quem respondeu e aviso para a Polímata (falha não desfaz a gravação)
      const admins = (await sql`select email from diagnostico.administradores`).map((a) => a.email as string);
      // Enviados em segundo plano: a tela do resultado não espera pelo e-mail (nem pela imagem do radar)
      const envios = Promise.allSettled([
        emailResultado(perfil, resultadoCliente),
        emailAvisoInterno(admins, perfil, relatorioInterno),
      ]);
      const rt = (globalThis as any).EdgeRuntime;
      if (rt?.waitUntil) rt.waitUntil(envios); else await envios;
      return json({ ok: true, resultado: resultadoCliente }, 200, origem);
    }

    return json({ ok: false }, 400, origem);
  } catch (e) {
    console.error("diagnostico-publico:", (e as Error).message); // sem dados pessoais no log
    return json({ ok: false, erro: "interno" }, 500, origem);
  }
});

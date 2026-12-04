// Diagnóstico de Governança — função da ÁREA RESTRITA.
// Exige: sessão válida (verify_jwt), e-mail na lista de administradores
// e 2º fator concluído (aal2). Sem isso, nada é lido nem gravado.

import postgres from "npm:postgres@3.4.5";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { emailConvite } from "./email-convite.ts";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 2, prepare: false });
const supa = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const ORIGENS = [
  /^https:\/\/polimatagrc\.com\.br$/,
  /^https:\/\/www\.polimatagrc\.com\.br$/,
  /^https:\/\/polimata-site-[a-z0-9-]+-julianapolimatas-projects\.vercel\.app$/,
];
const LINK_BASE = "https://polimatagrc.com.br/diagnostico/#c=";
// Na prévia, o link aponta para a própria prévia; no site oficial, para o site.
const linkBase = (origem: string) => (origem.includes("vercel.app") ? origem + "/diagnostico/#c=" : LINK_BASE);
const STATUS = ["novo", "contatado", "devolutiva", "proposta", "cliente", "descartado"];

function cors(origem: string | null) {
  const ok = origem && ORIGENS.some((r) => r.test(origem));
  return {
    "Access-Control-Allow-Origin": ok ? origem! : "https://polimatagrc.com.br",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Vary": "Origin",
  };
}
const json = (b: unknown, s: number, o: string | null) =>
  new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...cors(o) } });

function claims(jwt: string) {
  try { return JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch { return {}; }
}

function novoToken() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function hashToken(t: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return Array.from(new Uint8Array(d)).map((x) => x.toString(16).padStart(2, "0")).join("");
}
const txt = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const UUID = /^[0-9a-f-]{36}$/;

Deno.serve(async (req) => {
  const origem = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origem) });
  if (req.method !== "POST" || !origem || !ORIGENS.some((r) => r.test(origem))) return json({ ok: false }, 403, origem);

  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: u, error } = await supa.auth.getUser(jwt);
  if (error || !u?.user?.email) return json({ ok: false, erro: "sessao" }, 401, origem);
  if (claims(jwt).aal !== "aal2") return json({ ok: false, erro: "mfa" }, 401, origem);

  try {
    const email = u.user.email.toLowerCase();
    const [adm] = await sql`select 1 from diagnostico.administradores where email = ${email}`;
    if (!adm) return json({ ok: false, erro: "acesso" }, 403, origem);

    const c = await req.json().catch(() => ({}));
    await sql`select diagnostico.aplicar_retencao()`;

    switch (c.acao) {
      case "listar": {
        const respostas = await sql`
          select r.id, r.criado_em, r.status, r.apagar_apos,
                 r.perfil->>'nome' as nome, r.perfil->>'empresa' as empresa,
                 r.relatorio_interno->>'nivel' as nivel, (r.relatorio_interno->>'geral_pct')::int as pct,
                 jsonb_array_length(r.relatorio_interno->'alertas') as alertas
            from diagnostico.respostas r order by r.criado_em desc limit 500`;
        const convites = await sql`
          select id, criado_em, expira_em, usado_em, cancelado_em, contato_nome, empresa, contato_email
            from diagnostico.convites order by criado_em desc limit 500`;
        return json({ ok: true, respostas, convites }, 200, origem);
      }
      case "detalhe": {
        if (!UUID.test(c.id ?? "")) return json({ ok: false }, 400, origem);
        const [r] = await sql`select * from diagnostico.respostas where id = ${c.id}`;
        return r ? json({ ok: true, resposta: r }, 200, origem) : json({ ok: false }, 404, origem);
      }
      case "criar_convite": {
        // O e-mail é obrigatório: o convite só aceita respostas desse e-mail
        const emailDestino = txt(c.contato_email, 200)?.toLowerCase() ?? "";
        if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(emailDestino)) return json({ ok: false, erro: "email_obrigatorio" }, 400, origem);
        const dias = Number.isInteger(c.validade_dias) && c.validade_dias >= 1 && c.validade_dias <= 90 ? c.validade_dias : 30;
        const token = novoToken();
        const [novo] = await sql`
          insert into diagnostico.convites
            (token_hash, criado_por, expira_em, contato_nome, contato_email, empresa, observacao)
          values (${await hashToken(token)}, ${email}, now() + make_interval(days => ${dias}),
                  ${txt(c.contato_nome, 120)}, ${emailDestino},
                  ${txt(c.empresa, 160)}, ${txt(c.observacao, 500)})
          returning id, expira_em`;
        // O código aparece só agora; o banco guarda apenas o hash.
        const link = linkBase(origem) + token;
        // Envio do convite por e-mail (opcional; falha não desfaz o convite)
        const email_enviado = c.enviar_email === false ? null
          : await emailConvite({ email: emailDestino, nome: txt(c.contato_nome, 120), empresa: txt(c.empresa, 160), link, expira_em: novo.expira_em });
        return json({ ok: true, id: novo.id, expira_em: novo.expira_em, link, email_enviado }, 200, origem);
      }
      case "reenviar_convite": {
        // O link antigo não pode ser recuperado (só guardamos o hash): gera um novo e invalida o anterior
        if (!UUID.test(c.id ?? "")) return json({ ok: false }, 400, origem);
        const token = novoToken();
        const [cv] = await sql`
          update diagnostico.convites set token_hash = ${await hashToken(token)}
           where id = ${c.id} and usado_em is null and cancelado_em is null and expira_em > now()
          returning contato_nome, contato_email, empresa, expira_em`;
        if (!cv) return json({ ok: false, erro: "convite_indisponivel" }, 409, origem);
        const link = linkBase(origem) + token;
        const email_enviado = await emailConvite({ email: cv.contato_email, nome: cv.contato_nome, empresa: cv.empresa, link, expira_em: cv.expira_em });
        return json({ ok: true, link, email_enviado }, 200, origem);
      }
      case "cancelar_convite": {
        if (!UUID.test(c.id ?? "")) return json({ ok: false }, 400, origem);
        await sql`update diagnostico.convites set cancelado_em = now() where id = ${c.id} and usado_em is null`;
        return json({ ok: true }, 200, origem);
      }
      case "atualizar": {
        if (!UUID.test(c.id ?? "") || !STATUS.includes(c.status)) return json({ ok: false }, 400, origem);
        await sql`
          update diagnostico.respostas
             set status = ${c.status}, anotacoes = ${txt(c.anotacoes, 5000)}
           where id = ${c.id}`;
        return json({ ok: true }, 200, origem);
      }
      case "apagar": {
        // Pedido do titular (LGPD): apaga a resposta e o convite ligado a ela
        if (!UUID.test(c.id ?? "")) return json({ ok: false }, 400, origem);
        await sql`
          delete from diagnostico.convites
           where id = (select convite_id from diagnostico.respostas where id = ${c.id})`;
        return json({ ok: true }, 200, origem);
      }
      default:
        return json({ ok: false }, 400, origem);
    }
  } catch (e) {
    console.error("diagnostico-admin:", (e as Error).message);
    return json({ ok: false, erro: "interno" }, 500, origem);
  }
});

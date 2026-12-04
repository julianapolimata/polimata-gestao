// E-mails do diagnóstico, enviados pelo Resend (chave no segredo RESEND_API_KEY).
// Falha no envio nunca impede a gravação do diagnóstico.

import { radarPngBase64 } from "./radar.ts";

const REMETENTE = "Polímata GRC <diagnostico@polimatagrc.com.br>";
const RESPONDER_PARA = "contato@polimatagrc.com.br";
const WHATSAPP = "https://wa.me/5519997793378";
const AREA_RESTRITA = "https://polimatagrc.com.br/diagnostico/admin/";

// Moldura com a identidade visual da Polímata (logo, cores e fontes do site).
// Gmail e Outlook (Windows) não carregam fontes externas: nesses, entram as fontes do próprio
// computador mais parecidas com Montserrat/Raleway (Century Gothic no Windows/Office, Avenir no Mac e iPhone).
const FONTE = "'Montserrat','Century Gothic','Avenir Next',Avenir,'Segoe UI',Verdana,sans-serif";
const TITULO = "'Raleway','Century Gothic','Avenir Next',Avenir,'Segoe UI',Verdana,sans-serif";
function moldura(conteudo: string) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700&family=Raleway:wght@500;600&display=swap" rel="stylesheet"></head>
  <body style="margin:0;background:#F7F3EE;font-family:${FONTE};color:#1A1A1A;font-size:15px;line-height:1.55">
  <div style="max-width:600px;margin:0 auto;padding:24px 16px;font-family:${FONTE};color:#1A1A1A;font-size:15px;line-height:1.55">
    <div style="padding:8px 0 18px;border-bottom:2px solid #C8895C;margin-bottom:22px">
      <a href="https://polimatagrc.com.br"><img src="https://polimatagrc.com.br/polimata-logo-horizontal.png" width="180" alt="Polímata Consultoria em GRC" style="display:block;border:0;width:180px;height:auto"></a>
    </div>
    ${conteudo}
    <div style="border-top:1px solid #E3DDD4;margin-top:28px;padding-top:14px;font-size:12px;color:#5A5A5A">
      Polímata Consultoria em GRC · <a href="https://polimatagrc.com.br" style="color:#A66F44">polimatagrc.com.br</a> · <a href="https://polimatagrc.com.br/diagnostico/privacidade.html" style="color:#A66F44">Aviso de privacidade</a>
    </div>
  </div></body></html>`;
}

const esc = (t: unknown) =>
  String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

type Anexo = { filename: string; content: string; content_id?: string };

async function enviar(para: string[], assunto: string, html: string, texto: string, anexos: Anexo[] = []) {
  const chave = Deno.env.get("RESEND_API_KEY");
  if (!chave) { console.error("diagnostico-email: RESEND_API_KEY ausente"); return false; }
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: REMETENTE, to: para, reply_to: RESPONDER_PARA, subject: assunto, html, text: texto, ...(anexos.length ? { attachments: anexos } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error("diagnostico-email: Resend respondeu", r.status);
    return r.ok;
  } catch (e) {
    console.error("diagnostico-email:", (e as Error).message);
    return false;
  }
}

// Medidor fino: barra dividida nos 5 estágios, preenchida até a aderência, com o estágio atual em destaque.
// Avançado fica tracejado (só com verificação independente).
const ESTAGIOS: [string, number][] = [["Embrionário", 0], ["Inicial", 20], ["Intermediário", 40], ["Sólido", 60], ["Avançado", 80]];
function medidor(indice: number, atual: string) {
  const v = Math.max(0, Math.min(100, Number(indice) || 0));
  const barras = ESTAGIOS.map(([n, ini], i) => {
    const pad = `padding:0 ${i < 4 ? 3 : 0}px 0 0`;
    if (n === "Avançado") return `<td style="width:20%;${pad}"><div style="height:6px;border:1px dashed #3A5675;border-radius:4px;box-sizing:border-box"></div></td>`;
    const pct = Math.max(0, Math.min(100, ((v - ini) / 20) * 100));
    return `<td style="width:20%;${pad}"><div style="height:6px;background:#1F4068;border-radius:4px;overflow:hidden"><div style="height:6px;width:${Math.round(pct)}%;background:#C8895C;border-radius:4px"></div></div></td>`;
  }).join("");
  const rotulos = ESTAGIOS.map(([n, ini], i) => {
    const on = n === atual;
    const faixa = n === "Avançado" ? "verificado" : `${ini}–${ini + 19}%`;
    return `<td style="width:20%;padding-top:5px;font-size:9px;line-height:1.3;letter-spacing:-0.2px;color:${on ? "#C8895C" : "#7F93A8"};${on ? "font-weight:bold;" : ""}">${n}<br><span style="font-weight:normal">${faixa}</span></td>`;
  }).join("");
  return `<table role="presentation" style="width:100%;border-collapse:collapse;table-layout:fixed;margin-top:14px"><tr>${barras}</tr><tr>${rotulos}</tr></table>`;
}

// Resultado para quem respondeu
export async function emailResultado(perfil: Record<string, any>, res: any) {
  const nome = String(perfil.nome ?? "").trim().split(/\s+/)[0];
  const barras = res.dimensoes.map((d: any) => `
    <tr>
      <td style="padding:6px 8px 6px 0;font-size:14px;color:#0A2540">${esc(d.nome)}${d.separada ? " *" : ""}${d.descricao ? `<div style="font-size:11px;color:#5A5A5A;line-height:1.3;margin-top:2px">${esc(d.descricao)}</div>` : ""}</td>
      <td style="padding:6px 0;width:45%">
        <div style="background:#EFE7DC;border-radius:6px;height:10px;width:100%">
          <div style="background:#15365A;border-radius:6px;height:10px;width:${Number(d.indice) || 0}%"></div>
        </div>
      </td>
      <td style="padding:6px 0 6px 8px;font-size:13px;color:#5A5A5A;text-align:right">${Number(d.indice) || 0}%</td>
    </tr>`).join("");
  const prioridades = res.prioridades.map((p: any) =>
    `<li style="margin-bottom:10px"><strong>${esc(p.titulo)}</strong> <span style="color:#5A5A5A">· ${esc(p.dimensao)}</span><br><span style="color:#15365A">${esc(p.porque)}</span></li>`).join("");
  const temFamilia = res.dimensoes.some((d: any) => d.separada);
  // Radar como imagem embutida (cid); se não for possível gerar, o e-mail segue só com as barras
  const radar = await radarPngBase64(res.dimensoes.filter((d: any) => !d.separada));
  const imgRadar = radar
    ? `<div style="background:#fff;border:1px solid #E3DDD4;border-radius:12px;padding:8px;margin:0 0 14px;text-align:center"><img src="cid:radar-diagnostico" width="460" alt="Gráfico radar da aderência por dimensão" style="display:block;width:100%;max-width:460px;height:auto;margin:0 auto;border:0"></div>`
    : "";

  const html = moldura(`
    <h1 style="font-family:${TITULO};font-weight:500;font-size:24px;color:#0A2540;margin:0 0 16px">Resultado do autodiagnóstico de governança</h1>
    <p style="margin:0 0 12px">Olá, ${esc(nome)}!</p>
    <p style="margin:0 0 12px">Agradecemos por responder ao diagnóstico da <strong>${esc(perfil.empresa)}</strong>.</p>
    <p style="margin:0 0 12px">Segue o resultado:</p>
    <div style="background:#0A2540;color:#fff;border-radius:12px;padding:16px 18px;margin:16px 0 6px">
      <table role="presentation" style="width:100%;border-collapse:collapse"><tr>
        <td style="vertical-align:bottom;padding-right:14px;white-space:nowrap">
          <div style="font-family:${TITULO};font-size:34px;font-weight:600;color:#C8895C;line-height:1">${Number(res.indice)}%</div>
          <div style="font-size:11px;color:#D9E2EC;margin-top:3px">de aderência</div>
        </td>
        <td style="vertical-align:bottom;border-left:1px solid #2C4A6E;padding-left:14px;width:100%">
          <div style="font-size:10px;letter-spacing:1px;color:#C8895C;font-weight:bold">ESTÁGIO</div>
          <div style="font-family:${TITULO};font-size:22px;font-weight:600;line-height:1.15">${esc(res.estagio.nome)}</div>
        </td>
      </tr></table>
      <div style="color:#D9E2EC;font-size:13px;line-height:1.45;margin-top:10px">${esc(res.estagio.leitura)}</div>
      ${medidor(res.indice, res.estagio.nome)}
    </div>
    <p style="font-size:11px;color:#8A8A8A;margin:0 0 12px">O estágio Avançado requer verificação independente das práticas e, por isso, não se aplica à autoavaliação. Estágios baseados no IBGC, faixas da Polímata.</p>
    ${res.opacidade ? `<p style="background:#FBF4EE;border-left:4px solid #C8895C;padding:10px 12px">Muitas respostas foram "Não sei". A falta de visibilidade sobre as próprias práticas já é, em si, um achado de governança.</p>` : ""}
    <h2 style="font-family:${TITULO};font-weight:600;font-size:18px;color:#0A2540;margin:22px 0 8px">Retrato por dimensão</h2>
    ${imgRadar}
    <table role="presentation" style="width:100%;border-collapse:collapse">${barras}</table>
    ${temFamilia ? `<p style="font-size:12px;color:#5A5A5A">* Família Empresária é analisada separadamente e não compõe o índice de aderência geral.</p>` : ""}
    <h2 style="font-family:${TITULO};font-weight:600;font-size:18px;color:#0A2540;margin:22px 0 8px">O que priorizar</h2>
    <ol style="padding-left:20px;margin:0">${prioridades || "<li>De acordo com as respostas, todas as práticas esperadas para o momento da empresa estão atendidas.</li>"}</ol>
    ${(res.ajuda || []).length ? `<h2 style="font-family:${TITULO};font-weight:600;font-size:18px;color:#0A2540;margin:22px 0 8px">Como a Polímata pode ajudar</h2>` + res.ajuda.map((a: any) => `
    <div style="background:#fff;border:1px solid #E3DDD4;border-left:4px solid #C8895C;border-radius:8px;padding:14px;margin:0 0 10px">
      <strong style="color:#0A2540">${esc(a.nome)}</strong>
      <div style="font-size:14px;margin:4px 0 6px">${esc(a.descricao)}</div>
      <div style="font-size:12px;color:#5A5A5A">Práticas relacionadas: ${esc(a.praticas.join(" · "))}</div>
    </div>`).join("") : ""}
    <div style="background:#fff;border:1px solid #E3DDD4;border-radius:12px;padding:18px;margin:24px 0">
      <strong style="color:#0A2540">Próximo passo: a conversa de devolutiva</strong>
      <p style="margin:6px 0 14px">Em 30 minutos, apresentamos a leitura completa do diagnóstico e as prioridades recomendadas, sem compromisso.</p>
      <a href="${WHATSAPP}" style="background:#C8895C;color:#fff;text-decoration:none;padding:10px 20px;border-radius:999px;font-weight:bold">Agendar a devolutiva</a>
      <p style="font-size:13px;color:#5A5A5A;margin:14px 0 0">Se preferir, responda a este e-mail.</p>
    </div>
    <p style="font-size:12px;color:#5A5A5A">Este diagnóstico é um ponto de partida, e não um laudo: baseia-se apenas nas respostas informadas e serve para orientar a conversa sobre governança, sem atestar a situação da empresa.</p>
  `);

  const texto = [
    `Olá, ${nome}!`, "",
    `Agradecemos por responder ao diagnóstico da ${perfil.empresa}.`, "",
    "Segue o resultado:", "",
    `Aderência às práticas de governança: ${res.indice}% · Estágio: ${res.estagio.nome}. ${res.estagio.leitura}`,
    "", "Retrato por dimensão:",
    ...res.dimensoes.map((d: any) => `- ${d.nome}: ${d.indice}%`),
    "", "O que priorizar:",
    ...res.prioridades.map((p: any, i: number) => `${i + 1}. ${p.titulo} (${p.dimensao}): ${p.porque}`),
    "", "Como a Polímata pode ajudar:",
    ...(res.ajuda || []).map((a: any) => `- ${a.nome}: ${a.descricao}`),
    "", `Agende a devolutiva: ${WHATSAPP} ou responda a este e-mail.`,
    "", "Este diagnóstico é um ponto de partida, e não um laudo: baseia-se apenas nas respostas informadas.",
  ].join("\n");

  return enviar([String(perfil.email)], `Resultado do diagnóstico de governança · ${String(perfil.empresa)}`, html, texto,
    radar ? [{ filename: "radar-diagnostico.png", content: radar, content_id: "radar-diagnostico" }] : []);
}

// Aviso interno para a Polímata (sem respostas detalhadas: elas ficam na área restrita)
export async function emailAvisoInterno(destinos: string[], perfil: Record<string, any>, rel: any) {
  if (!destinos.length) return false;
  const html = moldura(`
    <h1 style="font-family:${TITULO};font-weight:500;font-size:22px;color:#0A2540;margin:0 0 14px">Novo diagnóstico recebido</h1>
    <p style="margin:0 0 6px"><strong style="color:#0A2540">${esc(perfil.empresa)}</strong> · ${esc(perfil.cidade_uf)}</p>
    <p style="margin:0 0 20px">Estágio <strong>${esc(rel.nivel)}</strong> · aderência ${Number(rel.geral_pct)}% · ${Number(rel.alertas?.length ?? 0)} alerta(s)</p>
    <p><a href="${AREA_RESTRITA}" style="background:#C8895C;color:#fff;text-decoration:none;padding:10px 20px;border-radius:999px;font-weight:bold">Abrir a área restrita</a></p>
  `);
  const texto = `Novo diagnóstico recebido: ${perfil.empresa} (${perfil.cidade_uf}). Estágio ${rel.nivel}, aderência ${rel.geral_pct}%, ${rel.alertas?.length ?? 0} alerta(s). Área restrita: ${AREA_RESTRITA}`;
  return enviar(destinos, `Novo diagnóstico: ${String(perfil.empresa)}`, html, texto);
}

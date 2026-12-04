// E-mail de convite do diagnóstico, enviado pelo Resend (chave no segredo RESEND_API_KEY).

const REMETENTE = "Juliana · Polímata GRC <diagnostico@polimatagrc.com.br>";
const RESPONDER_PARA = "contato@polimatagrc.com.br";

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

export async function emailConvite(d: { email: string; nome: string | null; empresa: string | null; link: string; expira_em: Date }) {
  const chave = Deno.env.get("RESEND_API_KEY");
  if (!chave) { console.error("diagnostico-convite: RESEND_API_KEY ausente"); return false; }

  const primeiro = (d.nome ?? "").trim().split(/\s+/)[0];
  const ola = primeiro ? `Olá, ${primeiro}!` : "Olá!";
  const validade = new Date(d.expira_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

  const html = moldura(`
    <h1 style="font-family:${TITULO};font-weight:500;font-size:24px;color:#0A2540;margin:0 0 16px">Diagnóstico de Governança</h1>
    <p>${esc(ola)}</p>
    <p>Convidamos você a responder ao <strong>Diagnóstico de Governança</strong> da Polímata: um retrato da governança da sua empresa, calibrado ao porte, ao momento do negócio e à composição societária.</p>
    <p>O preenchimento leva cerca de 10 minutos. O resultado aparece na hora e você também o recebe por e-mail.</p>
    <p style="margin:24px 0"><a href="${esc(d.link)}" style="background:#C8895C;color:#fff;text-decoration:none;padding:12px 24px;border-radius:999px;font-weight:bold">Responder o diagnóstico</a></p>
    <p style="font-size:13px;color:#5A5A5A">O link é pessoal, vale até ${esc(validade)} e só aceita respostas de <span style="white-space:nowrap">${esc(d.email)}</span>.</p>
    <p>Em caso de dúvidas, basta responder a este e-mail.</p>
    <p style="margin-top:24px">Juliana Carolino<br><span style="color:#5A5A5A">Polímata Consultoria em GRC</span></p>
    <p style="font-size:12px;color:#5A5A5A;margin-top:24px;text-align:center">Se o botão não funcionar, copie este endereço no navegador:<br><span style="word-break:break-all">${esc(d.link)}</span></p>
  `);

  const texto = [
    ola, "",
    `Convidamos você a responder ao Diagnóstico de Governança da Polímata: um retrato da governança da sua empresa, calibrado ao porte, ao momento do negócio e à composição societária.`,
    "O preenchimento leva cerca de 10 minutos. O resultado aparece na hora e você também o recebe por e-mail.", "",
    `Responder o diagnóstico: ${d.link}`, "",
    `O link é pessoal, vale até ${validade} e só aceita respostas de ${d.email}.`,
    "Em caso de dúvidas, basta responder a este e-mail.", "",
    "Juliana Carolino", "Polímata Consultoria em GRC",
  ].join("\n");

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: REMETENTE, to: [d.email], reply_to: RESPONDER_PARA,
        subject: "Convite: Diagnóstico de Governança", html, text: texto,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error("diagnostico-convite: Resend respondeu", r.status);
    return r.ok;
  } catch (e) {
    console.error("diagnostico-convite:", (e as Error).message);
    return false;
  }
}

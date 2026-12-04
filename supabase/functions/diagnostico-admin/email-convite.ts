// E-mail de convite do diagnóstico, enviado pelo Resend (chave no segredo RESEND_API_KEY).

const REMETENTE = "Juliana · Polímata GRC <diagnostico@polimatagrc.com.br>";
const RESPONDER_PARA = "contato@polimatagrc.com.br";

const esc = (t: unknown) =>
  String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export async function emailConvite(d: { email: string; nome: string | null; empresa: string | null; link: string; expira_em: Date }) {
  const chave = Deno.env.get("RESEND_API_KEY");
  if (!chave) { console.error("diagnostico-convite: RESEND_API_KEY ausente"); return false; }

  const primeiro = (d.nome ?? "").trim().split(/\s+/)[0];
  const ola = primeiro ? `Olá, ${primeiro}!` : "Olá!";
  const daEmpresa = d.empresa ? ` da ${d.empresa}` : " da sua empresa";
  const validade = new Date(d.expira_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

  const html = `<!doctype html><html><body style="margin:0;background:#F7F3EE;font-family:Arial,Helvetica,sans-serif;color:#1A1A1A">
  <div style="max-width:600px;margin:0 auto;padding:24px 16px">
    <p style="font-size:12px;letter-spacing:2px;color:#A66F44;font-weight:bold;margin:0 0 6px">POLÍMATA CONSULTORIA EM GRC</p>
    <h1 style="font-size:22px;color:#0A2540;margin:0 0 16px">Diagnóstico de Governança</h1>
    <p>${esc(ola)}</p>
    <p>Convidamos você a responder o <strong>Diagnóstico de Governança</strong>${esc(daEmpresa)}: um retrato da governança da empresa, calibrado ao porte, ao momento do negócio e à composição societária.</p>
    <p>Leva cerca de 10 minutos. O resultado aparece na hora e você também o recebe por e-mail.</p>
    <p style="margin:24px 0"><a href="${esc(d.link)}" style="background:#C8895C;color:#fff;text-decoration:none;padding:12px 24px;border-radius:999px;font-weight:bold">Responder o diagnóstico</a></p>
    <p style="font-size:13px;color:#5A5A5A">O link é pessoal, vale até ${esc(validade)} e só aceita respostas deste e-mail (${esc(d.email)}).</p>
    <p>Ficou com alguma dúvida? É só responder este e-mail.</p>
    <p style="margin-top:24px">Juliana<br><span style="color:#5A5A5A">Polímata Consultoria em GRC</span></p>
    <p style="font-size:12px;color:#5A5A5A;margin-top:24px">Se o botão não funcionar, copie este endereço no navegador:<br><span style="word-break:break-all">${esc(d.link)}</span></p>
    <p style="font-size:12px;color:#5A5A5A"><a href="https://polimatagrc.com.br/diagnostico/privacidade.html" style="color:#A66F44">Aviso de privacidade</a></p>
  </div></body></html>`;

  const texto = [
    ola, "",
    `Convidamos você a responder o Diagnóstico de Governança${daEmpresa}: um retrato da governança da empresa, calibrado ao porte, ao momento do negócio e à composição societária.`,
    "Leva cerca de 10 minutos. O resultado aparece na hora e você também o recebe por e-mail.", "",
    `Responder o diagnóstico: ${d.link}`, "",
    `O link é pessoal, vale até ${validade} e só aceita respostas deste e-mail (${d.email}).`,
    "Ficou com alguma dúvida? É só responder este e-mail.", "",
    "Juliana", "Polímata Consultoria em GRC",
  ].join("\n");

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: REMETENTE, to: [d.email], reply_to: RESPONDER_PARA,
        subject: `Convite: Diagnóstico de Governança${d.empresa ? " · " + d.empresa : ""}`, html, text: texto,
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

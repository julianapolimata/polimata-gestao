// Gráfico radar do resultado como imagem PNG, para o e-mail
// (leitores de e-mail não exibem SVG). Mesmo desenho da tela do diagnóstico.

const WASM = "https://cdn.jsdelivr.net/npm/@resvg/resvg-wasm@2.6.2/index_bg.wasm";
// Montserrat Medium (SIL Open Font License), a fonte do site
const FONTE = "https://cdn.jsdelivr.net/npm/@expo-google-fonts/montserrat@0.2.3/Montserrat_500Medium.ttf";
let pronto: Promise<any> | null = null; // carrega o gerador só quando precisa (falha não derruba a função)

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

export function radarSvg(dims: { nome: string; indice: number }[]) {
  const L = 360, cx = L / 2, cy = L / 2, R = 118, n = dims.length;
  const ponto = (i: number, f: number) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f]; };
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const partes: string[] = [];
  for (const f of [0.25, 0.5, 0.75, 1]) {
    partes.push(`<polygon points="${dims.map((_, i) => ponto(i, f).map(r1).join(",")).join(" ")}" fill="none" stroke="#E3DDD4" stroke-width="${f === 1 ? 1.5 : 1}"/>`);
  }
  dims.forEach((_, i) => { const p = ponto(i, 1); partes.push(`<line x1="${cx}" y1="${cy}" x2="${r1(p[0])}" y2="${r1(p[1])}" stroke="#E3DDD4"/>`); });
  const area = dims.map((d, i) => ponto(i, Math.max(d.indice, 2) / 100).map(r1).join(",")).join(" ");
  partes.push(`<polygon points="${area}" fill="#15365A" fill-opacity="0.18" stroke="#15365A" stroke-width="2" stroke-linejoin="round"/>`);
  dims.forEach((d, i) => {
    const p = ponto(i, Math.max(d.indice, 2) / 100);
    partes.push(`<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="3.5" fill="#C8895C"/>`);
    const q = ponto(i, 1.22);
    const anc = Math.abs(q[0] - cx) < 8 ? "middle" : (q[0] > cx ? "start" : "end");
    let l1 = "", l2 = "";
    for (const w of d.nome.split(" ")) { if ((l1 + " " + w).trim().length <= 14 && !l2) l1 = (l1 + " " + w).trim(); else l2 = (l2 + " " + w).trim(); }
    const y0 = q[1] + (l2 ? -8 : 0);
    const linhas = [l1, l2].filter(Boolean);
    const x = r1(q[0]);
    linhas.forEach((t, j) => partes.push(`<text x="${x}" y="${r1(y0 + j * 15)}" text-anchor="${anc}" font-size="13" fill="#0A2540" font-family="Montserrat">${esc(t)}</text>`));
    partes.push(`<text x="${x}" y="${r1(y0 + linhas.length * 15)}" text-anchor="${anc}" font-size="13" fill="#A66F44" font-family="Montserrat">${Number(d.indice)}%</text>`);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-70 -14 ${L + 140} ${L + 28}" width="${L + 140}" height="${L + 28}"><rect x="-70" y="-14" width="${L + 140}" height="${L + 28}" fill="#FFFFFF"/>${partes.join("")}</svg>`;
}

// Devolve o PNG em base64, ou null se algo falhar (o e-mail segue só com as barras).
export async function radarPngBase64(dims: { nome: string; indice: number }[]) {
  try {
    if (!pronto) {
      pronto = import("npm:@resvg/resvg-wasm@2.6.2")
        .then(async (m) => {
          const [, f] = await Promise.all([
            m.initWasm(fetch(WASM, { signal: AbortSignal.timeout(8000) })),
            fetch(FONTE, { signal: AbortSignal.timeout(8000) }).then((r) => { if (!r.ok) throw new Error("fonte " + r.status); return r.arrayBuffer(); }),
          ]);
          return { Resvg: m.Resvg, fonte: new Uint8Array(f) };
        })
        .catch((e) => { pronto = null; throw e; });
    }
    const { Resvg, fonte } = await pronto;
    const png = new Resvg(radarSvg(dims), {
      fitTo: { mode: "width", value: 920 },
      font: { fontBuffers: [fonte], defaultFontFamily: "Montserrat", loadSystemFonts: false },
    }).render().asPng();
    let bin = "";
    for (let i = 0; i < png.length; i += 0x8000) bin += String.fromCharCode(...png.subarray(i, i + 0x8000));
    return btoa(bin);
  } catch (e) {
    console.error("diagnostico-radar:", (e as Error).message);
    return null;
  }
}

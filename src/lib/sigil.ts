/* Generadores de sigilos: letras, mantra, glifos SVG aleatorios. */

export function normalizar(t: string): string {
  return t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const VOCALES = new Set(["a", "e", "i", "o", "u"]);

/** Método clásico: quitar vocales y letras repetidas. */
export function letrasClasicas(texto: string): string[] {
  const limpio = normalizar(texto).replace(/[^a-z]/g, "");
  const vistas = new Set<string>();
  const letras: string[] = [];
  for (const c of limpio) {
    if (VOCALES.has(c)) continue;
    if (!vistas.has(c)) {
      vistas.add(c);
      letras.push(c);
    }
  }
  return letras;
}

/** Mantra: consonantes únicas alternadas con vocales para hacerlo pronunciable. */
export function generarMantra(texto: string): string {
  const consonantes = letrasClasicas(texto);
  const vocalesOriginales = normalizar(texto).replace(/[^aeiou]/g, "");
  if (consonantes.length === 0) return "";
  let vocales = vocalesOriginales.length > 0 ? vocalesOriginales.split("") : ["a", "e", "i", "o", "u"];
  vocales = [...new Set(vocales)];
  let out = "";
  for (let i = 0; i < consonantes.length; i++) {
    out += consonantes[i];
    if (i < consonantes.length - 1) out += vocales[i % vocales.length];
  }
  return out.toUpperCase();
}

const NEGAIONES = ["no ", "nunca", "sin ", " jamás", " jams", " dejo de", " dejes de", " dejar de", " quiero dejar"];

/** Detección naive de negaciones en la intención. */
export function detectarNegaciones(texto: string): string[] {
  const t = " " + normalizar(texto) + " ";
  return NEGAIONES.filter((n) => t.includes(n)).map((n) => n.trim());
}

/** Sugerencia automática: composición aleatoria de las letras como glifo SVG. */
export function glifoAleatorio(letras: string[], tamaño = 240, semilla = Math.random()): string {
  if (letras.length === 0) return "";
  let s = semilla;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const centro = tamaño / 2;
  const partes: string[] = [];
  letras.forEach((l, i) => {
    const rot = (rnd() - 0.5) * 160;
    const esc = 1.1 + rnd() * 1.6;
    const dx = (rnd() - 0.5) * tamaño * 0.3;
    const dy = (rnd() - 0.5) * tamaño * 0.3;
    const op = 0.5 + rnd() * 0.5;
    partes.push(
      `<text x="${centro + dx}" y="${centro + dy}" transform="rotate(${rot.toFixed(1)} ${centro + dx} ${centro + dy})" font-size="${(tamaño * 0.42 * esc).toFixed(0)}" font-family="Cormorant Garamond, serif" font-weight="600" text-anchor="middle" dominant-baseline="central" fill="none" stroke="#d4a851" stroke-width="${(1.2 + rnd() * 1.4).toFixed(1)}" opacity="${op.toFixed(2)}">${l.toUpperCase()}</text>`
    );
    if (i % 3 === 2) {
      const r = 12 + rnd() * tamaño * 0.16;
      partes.push(
        `<circle cx="${(centro + (rnd() - 0.5) * tamaño * 0.5).toFixed(0)}" cy="${(centro + (rnd() - 0.5) * tamaño * 0.5).toFixed(0)}" r="${r.toFixed(0)}" fill="none" stroke="#d4a851" stroke-width="1" opacity="0.55"/>`
      );
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tamaño} ${tamaño}">${partes.join("")}</svg>`;
}

export function svgDataURL(svg: string): string {
  return "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
}

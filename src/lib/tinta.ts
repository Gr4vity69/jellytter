/* Motor de tinta: render parametrizable de trazos de sigilo. */

export interface PuntoTinta {
  x: number;
  y: number;
  /** distancia del evento anterior: determina el ancho (lento = espeso) */
  d: number;
}

export interface PuntoSimple {
  x: number;
  y: number;
}

export type Trazo =
  | { tipo: "tinta"; puntos: PuntoTinta[] }
  | { tipo: "goma"; puntos: PuntoSimple[] }
  | { tipo: "forma"; nodos: PuntoSimple[]; cerrada: boolean };

export interface ParamsTinta {
  color: string;
  grosor: number;
  irreg: number;
  gotas: number;
}

export const PARAMS_DEFAULT: ParamsTinta = { color: "#a0162a", grosor: 1, irreg: 1, gotas: 1 };

export const clonarTrazos = (t: Trazo[]): Trazo[] => JSON.parse(JSON.stringify(t)) as Trazo[];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function oscurecer(hex: string, f: number): string {
  const n = hex.replace("#", "");
  const full = n.length === 3 ? n.split("").map((c) => c + c).join("") : n;
  const v = parseInt(full, 16);
  const r = clamp(Math.round(((v >> 16) & 255) * f), 0, 255);
  const g = clamp(Math.round(((v >> 8) & 255) * f), 0, 255);
  const b = clamp(Math.round((v & 255) * f), 0, 255);
  return `rgb(${r},${g},${b})`;
}

function circulo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

const anchoBase = (d: number, grosor: number) => clamp(11.5 - d * 0.32, 3, 12) * grosor;

export function dibujarTinta(ctx: CanvasRenderingContext2D, pts: PuntoTinta[], p: ParamsTinta) {
  const nucleo = oscurecer(p.color, 0.42);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const geo = Math.hypot(b.x - a.x, b.y - a.y);
    const wA = anchoBase(a.d, p.grosor);
    const wB = anchoBase(b.d, p.grosor);
    const pasos = Math.max(1, Math.ceil(geo / Math.max(2, wB * 0.4)));
    const nx = geo > 0 ? -(b.y - a.y) / geo : 0;
    const ny = geo > 0 ? (b.x - a.x) / geo : 0;
    for (let k = 1; k <= pasos; k++) {
      const u = k / pasos;
      const off = (Math.random() - 0.5) * 2.4 * p.irreg;
      const x = a.x + (b.x - a.x) * u + nx * off;
      const y = a.y + (b.y - a.y) * u + ny * off;
      const w = wA + (wB - wA) * u;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = p.color;
      circulo(ctx, x, y, w / 2);
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = nucleo;
      circulo(ctx, x, y, w * 0.3);
      if (w > 8.5 && Math.random() < 0.06 * p.gotas) {
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = p.color;
        circulo(ctx, x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 14, (2.5 + Math.random() * 3) * Math.max(0.6, p.grosor * 0.7));
      }
    }
  }
  ctx.globalAlpha = 1;
}

export function dibujarGoma(ctx: CanvasRenderingContext2D, pts: PuntoSimple[]) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (const p of pts) circulo(ctx, p.x, p.y, 30);
  ctx.restore();
}

export function formaAPuntos(t: Extract<Trazo, { tipo: "forma" }>, p: ParamsTinta): PuntoTinta[] {
  const nodos = t.cerrada && t.nodos.length > 2 ? [...t.nodos, t.nodos[0]] : t.nodos;
  const out: PuntoTinta[] = [];
  for (let i = 1; i < nodos.length; i++) {
    const a = nodos[i - 1];
    const b = nodos[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const pasos = Math.max(2, Math.ceil(d / 14));
    for (let k = i === 1 ? 0 : 1; k <= pasos; k++) {
      const u = k / pasos;
      out.push({
        x: a.x + (b.x - a.x) * u + (Math.random() - 0.5) * 2.2 * p.irreg,
        y: a.y + (b.y - a.y) * u + (Math.random() - 0.5) * 2.2 * p.irreg,
        d: 20,
      });
    }
  }
  return out;
}

export function dibujarEscena(ctx: CanvasRenderingContext2D, trazos: Trazo[], p: ParamsTinta) {
  for (const t of trazos) {
    if (t.tipo === "goma") dibujarGoma(ctx, t.puntos);
    else if (t.tipo === "forma") dibujarTinta(ctx, formaAPuntos(t, p), p);
    else dibujarTinta(ctx, t.puntos, p);
  }
}

export function renderSigilo(trazos: Trazo[], p: ParamsTinta, lado = 960): string {
  const c = document.createElement("canvas");
  c.width = lado;
  c.height = lado;
  const ctx = c.getContext("2d")!;
  dibujarEscena(ctx, trazos, p);
  return c.toDataURL("image/png");
}

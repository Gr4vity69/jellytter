import { useEffect, useRef, useState } from "react";

/* Micro-editor de sigilos: tinta irregular, goma, y formas con pivotes. */

export type Herramienta = "lapiz" | "goma" | "forma";

interface Punto {
  x: number;
  y: number;
  w: number;
}

type Trazo =
  | { tipo: "tinta"; puntos: Punto[] }
  | { tipo: "goma"; puntos: Punto[] }
  | { tipo: "forma"; nodos: Punto[]; cerrada: boolean };

const LADO = 960;
const TINTA = "#a0162a";
const TINTA_OSURA = "#4f0a16";

function circulo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function dibujarTinta(ctx: CanvasRenderingContext2D, pts: Punto[]) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const pasos = Math.max(1, Math.ceil(d / Math.max(2, b.w * 0.4)));
    for (let k = 1; k <= pasos; k++) {
      const u = k / pasos;
      const x = a.x + (b.x - a.x) * u;
      const y = a.y + (b.y - a.y) * u;
      const w = a.w + (b.w - a.w) * u;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = TINTA;
      circulo(ctx, x, y, w / 2);
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = TINTA_OSURA;
      circulo(ctx, x, y, w * 0.3);
    }
  }
  ctx.globalAlpha = 1;
}

function dibujarGoma(ctx: CanvasRenderingContext2D, pts: Punto[]) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (const p of pts) circulo(ctx, p.x, p.y, 30);
  ctx.restore();
}

/* Un trazo de forma se re-renderiza como tinta: segmentos subdivididos con vaivén. */
function formaAPuntos(t: Extract<Trazo, { tipo: "forma" }>): Punto[] {
  const nodos = t.cerrada && t.nodos.length > 2 ? [...t.nodos, t.nodos[0]] : t.nodos;
  const out: Punto[] = [];
  for (let i = 1; i < nodos.length; i++) {
    const a = nodos[i - 1];
    const b = nodos[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const pasos = Math.max(2, Math.ceil(d / 14));
    for (let k = i === 1 ? 0 : 1; k <= pasos; k++) {
      const u = k / pasos;
      out.push({
        x: a.x + (b.x - a.x) * u + (Math.random() - 0.5) * 2.2,
        y: a.y + (b.y - a.y) * u + (Math.random() - 0.5) * 2.2,
        w: 4.2 + Math.random() * 2,
      });
    }
  }
  return out;
}

/* Ramer-Douglas-Peucker: simplificar un trazo libre a pocos nodos. */
function rdp(pts: Punto[], eps: number): Punto[] {
  if (pts.length < 3) return pts.map((p) => ({ ...p, w: 5 }));
  const keep = new Array(pts.length).fill(false);
  keep[0] = keep[pts.length - 1] = true;
  const pila: [number, number][] = [[0, pts.length - 1]];
  while (pila.length) {
    const [i, j] = pila.pop()!;
    const a = pts[i];
    const b = pts[j];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    let maxD = 0;
    let idx = -1;
    for (let k = i + 1; k < j; k++) {
      const p = pts[k];
      let d: number;
      if (l2 === 0) d = Math.hypot(p.x - a.x, p.y - a.y);
      else {
        let u = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2;
        u = Math.max(0, Math.min(1, u));
        d = Math.hypot(p.x - (a.x + u * dx), p.y - (a.y + u * dy));
      }
      if (d > maxD) {
        maxD = d;
        idx = k;
      }
    }
    if (maxD > eps && idx > 0) {
      keep[idx] = true;
      pila.push([i, idx], [idx, j]);
    }
  }
  return pts.filter((_, k) => keep[k]).map((p) => ({ ...p, w: 5 }));
}

const clonar = (t: Trazo[]) => JSON.parse(JSON.stringify(t)) as Trazo[];

export default function InkEditor({
  fondoLetras,
  fondoSvg,
  onChange,
}: {
  fondoLetras?: string[];
  fondoSvg?: string | null;
  onChange?: (dataURL: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [trazos, setTrazos] = useState<Trazo[]>([]);
  const [tool, setTool] = useState<Herramienta>("lapiz");
  const [formaAbierta, setFormaAbierta] = useState<number | null>(null);
  const trazosRef = useRef(trazos);
  trazosRef.current = trazos;
  const histRef = useRef<Trazo[][]>([]);
  const enCurso = useRef<Trazo | null>(null);
  const arrastre = useRef<{ ti: number; ni: number } | null>(null);
  const ultimo = useRef<{ x: number; y: number } | null>(null);

  const dibujarTodo = () => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, LADO, LADO);
    for (const t of trazosRef.current) {
      if (t.tipo === "goma") dibujarGoma(ctx, t.puntos);
      else if (t.tipo === "forma") dibujarTinta(ctx, formaAPuntos(t));
      else dibujarTinta(ctx, t.puntos);
    }
    if (enCurso.current && enCurso.current.tipo !== "forma") {
      const t = enCurso.current;
      if (t.tipo === "goma") dibujarGoma(ctx, t.puntos);
      else dibujarTinta(ctx, t.puntos);
    }
  };

  useEffect(() => {
    dibujarTodo();
  }, [trazos]);

  const emitir = () => {
    const c = canvasRef.current;
    if (c) onChange?.(c.toDataURL("image/png"));
  };

  const snapshot = () => {
    histRef.current.push(clonar(trazosRef.current));
    if (histRef.current.length > 40) histRef.current.shift();
  };

  const coords = (e: React.PointerEvent): { x: number; y: number } => {
    const r = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * LADO,
      y: ((e.clientY - r.top) / r.height) * LADO,
    };
  };

  const hitNodo = (p: { x: number; y: number }): { ti: number; ni: number } | null => {
    for (let ti = trazosRef.current.length - 1; ti >= 0; ti--) {
      const t = trazosRef.current[ti];
      if (t.tipo !== "forma") continue;
      for (let ni = 0; ni < t.nodos.length; ni++) {
        if (Math.hypot(t.nodos[ni].x - p.x, t.nodos[ni].y - p.y) < 20) return { ti, ni };
      }
    }
    return null;
  };

  const onDown = (e: React.PointerEvent) => {
    const p = coords(e);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    if (tool === "forma") {
      const hit = hitNodo(p);
      if (hit) {
        snapshot();
        arrastre.current = hit;
      } else {
        snapshot();
        let ti = formaAbierta;
        if (ti === null || !trazosRef.current[ti] || trazosRef.current[ti].tipo !== "forma") {
          setTrazos((ts) => [...ts, { tipo: "forma", nodos: [], cerrada: false }]);
          ti = trazosRef.current.length;
          setFormaAbierta(ti);
        }
        setTrazos((ts) => {
          const copia = clonar(ts);
          const f = copia[ti];
          if (f.tipo === "forma") f.nodos.push({ ...p, w: 5 });
          return copia;
        });
      }
    } else {
      snapshot();
      const base = tool === "goma" ? 30 : 9;
      enCurso.current =
        tool === "goma"
          ? { tipo: "goma", puntos: [{ ...p, w: base }] }
          : { tipo: "tinta", puntos: [{ ...p, w: base }] };
      ultimo.current = p;
      dibujarTodo();
    }
  };

  const onMove = (e: React.PointerEvent) => {
    if (arrastre.current) {
      const p = coords(e);
      const { ti, ni } = arrastre.current;
      setTrazos((ts) => {
        const copia = clonar(ts);
        const f = copia[ti];
        if (f.tipo === "forma") f.nodos[ni] = { ...p, w: 5 };
        return copia;
      });
      return;
    }
    if (!enCurso.current || !ultimo.current) return;
    const actual = enCurso.current;
    if (actual.tipo === "forma") return;
    const p0 = ultimo.current;
    const p = coords(e);
    const d = Math.hypot(p.x - p0.x, p.y - p0.y);
    if (d < 1.5) return;
    const esTinta = actual.tipo === "tinta";
    const w = esTinta ? Math.max(3, Math.min(12, 11.5 - d * 0.32)) : 30;
    const nx = -(p.y - p0.y) / d;
    const ny = (p.x - p0.x) / d;
    const off = esTinta ? (Math.random() - 0.5) * 2.4 : 0;
    const punto = { x: p.x + nx * off, y: p.y + ny * off, w };
    actual.puntos.push(punto);
    if (esTinta && w > 8.5 && Math.random() < 0.06) {
      actual.puntos.push({
        x: punto.x + (Math.random() - 0.5) * 12,
        y: punto.y + (Math.random() - 0.5) * 12,
        w: 2.5 + Math.random() * 3,
      });
    }
    ultimo.current = p;
    dibujarTodo();
  };

  const onUp = () => {
    if (arrastre.current) {
      arrastre.current = null;
      emitir();
      return;
    }
    if (enCurso.current) {
      const t = enCurso.current;
      enCurso.current = null;
      setTrazos((ts) => [...ts, t]);
      emitir();
    }
  };

  const onDobleClick = (e: React.MouseEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    const p = {
      x: ((e.clientX - r.left) / r.width) * LADO,
      y: ((e.clientY - r.top) / r.height) * LADO,
    };
    const hit = hitNodo(p);
    if (!hit) return;
    snapshot();
    setTrazos((ts) => {
      const copia = clonar(ts);
      const f = copia[hit.ti];
      if (f.tipo === "forma") {
        f.nodos.splice(hit.ni, 1);
        if (f.nodos.length === 0) copia.splice(hit.ti, 1);
      }
      return copia;
    });
    emitir();
  };

  const deshacer = () => {
    const previo = histRef.current.pop();
    if (previo) setTrazos(previo);
    setFormaAbierta(null);
    setTimeout(emitir, 0);
  };

  const simplificar = () => {
    let idx = -1;
    for (let i = trazosRef.current.length - 1; i >= 0; i--) {
      if (trazosRef.current[i].tipo === "tinta") {
        idx = i;
        break;
      }
    }
    if (idx < 0) return;
    snapshot();
    const trazo = trazosRef.current[idx] as Extract<Trazo, { tipo: "tinta" }>;
    const nodos = rdp(trazo.puntos, 14);
    setTrazos((ts) => {
      const copia = clonar(ts);
      copia.splice(idx, 1, { tipo: "forma", nodos, cerrada: false });
      return copia;
    });
    setFormaAbierta(idx);
    setTimeout(emitir, 0);
  };

  const cerrarForma = () => {
    if (formaAbierta === null) return;
    snapshot();
    setTrazos((ts) => {
      const copia = clonar(ts);
      const f = copia[formaAbierta];
      if (f.tipo === "forma" && f.nodos.length > 2) f.cerrada = true;
      return copia;
    });
    setFormaAbierta(null);
    setTimeout(emitir, 0);
  };

  const limpiar = () => {
    snapshot();
    setTrazos([]);
    setFormaAbierta(null);
    setTimeout(emitir, 0);
  };

  const hayTinta = trazos.some((t) => t.tipo === "tinta");

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2 items-center">
        <button className={`gbtn ${tool === "lapiz" ? "on" : ""}`} onClick={() => setTool("lapiz")}>
          ✒ Tinta
        </button>
        <button className={`gbtn ${tool === "goma" ? "on" : ""}`} onClick={() => setTool("goma")}>
          ⌫ Goma
        </button>
        <button className={`gbtn ${tool === "forma" ? "on" : ""}`} onClick={() => setTool("forma")}>
          ⬡ Forma
        </button>
        <span className="w-px h-6 bg-[#3a0d16] mx-1" />
        <button className="gbtn" onClick={deshacer}>
          ↩ Deshacer
        </button>
        <button className="gbtn" disabled={!hayTinta} onClick={simplificar} title="Convierte el último trazo libre en nodos editables">
          ⤳ Simplificar trazo
        </button>
        <button className="gbtn" disabled={formaAbierta === null} onClick={cerrarForma}>
          ◇ Cerrar forma
        </button>
        <button className="gbtn" onClick={limpiar}>
          ✕ Limpiar
        </button>
      </div>

      {tool === "forma" && (
        <p className="text-xs goth-sub">
          Click suelta un nodo · arrastralo para moverlo · doble click sobre un nodo lo elimina. Los nodos son pivotes:
          pocos nodos = forma simple, como glifo de molde.
        </p>
      )}

      <div className="relative mx-auto w-full" style={{ maxWidth: 480, aspectRatio: "1 / 1" }}>
        <div className="absolute inset-0 rounded border overflow-hidden" style={{ background: "#0b0509", borderColor: "#3a0d16" }}>
          {fondoLetras && fondoLetras.length > 0 && (
            <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-2 p-6 select-none" style={{ opacity: 0.13 }}>
              {fondoLetras.map((l, i) => (
                <span key={i} className="display" style={{ fontSize: "7rem", lineHeight: 1 }}>
                  {l.toUpperCase()}
                </span>
              ))}
            </div>
          )}
          {fondoSvg && (
            <div className="absolute inset-0 select-none" style={{ opacity: 0.22 }} dangerouslySetInnerHTML={{ __html: fondoSvg }} />
          )}
        </div>
        <canvas
          ref={canvasRef}
          width={LADO}
          height={LADO}
          className="absolute inset-0 w-full h-full touch-none cursor-crosshair"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={onUp}
          onDoubleClick={onDobleClick}
        />
        <svg viewBox={`0 0 ${LADO} ${LADO}`} className="absolute inset-0 w-full h-full pointer-events-none">
          {trazos.map((t, ti) =>
            t.tipo === "forma" ? (
              <g key={ti}>
                {t.nodos.map((n, ni) => (
                  <g key={ni}>
                    <circle cx={n.x} cy={n.y} r={13} fill="rgba(179,36,58,0.12)" stroke={formaAbierta === ti ? "#ff6b7d" : "#b3243a"} strokeWidth={2.5} />
                    <circle cx={n.x} cy={n.y} r={3} fill="#b3243a" />
                  </g>
                ))}
              </g>
            ) : null
          )}
        </svg>
      </div>
    </div>
  );
}

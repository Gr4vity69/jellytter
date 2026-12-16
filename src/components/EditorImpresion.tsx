import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PARAMS_DEFAULT, renderSigilo, type ParamsTinta, type Trazo } from "../lib/tinta";

/* Editor de composición de impresión: elementos arrastrables y tiras de opciones. */

const W = 1000;
const H = 1400;

const FUENTES = [
  { id: "cormorant", nombre: "Clásica", css: '"Cormorant Garamond", serif' },
  { id: "pirata", nombre: "Pirata", css: '"Pirata One", system-ui' },
  { id: "fraktur", nombre: "Fraktur", css: '"UnifrakturMaguntia", system-ui' },
  { id: "caveat", nombre: "Manuscrita", css: '"Caveat", cursive' },
  { id: "dancing", nombre: "Cursiva", css: '"Dancing Script", cursive' },
  { id: "mono", nombre: "Mono", css: '"JetBrains Mono", monospace' },
];

const COLORES_TEXTO = ["#c9b8a6", "#f2eef7", "#c22a3d", "#d4a851", "#5eead4", "#141014"];
const COLORES_TINTA = ["#a0162a", "#6e0d1a", "#17121a", "#d4a851", "#d8c9b8", "#5eead4"];
const SIMBOLOS = ["🜏", "❖", "†", "☾", "✠", "⚕", "✧", "☉", " ⇝ ", "⁂"];

interface ElemTexto {
  id: string;
  texto: string;
  fuente: string;
  css: string;
  color: string;
  tam: number;
  x: number;
  y: number;
  z: number;
}

type Seleccion = { tipo: "sigilo" } | { tipo: "texto"; id: string } | null;

const uid = () => Math.random().toString(36).slice(2, 9);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function Slider({
  etiqueta,
  valor,
  min,
  max,
  paso,
  onChange,
  formato,
}: {
  etiqueta: string;
  valor: number;
  min: number;
  max: number;
  paso: number;
  onChange: (v: number) => void;
  formato?: (v: number) => string;
}) {
  return (
    <div className="slider-fila">
      <span className="shrink-0">{etiqueta}</span>
      <input type="range" min={min} max={max} step={paso} value={valor} onChange={(e) => onChange(parseFloat(e.target.value))} />
      <span className="mono">{formato ? formato(valor) : valor.toFixed(1)}</span>
    </div>
  );
}

export default function EditorImpresion({
  trazos,
  mantra,
  nombre,
  textoInicial,
  onChangeArte,
}: {
  trazos: Trazo[];
  mantra: string | null;
  nombre: string;
  textoInicial?: string;
  onChangeArte?: (dataURL: string) => void;
}) {
  const [fondo, setFondo] = useState<"oscuro" | "transparente" | "pergamino">("oscuro");
  const [params, setParams] = useState<ParamsTinta>(PARAMS_DEFAULT);
  const [elems, setElems] = useState<ElemTexto[]>(() =>
    textoInicial
      ? [{ id: uid(), texto: textoInicial, fuente: "cormorant", css: FUENTES[0].css, color: "#c9b8a6", tam: 34, x: W / 2, y: 1230, z: 1 }]
      : []
  );
  const [sel, setSel] = useState<Seleccion>(null);
  const [sigilo, setSigilo] = useState({ x: W / 2, y: 470, escala: 1, z: 0 });
  const previewRef = useRef<HTMLDivElement>(null);
  const [esc, setEsc] = useState(0.35);
  const arrastre = useRef<{ tipo: "sigilo" | "texto"; id: string; dx: number; dy: number } | null>(null);

  const sigiloSrc = useMemo(() => (trazos.length > 0 ? renderSigilo(trazos, params) : null), [trazos, params]);

  useEffect(() => {
    if (sigiloSrc) onChangeArte?.(sigiloSrc);
  }, [sigiloSrc, onChangeArte]);

  useLayoutEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const medir = () => setEsc(el.getBoundingClientRect().width / W);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const aInterno = (e: React.PointerEvent) => {
    const r = previewRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / esc, y: (e.clientY - r.top) / esc };
  };

  const onDownElem = (e: React.PointerEvent, tipo: "sigilo" | "texto", id = "") => {
    e.stopPropagation();
    const p = aInterno(e);
    setSel(tipo === "sigilo" ? { tipo: "sigilo" } : { tipo: "texto", id });
    const ref = tipo === "sigilo" ? sigilo : elems.find((t) => t.id === id);
    if (ref) arrastre.current = { tipo, id, dx: p.x - ref.x, dy: p.y - ref.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onMoveElem = (e: React.PointerEvent) => {
    const a = arrastre.current;
    if (!a) return;
    const p = aInterno(e);
    if (a.tipo === "sigilo") {
      setSigilo((s) => ({ ...s, x: clamp(p.x - a.dx, 40, W - 40), y: clamp(p.y - a.dy, 40, H - 40) }));
    } else {
      setElems((ts) =>
        ts.map((t) => (t.id === a.id ? { ...t, x: clamp(p.x - a.dx, 20, W - 20), y: clamp(p.y - a.dy, 20, H - 20) } : t))
      );
    }
  };

  const onUpElem = () => {
    arrastre.current = null;
  };

  const agregarTexto = (texto: string) => {
    const el: ElemTexto = {
      id: uid(),
      texto,
      fuente: "cormorant",
      css: FUENTES[0].css,
      color: fondo === "pergamino" ? "#3a0d14" : "#c9b8a6",
      tam: 34,
      x: W / 2,
      y: H / 2,
      z: Math.max(sigilo.z, ...elems.map((e) => e.z), 0) + 1,
    };
    setElems((ts) => [...ts, el]);
    setSel({ tipo: "texto", id: el.id });
  };

  const patchElem = (id: string, patch: Partial<ElemTexto>) =>
    setElems((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const selTexto = sel?.tipo === "texto" ? elems.find((t) => t.id === sel.id) : undefined;

  type Capa = { tipo: "sigilo"; z: number } | { tipo: "texto"; z: number; el: ElemTexto };
  const capas = useMemo<Capa[]>(
    () =>
      [{ tipo: "sigilo" as const, z: sigilo.z }, ...elems.map((el) => ({ tipo: "texto" as const, z: el.z, el }))].sort(
        (a, b) => a.z - b.z
      ),
    [elems, sigilo.z]
  );

  const reordenar = (dir: "subir" | "bajar" | "frente" | "fondo") => {
    const plano = capas.map((c) => (c.tipo === "sigilo" ? { tipo: "sigilo" as const, id: "" } : { tipo: "texto" as const, id: c.el.id }));
    const i = plano.findIndex((c) => (sel?.tipo === "sigilo" ? c.tipo === "sigilo" : sel?.tipo === "texto" && c.id === sel.id));
    if (i < 0) return;
    const j =
      dir === "subir" ? Math.min(plano.length - 1, i + 1) : dir === "bajar" ? Math.max(0, i - 1) : dir === "frente" ? plano.length - 1 : 0;
    if (i === j) return;
    const [c] = plano.splice(i, 1);
    plano.splice(j, 0, c);
    plano.forEach((c2, k) => {
      if (c2.tipo === "sigilo") setSigilo((s) => ({ ...s, z: k }));
      else setElems((ts) => ts.map((t) => (t.id === c2.id ? { ...t, z: k } : t)));
    });
  };

  const exportar = async () => {
    await document.fonts.ready;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d")!;
    if (fondo === "oscuro") {
      ctx.fillStyle = "#0a060c";
      ctx.fillRect(0, 0, W, H);
    }
    if (fondo === "pergamino") {
      ctx.fillStyle = "#efe3cb";
      ctx.fillRect(0, 0, W, H);
      const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.15, W / 2, H / 2, H * 0.78);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(70,35,15,0.15)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const capa of capas) {
      if (capa.tipo === "sigilo") {
        if (sigiloSrc) {
          const img = new Image();
          await new Promise<void>((res) => {
            img.onload = () => res();
            img.src = sigiloSrc;
          });
          const dw = 800 * sigilo.escala;
          ctx.drawImage(img, sigilo.x - dw / 2, sigilo.y - dw / 2, dw, dw);
        } else if (mantra) {
          ctx.fillStyle = params.color;
          ctx.font = `600 ${Math.round(110 * sigilo.escala)}px "Cormorant Garamond", serif`;
          ctx.fillText(mantra, sigilo.x, sigilo.y);
        }
      } else {
        const t = capa.el;
        ctx.fillStyle = t.color;
        ctx.font = `${t.tam}px ${t.css}`;
        const lineas = t.texto.split("\n");
        lineas.forEach((l, i) => ctx.fillText(l, t.x, t.y + (i - (lineas.length - 1) / 2) * t.tam * 1.25));
      }
    }
    const a = document.createElement("a");
    a.download = `${nombre.replace(/[^\w\- ]/g, "").trim() || "sigilo"}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  };

  const haySigilo = sigiloSrc !== null || mantra !== null;

  return (
    <div className="grid gap-4">
      <div
        ref={previewRef}
        className="relative mx-auto rounded border overflow-hidden touch-none"
        style={{
          width: "min(100%, 380px)",
          aspectRatio: `${W} / ${H}`,
          background:
            fondo === "oscuro"
              ? "#0a060c"
              : fondo === "pergamino"
                ? "#efe3cb"
                : "repeating-conic-gradient(#7a7488 0% 25%, #948da6 0% 50%) 50% / 24px 24px",
          borderColor: "#3a0d16",
        }}
        onPointerDown={() => setSel(null)}
      >
        {sigiloSrc ? (
          <img
            src={sigiloSrc}
            alt="sigilo"
            draggable={false}
            className="absolute cursor-grab"
            style={{
              left: sigilo.x * esc,
              top: sigilo.y * esc,
              width: 800 * sigilo.escala * esc,
              transform: "translate(-50%,-50%)",
              zIndex: sigilo.z,
              ...(sel?.tipo === "sigilo" ? { outline: "1.5px dashed rgba(179,36,58,.85)", outlineOffset: 4 } : {}),
            }}
            onPointerDown={(e) => onDownElem(e, "sigilo")}
            onPointerMove={onMoveElem}
            onPointerUp={onUpElem}
          />
        ) : mantra ? (
          <div
            className="absolute cursor-grab select-none"
            style={{
              left: sigilo.x * esc,
              top: sigilo.y * esc,
              transform: "translate(-50%,-50%)",
              fontFamily: '"Cormorant Garamond", serif',
              fontWeight: 600,
              fontSize: 110 * sigilo.escala * esc,
              color: params.color,
              zIndex: sigilo.z,
              ...(sel?.tipo === "sigilo" ? { outline: "1.5px dashed rgba(179,36,58,.85)", outlineOffset: 8 } : {}),
            }}
            onPointerDown={(e) => onDownElem(e, "sigilo")}
            onPointerMove={onMoveElem}
            onPointerUp={onUpElem}
          >
            {mantra}
          </div>
        ) : null}

        {elems.map((t) => (
          <div
            key={t.id}
            className="absolute cursor-grab select-none whitespace-pre-wrap"
            style={{
              left: t.x * esc,
              top: t.y * esc,
              transform: "translate(-50%,-50%)",
              fontFamily: t.css,
              fontSize: t.tam * esc,
              color: t.color,
              textAlign: "center",
              lineHeight: 1.25,
              zIndex: t.z,
              ...(sel?.tipo === "texto" && sel.id === t.id
                ? { outline: "1.5px dashed rgba(179,36,58,.85)", outlineOffset: 6 }
                : {}),
            }}
            onPointerDown={(e) => onDownElem(e, "texto", t.id)}
            onPointerMove={onMoveElem}
            onPointerUp={onUpElem}
          >
            {t.texto}
          </div>
        ))}
      </div>

      <div className="grid gap-3">
        <div className="strip">
          {(["oscuro", "transparente", "pergamino"] as const).map((f) => (
            <button key={f} className={`fchip ${fondo === f ? "on" : ""}`} onClick={() => setFondo(f)}>
              {f}
            </button>
          ))}
        </div>

        <div className="strip">
          <button className="fchip" onClick={() => agregarTexto("Escribí acá")}>
            + Texto
          </button>
          {SIMBOLOS.map((s) => (
            <button key={s} className="fchip" onClick={() => agregarTexto(s)}>
              {s}
            </button>
          ))}
        </div>

        {sel?.tipo === "sigilo" && haySigilo && (
          <div className="grid gap-3 p-3 rounded border" style={{ borderColor: "#3a0d16", background: "#120a0d" }}>
            <p className="text-xs goth-sub">el sigilo · arrastralo en la vista previa</p>
            <div className="strip">
              <button className="fchip" onClick={() => reordenar("frente")}>⤒ al frente</button>
              <button className="fchip" onClick={() => reordenar("subir")}>↑ subir</button>
              <button className="fchip" onClick={() => reordenar("bajar")}>↓ bajar</button>
              <button className="fchip" onClick={() => reordenar("fondo")}>⤓ al fondo</button>
            </div>
            <div className="strip">
              {COLORES_TINTA.map((c) => (
                <button
                  key={c}
                  className={`cchip ${params.color === c ? "on" : ""}`}
                  style={{ background: c }}
                  onClick={() => setParams((p) => ({ ...p, color: c }))}
                  title={c}
                />
              ))}
            </div>
            <Slider etiqueta="tinta" valor={params.grosor} min={0.4} max={2.2} paso={0.1} onChange={(v) => setParams((p) => ({ ...p, grosor: v }))} formato={(v) => `${v.toFixed(1)}×`} />
            <Slider etiqueta="vaivén" valor={params.irreg} min={0} max={2.5} paso={0.1} onChange={(v) => setParams((p) => ({ ...p, irreg: v }))} />
            <Slider etiqueta="gotas" valor={params.gotas} min={0} max={3} paso={0.1} onChange={(v) => setParams((p) => ({ ...p, gotas: v }))} />
            <Slider etiqueta="tamaño" valor={sigilo.escala} min={0.3} max={1.6} paso={0.05} onChange={(v) => setSigilo((s) => ({ ...s, escala: v }))} formato={(v) => `${Math.round(v * 100)}%`} />
          </div>
        )}

        {selTexto && (
          <div className="grid gap-3 p-3 rounded border" style={{ borderColor: "#3a0d16", background: "#120a0d" }}>
            <textarea className="input" rows={2} value={selTexto.texto} onChange={(e) => patchElem(selTexto.id, { texto: e.target.value })} />
            <div className="strip">
              {FUENTES.map((f) => (
                <button
                  key={f.id}
                  className={`fchip ${selTexto.fuente === f.id ? "on" : ""}`}
                  style={{ fontFamily: f.css, fontSize: "1.05rem" }}
                  onClick={() => patchElem(selTexto.id, { fuente: f.id, css: f.css })}
                >
                  {f.nombre}
                </button>
              ))}
            </div>
            <div className="strip">
              {COLORES_TEXTO.map((c) => (
                <button
                  key={c}
                  className={`cchip ${selTexto.color === c ? "on" : ""}`}
                  style={{ background: c }}
                  onClick={() => patchElem(selTexto.id, { color: c })}
                  title={c}
                />
              ))}
            </div>
            <Slider etiqueta="tamaño" valor={selTexto.tam} min={14} max={120} paso={1} onChange={(v) => patchElem(selTexto.id, { tam: v })} formato={(v) => `${Math.round(v)}`} />
            <div className="strip">
              <button className="fchip" onClick={() => reordenar("frente")}>⤒ al frente</button>
              <button className="fchip" onClick={() => reordenar("subir")}>↑ subir</button>
              <button className="fchip" onClick={() => reordenar("bajar")}>↓ bajar</button>
              <button className="fchip" onClick={() => reordenar("fondo")}>⤓ al fondo</button>
            </div>
            <div className="flex gap-2">
              <button className="gbtn" onClick={() => { setElems((ts) => ts.filter((t) => t.id !== selTexto.id)); setSel(null); }}>
                ✕ Eliminar texto
              </button>
            </div>
          </div>
        )}

        <button className="gbtn on w-fit mx-auto" onClick={exportar}>
          ⤓ Descargar PNG
        </button>
        <p className="text-xs goth-sub text-center">La vista previa es exactamente lo que sale. Imprimilo, marcalo, quemalo: lo que diga el ritual.</p>
      </div>
    </div>
  );
}

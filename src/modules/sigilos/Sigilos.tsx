import { useEffect, useRef, useState } from "react";
import { hoyISO, uid, useEstado, type Sigilo } from "../../state/store";
import { Card, RitualFullscreen, Temporizador, Titulo, Vacio } from "../../components/ui";
import InkEditor from "../../components/InkEditor";
import { detectarNegaciones, generarMantra, glifoAleatorio, letrasClasicas, svgDataURL } from "../../lib/sigil";
import { motor } from "../../lib/audio";

type Vista = "vault" | "crear";

export default function Sigilos() {
  const [vista, setVista] = useState<Vista>("vault");
  return (
    <div className="grid gap-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="display text-2xl mb-1">Sigilos</h1>
          <p className="text-sm text-[var(--texto2)]">
            Diseñar, programar, cargar, borrar. La cuarta fase es la que todos saltean.
          </p>
        </div>
        <div className="flex gap-2">
          <button className={`chip ${vista === "vault" ? "on" : ""}`} onClick={() => setVista("vault")}>
            Bóveda
          </button>
          <button className={`chip ${vista === "crear" ? "on" : ""}`} onClick={() => setVista("crear")}>
            + Nuevo sigilo
          </button>
        </div>
      </div>
      {vista === "crear" ? <Creador onListo={() => setVista("vault")} /> : <Vault />}
    </div>
  );
}

/* ============ creador ============ */

const METODOS = [
  { id: "clasico", label: "Clásico", desc: "letras comprimidas" },
  { id: "picto", label: "Pictográfico", desc: "la imagen del deseo" },
  { id: "mantra", label: "Mantra", desc: "palabra inventada" },
  { id: "musica", label: "Música", desc: "🔒 capítulo posterior" },
] as const;

function envolverTexto(ctx: CanvasRenderingContext2D, texto: string, maxAncho: number): string[] {
  const lineas: string[] = [];
  let actual = "";
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    const prueba = actual ? actual + " " + palabra : palabra;
    if (ctx.measureText(prueba).width > maxAncho && actual) {
      lineas.push(actual);
      actual = palabra;
    } else actual = prueba;
  }
  if (actual) lineas.push(actual);
  return lineas;
}

function exportarPNG(opts: {
  arte: string | null;
  texto: string;
  grande?: string;
  layout: "debajo" | "lado";
  fondo: "oscuro" | "transparente" | "pergamino";
  nombre: string;
}) {
  const componer = (img: HTMLImageElement | null) => {
    const [W, H] = opts.layout === "lado" ? [1400, 1000] : [1000, 1400];
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d")!;
    if (opts.fondo === "oscuro") {
      ctx.fillStyle = "#0a060c";
      ctx.fillRect(0, 0, W, H);
    }
    if (opts.fondo === "pergamino") {
      ctx.fillStyle = "#efe3cb";
      ctx.fillRect(0, 0, W, H);
      const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.15, W / 2, H / 2, H * 0.78);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(70,35,15,0.15)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    const colorTexto = opts.fondo === "pergamino" ? "#3a0d14" : "#c9b8a6";
    const vertical = opts.layout === "debajo";
    const arteW = vertical ? W - 160 : W * 0.62;
    const arteH = vertical ? H * 0.7 : H - 160;
    const arteX = vertical ? 80 : 60;
    const arteY = vertical ? 70 : 80;
    if (img) {
      const esc = Math.min(arteW / img.width, arteH / img.height);
      const dw = img.width * esc;
      const dh = img.height * esc;
      ctx.drawImage(img, arteX + (arteW - dw) / 2, arteY + (arteH - dh) / 2, dw, dh);
    } else if (opts.grande) {
      ctx.fillStyle = opts.fondo === "pergamino" ? "#7a1424" : "#b3243a";
      const tam = Math.min(arteH * 0.6, (arteW * 1.6) / Math.max(4, opts.grande.length));
      ctx.font = `600 ${Math.round(tam)}px "Cormorant Garamond", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(opts.grande, arteX + arteW / 2, arteY + arteH / 2);
    }
    ctx.strokeStyle = opts.fondo === "pergamino" ? "#7a1424" : "#5a1420";
    ctx.lineWidth = 1.5;
    if (vertical) {
      const y = arteY + arteH + 46;
      ctx.beginPath();
      ctx.moveTo(W * 0.22, y);
      ctx.lineTo(W * 0.45, y);
      ctx.moveTo(W * 0.55, y);
      ctx.lineTo(W * 0.78, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(W / 2, y - 7);
      ctx.lineTo(W / 2 + 7, y);
      ctx.lineTo(W / 2, y + 7);
      ctx.lineTo(W / 2 - 7, y);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = colorTexto;
      ctx.font = 'italic 30px "Cormorant Garamond", serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const lineas = envolverTexto(ctx, opts.texto, W - 240);
      lineas.forEach((l, i) => ctx.fillText(l, W / 2, y + 30 + i * 42));
    } else {
      const x = arteX + arteW + 46;
      ctx.beginPath();
      ctx.moveTo(x, H * 0.28);
      ctx.lineTo(x, H * 0.46);
      ctx.moveTo(x, H * 0.54);
      ctx.lineTo(x, H * 0.72);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 7, H / 2);
      ctx.lineTo(x, H / 2 + 7);
      ctx.lineTo(x + 7, H / 2);
      ctx.lineTo(x, H / 2 - 7);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = colorTexto;
      ctx.font = 'italic 30px "Cormorant Garamond", serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const anchoTexto = W - x - 80;
      const lineas = envolverTexto(ctx, opts.texto, anchoTexto);
      const y0 = H / 2 - ((lineas.length - 1) * 42) / 2;
      lineas.forEach((l, i) => ctx.fillText(l, x + 40 + anchoTexto / 2, y0 + i * 42));
    }
    const a = document.createElement("a");
    a.download = `${(opts.nombre || "sigilo").replace(/[^\w\- ]/g, "").trim() || "sigilo"}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  };
  if (opts.arte) {
    const img = new Image();
    img.onload = () => componer(img);
    img.src = opts.arte;
  } else componer(null);
}

function Creador({ onListo }: { onListo: () => void }) {
  const { dispatch } = useEstado();
  const [paso, setPaso] = useState(0);
  const [intencion, setIntencion] = useState("");
  const [metodo, setMetodo] = useState<"clasico" | "picto" | "mantra">("clasico");
  const [semilla, setSemilla] = useState(12345);
  const [glifoElegido, setGlifoElegido] = useState<string | null>(null);
  const [arte, setArte] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [tag, setTag] = useState("");
  const [fechaCarga, setFechaCarga] = useState(hoyISO());
  const [layout, setLayout] = useState<"debajo" | "lado">("debajo");
  const [campo, setCampo] = useState<"intencion" | "nombre" | "mantra">("intencion");
  const [fondo, setFondo] = useState<"oscuro" | "transparente" | "pergamino">("oscuro");

  const negaciones = detectarNegaciones(intencion);
  const letras = letrasClasicas(intencion);
  const mantra = generarMantra(intencion);
  const textoExporte = campo === "intencion" ? intencion : campo === "nombre" ? nombre || "Sigilo" : mantra;
  const tieneImagen = metodo !== "mantra" && (arte !== null || glifoElegido !== null);
  const arteFinal = metodo === "mantra" ? null : arte ?? (glifoElegido ? svgDataURL(glifoElegido) : null);

  const guardar = () => {
    dispatch({
      type: "addSigilo",
      sigilo: {
        id: uid(),
        nombre: nombre.trim() || "Sin nombre",
        metodo,
        imagen: arteFinal ?? undefined,
        intencionCifrada: intencion.trim(),
        tag: tag.trim() || undefined,
        estado: "disenado",
        creado: Date.now(),
        fechaCargaPrevista: fechaCarga,
        cargas: [],
      },
    });
    onListo();
  };

  return (
    <div className="goth p-5 sm:p-8 grid gap-6">
      <div className="grid gap-2">
        <p className="goth-title text-sm text-center">Taller de sigilos</p>
        <div className="ornamento text-xs">❖</div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {["Intención", "Método", "Programa", "Sello"].map((p, i) => (
          <span
            key={p}
            className={`gbtn ${paso === i ? "on" : ""}`}
            style={paso > i ? { borderColor: "#2f5d52", color: "#5eead4" } : undefined}
          >
            {["I", "II", "III", "IV"][i]} · {p}
          </span>
        ))}
      </div>

      {paso === 0 && (
        <div className="grid gap-4">
          <p className="text-sm goth-sub">
            Presente, afirmativo, sin negaciones. El inconsciente es literal y se salta los “no”.
          </p>
          <textarea
            className="input"
            rows={3}
            placeholder="Escribí tu intención…"
            value={intencion}
            onChange={(e) => setIntencion(e.target.value)}
          />
          <div className="flex justify-between text-xs goth-sub">
            <span>{intencion.length} caracteres</span>
            {negaciones.length > 0 && <span style={{ color: "#fbbf24" }}>⚠ negaciones: {negaciones.join(", ")}</span>}
          </div>
          <button className="gbtn on w-fit" disabled={intencion.trim().length < 4} onClick={() => setPaso(1)}>
            Siguiente →
          </button>
        </div>
      )}

      {paso === 1 && (
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-2">
            {METODOS.map((m) => (
              <button
                key={m.id}
                className={`gbtn ${metodo === m.id ? "on" : ""}`}
                disabled={m.id === "musica"}
                onClick={() => setMetodo(m.id as typeof metodo)}
              >
                {m.label} <span className="goth-sub">· {m.desc}</span>
              </button>
            ))}
          </div>

          {metodo === "clasico" && (
            <div className="grid gap-4">
              <p className="text-xs goth-sub">
                Sin vocales ni repetidas. Adoptá una composición automática —queda como guía tenue— o dibujá tu glifo
                desde cero con la tinta.
              </p>
              <div className="flex items-center gap-4 flex-wrap">
                <div
                  className="rounded border overflow-hidden shrink-0"
                  style={{ width: 170, height: 170, borderColor: "#3a0d16", background: "#0b0509" }}
                  dangerouslySetInnerHTML={{ __html: glifoAleatorio(letras, 170, semilla) }}
                />
                <div className="grid gap-2">
                  <button className="gbtn" onClick={() => setSemilla(Math.floor(Math.random() * 999999))}>
                    ⟳ otra composición
                  </button>
                  <button
                    className={`gbtn ${glifoElegido ? "on" : ""}`}
                    onClick={() => setGlifoElegido(glifoAleatorio(letras, 480, semilla))}
                  >
                    {glifoElegido ? "✓ adoptada como guía" : "adoptar como guía"}
                  </button>
                </div>
              </div>
              <InkEditor fondoLetras={letras} fondoSvg={glifoElegido} onChange={setArte} />
            </div>
          )}

          {metodo === "picto" && (
            <div className="grid gap-4">
              <p className="text-xs goth-sub">
                Dibujá la imagen mental del deseo ya cumplido. Tinta espesa: andá despacio donde querés que se acumule.
              </p>
              <InkEditor onChange={setArte} />
            </div>
          )}

          {metodo === "mantra" && (
            <div className="grid gap-3">
              <p className="text-xs goth-sub">Tu intención comprimida en palabra inventada, lista para resonar.</p>
              <p className="goth-title text-3xl text-center py-10 border border-dashed" style={{ borderColor: "#3a0d16" }}>
                {mantra || "—"}
              </p>
            </div>
          )}

          <div className="flex gap-3">
            <button className="gbtn" onClick={() => setPaso(0)}>
              ← Atrás
            </button>
            <button className="gbtn on" onClick={() => setPaso(2)}>
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {paso === 2 && (
        <div className="grid gap-4">
          <p className="text-sm goth-sub">
            La intención se guarda oculta por defecto: recordarla demasiado la reactiva como pensamiento auxiliar.
          </p>
          <input className="input" placeholder="Nombre del sigilo (público)" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <div className="grid sm:grid-cols-2 gap-3">
            <input className="input" placeholder="Tag de categoría (opcional)" value={tag} onChange={(e) => setTag(e.target.value)} />
            <label className="grid gap-1 text-xs goth-sub">
              fecha de carga prevista
              <input className="input mono" type="date" value={fechaCarga} onChange={(e) => setFechaCarga(e.target.value)} />
            </label>
          </div>
          <div className="p-3 rounded border" style={{ borderColor: "#3a0d16", background: "#120a0d" }}>
            <p className="text-xs goth-sub mb-1">Intención (se guarda oculta):</p>
            <p className="text-sm" style={{ color: "#d4a851" }}>{intencion}</p>
          </div>
          <div className="flex gap-3">
            <button className="gbtn" onClick={() => setPaso(1)}>
              ← Atrás
            </button>
            <button className="gbtn on" onClick={() => setPaso(3)}>
              Sellar →
            </button>
          </div>
        </div>
      )}

      {paso === 3 && (
        <div className="grid gap-6">
          <p className="text-xs goth-sub text-center">
            El sigilo está sellado. Miralo brillar un momento; después se guarda en la bóveda y se borra de la cabeza.
          </p>
          <div className="relative mx-auto sellado" style={{ maxWidth: 380 }}>
            <div className="goth p-5">
              {tieneImagen && arte ? (
                <img src={arte} alt="sigilo" className="w-full" />
              ) : tieneImagen && glifoElegido ? (
                <div dangerouslySetInnerHTML={{ __html: glifoElegido }} />
              ) : (
                <p className="goth-title text-4xl text-center py-14">{mantra || "—"}</p>
              )}
            </div>
            <div className="sheen" />
          </div>

          <div className="grid gap-3">
            <p className="goth-title text-xs text-center">Exportar para imprimir</p>
            <div className="flex flex-wrap gap-2 justify-center items-center">
              <span className="text-xs goth-sub">texto:</span>
              <button className={`gbtn ${campo === "intencion" ? "on" : ""}`} onClick={() => setCampo("intencion")}>
                intención
              </button>
              <button className={`gbtn ${campo === "nombre" ? "on" : ""}`} onClick={() => setCampo("nombre")}>
                nombre
              </button>
              <button className={`gbtn ${campo === "mantra" ? "on" : ""}`} onClick={() => setCampo("mantra")}>
                mantra
              </button>
            </div>
            <div className="flex flex-wrap gap-2 justify-center items-center">
              <span className="text-xs goth-sub">posición:</span>
              <button className={`gbtn ${layout === "debajo" ? "on" : ""}`} onClick={() => setLayout("debajo")}>
                debajo
              </button>
              <button className={`gbtn ${layout === "lado" ? "on" : ""}`} onClick={() => setLayout("lado")}>
                al lado
              </button>
            </div>
            <div className="flex flex-wrap gap-2 justify-center items-center">
              <span className="text-xs goth-sub">fondo:</span>
              <button className={`gbtn ${fondo === "oscuro" ? "on" : ""}`} onClick={() => setFondo("oscuro")}>
                oscuro
              </button>
              <button className={`gbtn ${fondo === "transparente" ? "on" : ""}`} onClick={() => setFondo("transparente")}>
                transparente
              </button>
              <button className={`gbtn ${fondo === "pergamino" ? "on" : ""}`} onClick={() => setFondo("pergamino")}>
                pergamino
              </button>
            </div>
            <button
              className="gbtn on w-fit mx-auto"
              onClick={() =>
                exportarPNG({
                  arte: arteFinal,
                  texto: textoExporte,
                  grande: metodo === "mantra" ? mantra : undefined,
                  layout,
                  fondo,
                  nombre: nombre || "sigilo",
                })
              }
            >
              ⤓ Descargar PNG
            </button>
            <p className="text-xs goth-sub text-center">Para imprimir, marcar, quemar o lo que se te cante.</p>
          </div>

          <div className="flex gap-3 justify-center">
            <button className="gbtn" onClick={() => setPaso(2)}>
              ← Atrás
            </button>
            <button className="gbtn on" onClick={guardar}>
              Guardar en la bóveda
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============ bóveda ============ */

const ESTADO_COLOR: Record<Sigilo["estado"], string> = {
  disenado: "var(--acento)",
  cargado: "var(--aviso)",
  viviendo: "var(--gnosis)",
  cumplido: "var(--oro)",
  archivado: "var(--texto2)",
};

function Vault() {
  const { estado, dispatch } = useEstado();
  const [ritual, setRitual] = useState<Sigilo | null>(null);
  const [revelados, setRevelados] = useState<Set<string>>(new Set());
  const [resultadoDe, setResultadoDe] = useState<Sigilo | null>(null);
  const [textoResultado, setTextoResultado] = useState("");

  const revelar = (id: string) => setRevelados((r) => new Set(r).add(id));

  const exportar = (s: Sigilo) => {
    if (!s.imagen) return;
    const a = document.createElement("a");
    if (s.imagen.startsWith("data:image/png")) {
      a.href = s.imagen;
      a.download = `${s.nombre}.png`;
    } else {
      const svg = s.imagen.startsWith("data:") ? atob(s.imagen.split(",")[1]) : s.imagen;
      a.href = svgDataURL(svg);
      a.download = `${s.nombre}.svg`;
    }
    a.click();
  };

  if (estado.sigilos.length === 0) {
    return <Vacio texto="Bóveda vacía. Tu primer sigilo debería ser algo chico, verificable y con fecha corta." />;
  }

  return (
    <>
      <div className="grid sm:grid-cols-2 gap-4">
        {estado.sigilos.map((s) => {
          const oculto = s.estado === "viviendo" && !revelados.has(s.id);
          const puedeCargar = s.estado === "disenado" || s.estado === "cargado";
          return (
            <Card key={s.id} className="grid gap-3">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-sm">{s.nombre}</p>
                <span className="chip !cursor-default" style={{ borderColor: ESTADO_COLOR[s.estado], color: ESTADO_COLOR[s.estado] }}>
                  {s.estado}
                </span>
              </div>
              {s.imagen && !oculto && (
                s.imagen.startsWith("data:") ? (
                  <img src={s.imagen} alt={s.nombre} className="rounded-lg max-h-40 mx-auto" />
                ) : (
                  <div className="rounded-lg max-h-40 overflow-hidden" dangerouslySetInnerHTML={{ __html: s.imagen }} />
                )
              )}
              {s.metodo === "mantra" && !oculto && s.nombre === "Sin nombre" && (
                <p className="display text-xl text-[var(--oro)]">{generarMantra(s.intencionCifrada)}</p>
              )}
              <p className="text-xs text-[var(--texto2)]">
                {s.metodo} · {s.cargas.length} carga(s){s.tag ? ` · ${s.tag}` : ""}
                {s.estado === "viviendo" && s.recordatorioDias ? ` · recordatorio en ~${s.recordatorioDias} días` : ""}
              </p>
              {oculto ? (
                <div className="grid gap-2">
                  <p className="text-xs text-[var(--texto2)] border border-dashed border-[var(--borde)] rounded-lg p-3">
                    Este sigilo está viviendo. Ni siquiera la app te muestra qué pedía: olvidar es parte del método.
                  </p>
                  <button className="chip w-fit" onClick={() => revelar(s.id)}>
                    revelar intención (a propósito)
                  </button>
                </div>
              ) : (
                <p className="text-xs text-[var(--oro)] italic">“{s.intencionCifrada}”</p>
              )}
              <div className="flex gap-2 flex-wrap">
                {puedeCargar && (
                  <button className="btn btn-ritual text-xs !py-1.5" onClick={() => setRitual(s)}>
                    Cargar (ritual)
                  </button>
                )}
                {(s.estado === "viviendo" || s.estado === "cargado") && (
                  <button
                    className="btn text-xs !py-1.5"
                    onClick={() => {
                      setResultadoDe(s);
                      setTextoResultado("");
                    }}
                  >
                    Marcar resultado
                  </button>
                )}
                {s.resultado && <span className="chip !cursor-default">✓ anotado</span>}
                {!s.imagen?.startsWith("data:image/png") && (
                  <button className="chip" onClick={() => exportar(s)}>
                    exportar
                  </button>
                )}
              </div>
              {s.resultado && (
                <p className="text-xs text-[var(--texto2)] border-l-2 border-[var(--oro)] pl-3">
                  {s.resultado.fecha}: {s.resultado.texto}
                </p>
              )}
            </Card>
          );
        })}
      </div>

      {resultadoDe && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4" style={{ background: "rgba(13,10,20,0.85)" }}>
          <div className="card p-6 max-w-md w-full aparece grid gap-4">
            <h3 className="display text-lg">Resultado de “{resultadoDe.nombre}”</h3>
            <p className="text-xs text-[var(--texto2)]">
              Recién ahora vale la pena releer la intención y anotar qué pasó. Esto alimenta el registro de eficacia.
            </p>
            <p className="text-sm text-[var(--oro)] italic">“{resultadoDe.intencionCifrada}”</p>
            <textarea className="input" rows={3} placeholder="¿Qué pasó?" value={textoResultado} onChange={(e) => setTextoResultado(e.target.value)} />
            <div className="flex gap-3">
              <button className="btn flex-1" onClick={() => setResultadoDe(null)}>
                Cancelar
              </button>
              <button
                className="btn btn-acento flex-1"
                disabled={!textoResultado.trim()}
                onClick={() => {
                  const cumplido = window.confirm("¿Se cumplió? Aceptar = cumplido, Cancelar = archivado sin cumplimiento.");
                  const nuevoEstado = cumplido ? "cumplido" : "archivado";
                  dispatch({ type: "setEstadoSigilo", id: resultadoDe.id, estado: nuevoEstado });
                  dispatch({ type: "setResultado", id: resultadoDe.id, resultado: { texto: textoResultado.trim(), fecha: hoyISO() } });
                  dispatch({
                    type: "addEntrada",
                    entrada: {
                      id: uid(),
                      tipo: "practica",
                      fecha: hoyISO(),
                      creado: Date.now(),
                      texto: `Sigilo “${resultadoDe.nombre}” → ${nuevoEstado}. Resultado: ${textoResultado.trim()}`,
                      tags: ["sigilo", "resultado"],
                    },
                  });
                  setResultadoDe(null);
                }}
              >
                Registrar
              </button>
            </div>
          </div>
        </div>
      )}

      {ritual && <RitualCarga sigilo={ritual} onFin={() => setRitual(null)} />}
    </>
  );
}

/* ============ ritual de carga ============ */

type PasoRitual = "prep" | "gnosis" | "sigilo" | "borrado" | "fin";

function RitualCarga({ sigilo, onFin }: { sigilo: Sigilo; onFin: () => void }) {
  const { dispatch } = useEstado();
  const [paso, setPaso] = useState<PasoRitual>("prep");
  const [checklist, setChecklist] = useState<boolean[]>([false, false, false]);
  const [duracion, setDuracion] = useState(10);
  const [segundosSigilo, setSegundosSigilo] = useState(60);
  const [notas, setNotas] = useState("");

  const checklistOk = checklist.every(Boolean);

  const finalizar = () => {
    dispatch({ type: "addCarga", id: sigilo.id, carga: { fecha: hoyISO(), duracionGnosis: duracion, notas: notas.trim() || undefined } });
    dispatch({
      type: "addEntrada",
      entrada: {
        id: uid(),
        tipo: "practica",
        fecha: hoyISO(),
        creado: Date.now(),
        texto: `Carga de sigilo “${sigilo.nombre}” — ${duracion} min de gnosis, ${segundosSigilo}s de exposición. Borrado ejecutado.`,
        tags: ["sigilo", "carga"],
      },
    });
    motor.apagarTodo();
    onFin();
  };

  const imagen = sigilo.imagen;

  return (
    <RitualFullscreen activo onSalir={finalizar}>
      {paso === "prep" && (
        <div className="card p-6 max-w-md w-full grid gap-4" onClick={(e) => e.stopPropagation()}>
          <h3 className="display text-lg">Preparación</h3>
          {["Lugar tranquilo, teléfono en no molestar", "Sin interrupciones previsibles los próximos minutos", "Frase de creencia dicha una vez, acá y ahora"].map((t, i) => (
            <label key={i} className="flex items-center gap-3 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={checklist[i]}
                onChange={() => setChecklist((c) => c.map((v, j) => (j === i ? !v : v)))}
                className="accent-[var(--acento)]"
              />
              {t}
            </label>
          ))}
          <label className="text-xs text-[var(--texto2)] grid gap-1">
            minutos de gnosis previos
            <div className="flex gap-2">
              {[10, 20, 30].map((d) => (
                <button key={d} className={`chip ${duracion === d ? "on" : ""}`} onClick={() => setDuracion(d)}>
                  {d}
                </button>
              ))}
            </div>
          </label>
          <label className="text-xs text-[var(--texto2)] grid gap-1">
            segundos de exposición del sigilo en gnosis
            <input type="range" min={30} max={90} step={10} value={segundosSigilo} onChange={(e) => setSegundosSigilo(parseInt(e.target.value))} className="accent-[var(--acento)]" />
            <span className="mono">{segundosSigilo}s</span>
          </label>
          <button className="btn btn-ritual" disabled={!checklistOk} onClick={() => setPaso("gnosis")}>
            Comenzar
          </button>
        </div>
      )}

      {paso === "gnosis" && (
        <div className="text-center" onClick={(e) => e.stopPropagation()}>
          <p className="display text-xs text-[var(--texto2)] mb-8">gnosis — {duracion} min</p>
          <Temporizador segundos={duracion * 60} alTerminar={() => setPaso("sigilo")} />
          <p className="display text-xs text-[var(--texto2)] mt-10">el sigilo llega cuando el ruido muere</p>
        </div>
      )}

      {paso === "sigilo" && (
        <SigiloExposicion
          segundos={segundosSigilo}
          imagen={imagen}
          mantraTexto={sigilo.metodo === "mantra" ? generarMantra(sigilo.intencionCifrada) : undefined}
          onFin={() => setPaso("borrado")}
        />
      )}

      {paso === "borrado" && (
        <div className="text-center max-w-md px-6" onClick={(e) => e.stopPropagation()}>
          <p className="display text-2xl text-[var(--oro)] mb-6">Borrá.</p>
          <p className="text-sm text-[var(--texto2)] leading-relaxed mb-8">
            Reíte. Hacé algo absurdo. Cambiá de actividad de golpe. La censura del consciente trabaja en serio solo
            cuando la distraés. Cuanto antes, mejor.
          </p>
          <input className="input mb-4" placeholder="Notas (opcional)" value={notas} onChange={(e) => setNotas(e.target.value)} onClick={(e) => e.stopPropagation()} />
          <button className="btn btn-acento" onClick={finalizar}>
            Carga registrada — salir
          </button>
        </div>
      )}
    </RitualFullscreen>
  );
}

function SigiloExposicion({ segundos, imagen, mantraTexto, onFin }: { segundos: number; imagen?: string; mantraTexto?: string; onFin: () => void }) {
  const [restante, setRestante] = useState(segundos);
  const finRef = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setRestante((r) => {
        if (r <= 1) {
          if (!finRef.current) {
            finRef.current = true;
            onFin();
          }
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [onFin]);

  return (
    <div className="grid place-items-center gap-10 sigilofull">
      {imagen ? (
        imagen.startsWith("data:") ? (
          <img src={imagen} alt="" className="max-w-[70vmin] max-h-[70vmin]" />
        ) : (
          <div className="w-[70vmin] h-[70vmin]" dangerouslySetInnerHTML={{ __html: imagen }} />
        )
      ) : (
        <p className="display text-4xl text-[var(--oro)] text-center px-8">{mantraTexto ?? sigiloFallback}</p>
      )}
      <p className="mono text-xs text-[var(--texto2)]">{restante}s — o tocá para cerrar</p>
    </div>
  );
}

const sigiloFallback = "◦";

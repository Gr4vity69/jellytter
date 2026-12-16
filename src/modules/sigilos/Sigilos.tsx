import { useEffect, useRef, useState } from "react";
import { hoyISO, uid, useEstado, type Sigilo } from "../../state/store";
import { Card, RitualFullscreen, Temporizador, Titulo, Vacio } from "../../components/ui";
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

/* ============ lienzo de dibujo ============ */

function Lienzo({ fondo, espejo }: { fondo?: string[]; espejo: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dibujando = useRef(false);
  const ultimo = useRef<{ x: number; y: number } | null>(null);

  const pos = (e: React.PointerEvent) => {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };

  const trazo = (de: { x: number; y: number }, a: { x: number; y: number }) => {
    const ctx = ref.current!.getContext("2d")!;
    ctx.strokeStyle = "#d4a851";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(de.x, de.y);
    ctx.lineTo(a.x, a.y);
    ctx.stroke();
    if (espejo) {
      const w = ref.current!.width;
      ctx.beginPath();
      ctx.moveTo(w - de.x, de.y);
      ctx.lineTo(w - a.x, a.y);
      ctx.stroke();
    }
  };

  return (
    <div className="grid gap-2">
      <canvas
        ref={ref}
        width={480}
        height={480}
        className="w-full max-w-[480px] mx-auto touch-none rounded-xl border border-[var(--borde)] bg-[var(--superficie2)]"
        onPointerDown={(e) => {
          dibujando.current = true;
          ultimo.current = pos(e);
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dibujando.current || !ultimo.current) return;
          const p = pos(e);
          trazo(ultimo.current, p);
          ultimo.current = p;
        }}
        onPointerUp={() => {
          dibujando.current = false;
          ultimo.current = null;
        }}
      />
      {fondo && fondo.length > 0 && (
        <p className="mono text-xs text-[var(--texto2)] text-center tracking-[0.4em]">{fondo.join(" · ").toUpperCase()}</p>
      )}
      <div className="flex gap-2 justify-center">
        <button className="chip" onClick={() => {
          const c = ref.current!;
          c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
        }}>
          limpiar
        </button>
      </div>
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

function Creador({ onListo }: { onListo: () => void }) {
  const { dispatch } = useEstado();
  const [paso, setPaso] = useState(0);
  const [intencion, setIntencion] = useState("");
  const [metodo, setMetodo] = useState<"clasico" | "picto" | "mantra">("clasico");
  const [semilla, setSemilla] = useState(12345);
  const [glifoElegido, setGlifoElegido] = useState<string | null>(null);
  const [espejo, setEspejo] = useState(false);
  const [nombre, setNombre] = useState("");
  const [tag, setTag] = useState("");
  const [fechaCarga, setFechaCarga] = useState(hoyISO());

  const negaciones = detectarNegaciones(intencion);
  const letras = letrasClasicas(intencion);
  const mantra = generarMantra(intencion);

  const guardar = () => {
    let imagen: string | undefined;
    if (metodo === "clasico" && glifoElegido) imagen = svgDataURL(glifoElegido);
    if (metodo === "picto") {
      const canvas = document.querySelector("canvas");
      imagen = canvas ? canvas.toDataURL("image/png") : undefined;
    }
    dispatch({
      type: "addSigilo",
      sigilo: {
        id: uid(),
        nombre: nombre.trim() || "Sin nombre",
        metodo,
        imagen,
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
    <div className="grid gap-5">
      <div className="flex gap-2">
        {["Intención", "Método", "Programa"].map((p, i) => (
          <span key={p} className={`chip ${paso === i ? "on" : ""}`} style={paso > i ? { borderColor: "var(--gnosis)", color: "var(--gnosis)" } : undefined}>
            {i + 1}. {p}
          </span>
        ))}
      </div>

      {paso === 0 && (
        <Card className="grid gap-4">
          <p className="text-sm text-[var(--texto2)]">
            Presente, afirmativo, sin negaciones. “Yo soy sereno”, no “no quiero ansiedad”: el inconsciente es literal y
            se salta los “no”.
          </p>
          <textarea
            className="input"
            rows={3}
            placeholder="Escribí tu intención…"
            value={intencion}
            onChange={(e) => setIntencion(e.target.value)}
          />
          <div className="flex justify-between text-xs text-[var(--texto2)]">
            <span>{intencion.length} caracteres</span>
            {negaciones.length > 0 && <span style={{ color: "var(--aviso)" }}>⚠ detecté negaciones: {negaciones.join(", ")}</span>}
          </div>
          <button className="btn btn-acento w-fit" disabled={intencion.trim().length < 4} onClick={() => setPaso(1)}>
            Siguiente
          </button>
        </Card>
      )}

      {paso === 1 && (
        <Card className="grid gap-4">
          <div className="flex flex-wrap gap-2">
            {METODOS.map((m) => (
              <button
                key={m.id}
                className={`chip ${metodo === m.id ? "on" : ""}`}
                disabled={m.id === "musica"}
                onClick={() => setMetodo(m.id as typeof metodo)}
              >
                {m.label} <span className="text-[var(--texto2)]">· {m.desc}</span>
              </button>
            ))}
          </div>

          {metodo === "clasico" && (
            <div className="grid gap-3">
              <p className="text-xs text-[var(--texto2)]">
                Letras que quedan (sin vocales ni repetidos). Partí de una sugerencia automática y retocá, o dibujá tu
                glifo abajo.
              </p>
              <div className="flex items-center gap-3 flex-wrap">
                <div
                  className="rounded-xl border border-[var(--borde)] bg-[var(--superficie2)] overflow-hidden"
                  style={{ width: 200, height: 200 }}
                  dangerouslySetInnerHTML={{
                    __html: glifoAleatorio(letras, 200, semilla),
                  }}
                />
                <div className="grid gap-2">
                  <button className="chip" onClick={() => setSemilla(Math.floor(Math.random() * 999999))}>
                    ⟳ refrescar composición
                  </button>
                  <button className={`chip ${glifoElegido ? "on" : ""}`} onClick={() => setGlifoElegido(glifoAleatorio(letras, 480, semilla))}>
                    {glifoElegido ? "✓ adoptado — podés retocar abajo" : "adoptar esta composición"}
                  </button>
                </div>
              </div>
              {glifoElegido && <Lienzo fondo={letras} espejo={espejo} />}
            </div>
          )}

          {metodo === "picto" && (
            <div className="grid gap-3">
              <p className="text-xs text-[var(--texto2)]">
                Dibujá la imagen mental del deseo ya cumplido. Después la simplificás: menos detalle, más glifo.
              </p>
              <button className={`chip w-fit ${espejo ? "on" : ""}`} onClick={() => setEspejo(!espejo)}>
                espejo de simetría {espejo ? "on" : "off"}
              </button>
              <Lienzo espejo={espejo} />
            </div>
          )}

          {metodo === "mantra" && (
            <div className="grid gap-3">
              <p className="text-xs text-[var(--texto2)]">Tu intención comprimida en palabra inventada, lista para resonar.</p>
              <p className="display text-3xl text-[var(--oro)] text-center py-8 border border-dashed border-[var(--borde)] rounded-xl">
                {mantra || "—"}
              </p>
            </div>
          )}

          <div className="flex gap-3">
            <button className="btn" onClick={() => setPaso(0)}>
              Atrás
            </button>
            <button className="btn btn-acento" onClick={() => setPaso(2)}>
              Siguiente
            </button>
          </div>
        </Card>
      )}

      {paso === 2 && (
        <Card className="grid gap-4">
          <p className="text-sm text-[var(--texto2)]">
            La intención se guarda oculta por defecto: recordarla demasiado la reactiva como pensamiento auxiliar.
          </p>
          <input className="input" placeholder="Nombre del sigilo (público)" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <input className="input" placeholder="Tag de categoría (opcional)" value={tag} onChange={(e) => setTag(e.target.value)} />
            <label className="grid gap-1 text-xs text-[var(--texto2)]">
              fecha de carga prevista
              <input className="input mono" type="date" value={fechaCarga} onChange={(e) => setFechaCarga(e.target.value)} />
            </label>
          </div>
          <div className="p-3 rounded-xl border border-[var(--borde)] bg-[var(--superficie2)]">
            <p className="text-xs text-[var(--texto2)] mb-1">Intención (se guarda oculta):</p>
            <p className="text-sm text-[var(--oro)]">{intencion}</p>
          </div>
          <div className="flex gap-3">
            <button className="btn" onClick={() => setPaso(1)}>
              Atrás
            </button>
            <button className="btn btn-acento" onClick={guardar}>
              Guardar en la bóveda
            </button>
          </div>
        </Card>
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

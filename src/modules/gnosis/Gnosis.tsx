import { useEffect, useRef, useState } from "react";
import { hoyISO, uid, useEstado, type Quietud } from "../../state/store";
import { Card, RitualFullscreen, Temporizador, Titulo, Vacio } from "../../components/ui";
import { motor, type Capa } from "../../lib/audio";
import { Ornamento } from "../../components/gotico";

type Pestana = "timer" | "audio" | "respiracion";

const ETIQUETAS_PELDANO: Record<number, string> = {
  1: "Calmate",
  2: "Focaliza",
  3: "Mata el ruido",
  4: "Respiración",
};

const TRAMPAS_SUGERIDAS = ["rumiación", "lista mental", "somnolencia", "inquietud", "juicio", "ganas de terminar"];

export default function Gnosis() {
  const [pestana, setPestana] = useState<Pestana>("timer");
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="display text-2xl mb-1">Gnosis</h1>
        <Ornamento className="max-w-[130px] mb-3" />
        <p className="text-sm text-[var(--texto2)]">La puerta de entrada. Minutos estables, no sensaciones de progreso.</p>
      </div>
      <div className="flex gap-2">
        {(["timer", "audio", "respiracion"] as Pestana[]).map((p) => (
          <button key={p} className={`chip ${pestana === p ? "on" : ""}`} onClick={() => setPestana(p)}>
            {p === "timer" ? "Temporizador" : p === "audio" ? "Audio" : "Respiración"}
          </button>
        ))}
      </div>
      {pestana === "timer" && <TimerView />}
      {pestana === "audio" && <AudioView />}
      {pestana === "respiracion" && <RespiracionView />}
    </div>
  );
}

function TimerView() {
  const { estado, dispatch } = useEstado();
  const [peldano, setPeldano] = useState<1 | 2 | 3 | 4>(estado.meditacion.peldanoActual);
  const [duracion, setDuracion] = useState(estado.config.duracionDefault);
  const [enSesion, setEnSesion] = useState(false);
  const [completa, setCompleta] = useState(false);
  const [quietud, setQuietud] = useState<Quietud>("sí");
  const [notas, setNotas] = useState("");
  const [trampas, setTrampas] = useState<string[]>([]);
  const [efectiva, setEfectiva] = useState(duracion);

  const terminar = () => {
    motor.campanita();
    setEfectiva(duracion);
    setCompleta(true);
  };

  const guardar = () => {
    dispatch({ type: "setPeldano", peldano });
    const sesion = {
      fecha: hoyISO(),
      creado: Date.now(),
      peldano,
      duracionMin: efectiva,
      quietud,
      notas: notas.trim() || undefined,
      trampas: trampas.join(", ") || undefined,
    };
    dispatch({ type: "addSesion", sesion });
    dispatch({
      type: "addEntrada",
      entrada: {
        id: uid(),
        tipo: "practica",
        fecha: sesion.fecha,
        creado: sesion.creado,
        texto: `Gnosis — peldaño ${peldano} (${ETIQUETAS_PELDANO[peldano]}), ${efectiva} min. Quietud: ${quietud}.`,
        tags: ["gnosis", `peldano-${peldano}`, ...trampas.map((t) => `trampa: ${t}`)],
        meta: { quietud },
      },
    });
    setCompleta(false);
    setEnSesion(false);
    setNotas("");
    setTrampas([]);
    setQuietud("sí");
  };

  const ultimas = [...estado.meditacion.sesiones].slice(-5).reverse();

  return (
    <div className="grid gap-5">
      {!enSesion && (
        <>
          <Card>
            <Titulo>Peldaño y duración</Titulo>
            <div className="flex flex-wrap gap-2 mb-4">
              {([1, 2, 3, 4] as const).map((p) => (
                <button key={p} className={`chip ${peldano === p ? "on" : ""}`} onClick={() => setPeldano(p)}>
                  {p} · {ETIQUETAS_PELDANO[p]}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              {[10, 20, 30].map((d) => (
                <button key={d} className={`chip ${duracion === d ? "on" : ""}`} onClick={() => setDuracion(d)}>
                  {d} min
                </button>
              ))}
              <span className="text-xs text-[var(--texto2)]">o libre:</span>
              <input
                className="input mono !w-24"
                type="number"
                min={1}
                max={120}
                value={duracion}
                onChange={(e) => setDuracion(Math.max(1, Math.min(120, parseInt(e.target.value) || 1)))}
              />
            </div>
            <p className="text-xs text-[var(--texto2)] mt-3">
              Regla de integridad: si te interrumpen, la sesión empieza de nuevo. Pausar más de 60 segundos activa la
              sugerencia de reinicio.
            </p>
          </Card>

          <button className="btn btn-ritual text-base py-4" onClick={() => setEnSesion(true)}>
            Entrar en modo ritual — {duracion} min
          </button>

          <Card>
            <Titulo>Últimas sesiones</Titulo>
            {ultimas.length === 0 ? (
              <Vacio texto="Todavía no hay sesiones registradas. La primera cuenta doble." />
            ) : (
              <ul className="grid gap-2">
                {ultimas.map((s, i) => (
                  <li key={i} className="text-sm flex justify-between gap-3 border-b border-[var(--borde)] pb-2">
                    <span className="text-[var(--texto2)]">
                      {s.fecha} · peldaño {s.peldano}
                    </span>
                    <span className="mono">
                      {s.duracionMin} min · {s.quietud}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      <RitualFullscreen activo={enSesion && !completa} onSalir={() => setEnSesion(false)}>
        <div className="text-center">
          <p className="display text-xs text-[var(--texto2)] mb-8">
            peldaño {peldano} · {ETIQUETAS_PELDANO[peldano]}
          </p>
          <Temporizador segundos={duracion * 60} alTerminar={terminar} />
          <p className="display text-xs text-[var(--texto2)] mt-10">mantenete quieto</p>
        </div>
      </RitualFullscreen>

      {completa && (
        <div className="fixed inset-0 z-[90] grid place-items-center p-4" style={{ background: "rgba(13,10,20,0.9)" }}>
          <div className="card p-6 max-w-md w-full aparece grid gap-4">
            <h3 className="display text-lg" style={{ color: "var(--gnosis)" }}>
              Sesión completa
            </h3>
            <div>
              <p className="text-xs text-[var(--texto2)] mb-2">¿Mantuviste la quietud?</p>
              <div className="flex gap-2">
                {(["sí", "parcial", "no"] as Quietud[]).map((q) => (
                  <button key={q} className={`chip ${quietud === q ? "on" : ""}`} onClick={() => setQuietud(q)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-[var(--texto2)] mb-2">Trampas de la mente detectadas (tags sugeridos o las tuyas)</p>
              <div className="flex flex-wrap gap-2 mb-2">
                {TRAMPAS_SUGERIDAS.map((t) => (
                  <button
                    key={t}
                    className={`chip ${trampas.includes(t) ? "on" : ""}`}
                    onClick={() => setTrampas((ts) => (ts.includes(t) ? ts.filter((x) => x !== t) : [...ts, t]))}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <textarea className="input" rows={3} placeholder="Dificultades, notas de la sesión…" value={notas} onChange={(e) => setNotas(e.target.value)} />
            <div className="flex gap-3">
              <button className="btn flex-1" onClick={() => { setCompleta(false); setEnSesion(false); }}>
                Descartar
              </button>
              <button className="btn btn-acento flex-1" onClick={guardar}>
                Registrar sesión
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const CAPAS: { id: Capa; label: string; desc: string }[] = [
  { id: "ruido", label: "Ruido blanco", desc: "máscara neutral" },
  { id: "lluvia", label: "Lluvia", desc: "ruido filtrado con vaivén" },
  { id: "fogata", label: "Fogata", desc: "ruido marrón + crepitar" },
  { id: "viento", label: "Viento", desc: "ruido rosa que va y viene" },
];

const PRESETS_BIN = [
  { beat: 2, label: "delta 2 Hz — profundo" },
  { beat: 6, label: "theta 6 Hz — gnosis" },
  { beat: 10, label: "alfa 10 Hz — calma" },
];

function AudioView() {
  const [activas, setActivas] = useState<Map<Capa, number>>(new Map());
  const [binOn, setBinOn] = useState(false);
  const [base, setBase] = useState(200);
  const [beat, setBeat] = useState(6);
  const [apagadoEn, setApagadoEn] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => motor.apagarTodo();
  }, []);

  const togleCapa = (capa: Capa) => {
    const vol = activas.get(capa) ?? 0.5;
    if (activas.has(capa)) {
      motor.apagar(capa);
      const nueva = new Map(activas);
      nueva.delete(capa);
      setActivas(nueva);
    } else {
      if (activas.size >= 2) {
        const primera = activas.keys().next().value as Capa;
        motor.apagar(primera);
        const nueva = new Map(activas);
        nueva.delete(primera);
        setActivas(nueva);
      }
      motor.encender(capa, vol);
      setActivas(new Map(activas).set(capa, vol));
    }
  };

  const volumenCapa = (capa: Capa, v: number) => {
    motor.ajustarVolumen(capa, v);
    setActivas(new Map(activas).set(capa, v));
  };

  const toggleBinaural = () => {
    if (binOn) {
      motor.apagar("binaural");
      setBinOn(false);
    } else {
      if (activas.size >= 2) {
        const primera = activas.keys().next().value as Capa;
        motor.apagar(primera);
        const nueva = new Map(activas);
        nueva.delete(primera);
        setActivas(nueva);
      }
      motor.encender("binaural", 0.4, { base, beat });
      setBinOn(true);
    }
  };

  useEffect(() => {
    if (binOn) motor.ajustarBinaural(base, beat);
  }, [base, beat, binOn]);

  const programarApagado = (min: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setApagadoEn(min);
    timerRef.current = window.setTimeout(() => {
      motor.apagarTodo();
      setActivas(new Map());
      setBinOn(false);
      setApagadoEn(null);
    }, min * 60000);
  };

  return (
    <div className="grid gap-5">
      <Card>
        <Titulo>Capas generativas (máximo 2 a la vez)</Titulo>
        <div className="grid gap-3">
          {CAPAS.map((c) => (
            <div key={c.id} className="flex items-center gap-3">
              <button className={`chip w-44 justify-center ${activas.has(c.id) ? "on" : ""}`} onClick={() => togleCapa(c.id)}>
                {activas.has(c.id) ? "◼" : "▶"} {c.label}
              </button>
              <span className="text-xs text-[var(--texto2)] hidden sm:block flex-1">{c.desc}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={activas.get(c.id) ?? 0.5}
                onChange={(e) => volumenCapa(c.id, parseFloat(e.target.value))}
                className="w-32 accent-[var(--acento)]"
              />
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <Titulo>Tonos binaurales</Titulo>
        <p className="text-xs text-[var(--texto2)] mb-4">Usá auriculares: el beat existe solo en la mezcla estéreo de tu cabeza.</p>
        <div className="grid gap-4">
          <label className="text-xs text-[var(--texto2)] grid gap-1">
            Frecuencia base: <span className="mono text-[var(--texto)]">{base} Hz</span>
            <input type="range" min={100} max={400} value={base} onChange={(e) => setBase(parseInt(e.target.value))} className="accent-[var(--acento)]" />
          </label>
          <label className="text-xs text-[var(--texto2)] grid gap-1">
            Beat: <span className="mono text-[var(--texto)]">{beat} Hz</span>
            <input type="range" min={0.5} max={30} step={0.5} value={beat} onChange={(e) => setBeat(parseFloat(e.target.value))} className="accent-[var(--acento)]" />
          </label>
          <div className="flex flex-wrap gap-2">
            {PRESETS_BIN.map((p) => (
              <button key={p.beat} className={`chip ${beat === p.beat ? "on" : ""}`} onClick={() => setBeat(p.beat)}>
                {p.label}
              </button>
            ))}
          </div>
          <button className={`chip w-fit ${binOn ? "on" : ""}`} onClick={toggleBinaural}>
            {binOn ? "◼ Apagar binaural" : "▶ Encender binaural"}
          </button>
        </div>
      </Card>

      <Card>
        <Titulo>Timer de apagado</Titulo>
        <div className="flex gap-2 items-center">
          {[15, 30, 60].map((m) => (
            <button key={m} className={`chip ${apagadoEn === m ? "on" : ""}`} onClick={() => programarApagado(m)}>
              {m} min
            </button>
          ))}
          {apagadoEn !== null && (
            <button
              className="chip"
              onClick={() => {
                if (timerRef.current) clearTimeout(timerRef.current);
                setApagadoEn(null);
              }}
            >
              cancelar
            </button>
          )}
        </div>
      </Card>
    </div>
  );
}

type Patron = "box" | "478";

const FASES: Record<Patron, { nombre: string; seg: number }[]> = {
  box: [
    { nombre: "inhala", seg: 4 },
    { nombre: "sostén", seg: 4 },
    { nombre: "exhala", seg: 4 },
    { nombre: "sostén", seg: 4 },
  ],
  "478": [
    { nombre: "inhala", seg: 4 },
    { nombre: "sostén", seg: 7 },
    { nombre: "exhala", seg: 8 },
  ],
};

function RespiracionView() {
  const [patron, setPatron] = useState<Patron>("box");
  const [corriendo, setCorriendo] = useState(false);
  const [fase, setFase] = useState(0);
  const [segFase, setSegFase] = useState(0);
  const fases = FASES[patron];
  const faseActual = fases[fase];
  const escala = faseActual.nombre === "inhala" ? 1 : faseActual.nombre === "exhala" ? 0.55 : 0.78;

  useEffect(() => {
    if (!corriendo) return;
    const id = window.setInterval(() => {
      setSegFase((s) => {
        if (s + 1 >= FASES[patron][fase].seg) {
          setFase((f) => (f + 1) % FASES[patron].length);
          return 0;
        }
        return s + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [corriendo, fase, patron]);

  const restante = faseActual.seg - segFase;

  return (
    <div className="grid gap-5">
      <div className="flex gap-2">
        {(["box", "478"] as Patron[]).map((p) => (
          <button key={p} className={`chip ${patron === p ? "on" : ""}`} onClick={() => { setPatron(p); setFase(0); setSegFase(0); }}>
            {p === "box" ? "Box 4-4-4-4" : "4-7-8"}
          </button>
        ))}
      </div>
      <Card className="grid place-items-center py-14 gap-8">
        <div
          className="rounded-full border grid place-items-center transition-transform ease-linear"
          style={{
            width: 200,
            height: 200,
            borderColor: corriendo ? "var(--gnosis)" : "var(--borde)",
            transform: `scale(${corriendo ? escala : 0.55})`,
            transitionDuration: `${faseActual.seg}s`,
          }}
        >
          <div className="text-center">
            <p className="display text-sm">{corriendo ? faseActual.nombre : "listo"}</p>
            {corriendo && <p className="mono text-2xl mt-1">{restante}</p>}
          </div>
        </div>
        <button className="btn btn-acento" onClick={() => { setCorriendo(!corriendo); setFase(0); setSegFase(0); }}>
          {corriendo ? "Parar" : "Empezar"}
        </button>
        <p className="text-xs text-[var(--texto2)] max-w-xs text-center">
          Útil como rampa de entrada a los peldaños 3 y 4: cuatro o cinco vueltas y largá el temporizador.
        </p>
      </Card>
    </div>
  );
}

import React, { useEffect, useRef, useState } from "react";

export function Ojo({ size = 22, color = "var(--acento)" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <circle cx="16" cy="16" r="13" stroke={color} strokeWidth="1.5" />
      <path d="M4 16c3.5-4.5 7.5-6.8 12-6.8S24.5 11.5 28 16c-3.5 4.5-7.5 6.8-12 6.8S7.5 20.5 4 16Z" stroke={color} strokeWidth="1.5" />
      <circle cx="16" cy="16" r="3.2" stroke={color} strokeWidth="1.5" />
      <circle cx="16" cy="16" r="1.1" fill={color} />
    </svg>
  );
}

export function Anillo({
  progreso,
  size = 260,
  stroke = 5,
  color = "var(--acento)",
  children,
}: {
  progreso: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--borde)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, Math.max(0, progreso)))}
          style={{ transition: "stroke-dashoffset 0.6s linear" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`card p-5 ${className}`}>{children}</div>;
}

export function Titulo({ children }: { children: React.ReactNode }) {
  return <h2 className="display text-sm text-[var(--texto2)] mb-3">{children}</h2>;
}

export function Modal({
  abierto,
  children,
  onClose,
}: {
  abierto: boolean;
  children: React.ReactNode;
  onClose?: () => void;
}) {
  if (!abierto) return null;
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center p-4"
      style={{ background: "rgba(13,10,20,0.8)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <div className="card p-6 max-w-md w-full aparece" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

/* Modo ritual: pantalla completa, todo desaparece, un toque pide confirmación. */
export function RitualFullscreen({
  activo,
  children,
  onSalir,
}: {
  activo: boolean;
  children: React.ReactNode;
  onSalir: () => void;
}) {
  const [pidiendoSalir, setPidiendoSalir] = useState(false);
  useEffect(() => {
    if (!activo) setPidiendoSalir(false);
  }, [activo]);
  if (!activo) return null;
  return (
    <div
      className="fixed inset-0 z-[100] bg-black grid place-items-center"
      onClick={() => setPidiendoSalir(true)}
    >
      {children}
      {pidiendoSalir && (
        <div className="absolute inset-0 z-[101] grid place-items-center" style={{ background: "rgba(13,10,20,0.85)" }}>
          <div className="card p-6 text-center max-w-xs" onClick={(e) => e.stopPropagation()}>
            <p className="mb-4 text-sm text-[var(--texto2)]">¿Terminar la sesión? Si fue una interrupción, la sesión no cuenta.</p>
            <div className="flex gap-3 justify-center">
              <button className="btn" onClick={() => setPidiendoSalir(false)}>
                Seguir
              </button>
              <button className="btn btn-acento" onClick={onSalir}>
                Terminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* Cronómetro de cuenta regresiva con anillo, pausa y regla de integridad. */
export function Temporizador({
  segundos,
  alTerminar,
  onEstado,
}: {
  segundos: number;
  alTerminar: () => void;
  onEstado?: (s: { corriendo: boolean; transcurrido: number; pausadoLargo: boolean }) => void;
}) {
  const [restante, setRestante] = useState(segundos);
  const [corriendo, setCorriendo] = useState(true);
  const [pausadoDesde, setPausadoDesde] = useState<number | null>(null);
  const [pausadoLargo, setPausadoLargo] = useState(false);
  const terminoRef = useRef(false);

  useEffect(() => {
    setRestante(segundos);
    setCorriendo(true);
    setPausadoDesde(null);
    setPausadoLargo(false);
    terminoRef.current = false;
  }, [segundos]);

  useEffect(() => {
    if (!corriendo) return;
    const id = window.setInterval(() => {
      setRestante((r) => {
        if (r <= 1) {
          window.clearInterval(id);
          if (!terminoRef.current) {
            terminoRef.current = true;
            alTerminar();
          }
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [corriendo, alTerminar]);

  useEffect(() => {
    if (!corriendo && pausadoDesde !== null) {
      const id = window.setInterval(() => {
        const pausa = (Date.now() - pausadoDesde) / 1000;
        if (pausa > 60 && !pausadoLargo) setPausadoLargo(true);
      }, 1000);
      return () => window.clearInterval(id);
    }
  }, [corriendo, pausadoDesde, pausadoLargo]);

  useEffect(() => {
    onEstado?.({ corriendo, transcurrido: segundos - restante, pausadoLargo });
  }, [corriendo, restante, pausadoLargo, segundos, onEstado]);

  const mm = Math.floor(restante / 60).toString().padStart(2, "0");
  const ss = (restante % 60).toString().padStart(2, "0");

  return (
    <div className="grid place-items-center gap-6">
      <div className={corriendo ? "respira" : ""}>
        <Anillo progreso={(segundos - restante) / segundos} size={280}>
          <span className="mono text-6xl" style={{ color: corriendo ? "var(--texto)" : "var(--texto2)" }}>
            {mm}:{ss}
          </span>
        </Anillo>
      </div>
      {pausadoLargo && (
        <p className="text-sm text-[var(--aviso)] text-center max-w-xs">
          Pausa larga detectada. La quietud total hace trampa: se sugiere reiniciar la sesión, pero decidís vos.
        </p>
      )}
      <div className="flex gap-3">
        <button
          className="btn"
          onClick={() => {
            if (corriendo) setPausadoDesde(Date.now());
            else {
              setPausadoDesde(null);
              setPausadoLargo(false);
            }
            setCorriendo(!corriendo);
          }}
        >
          {corriendo ? "Pausar" : "Reanudar"}
        </button>
        <button
          className="btn"
          onClick={() => {
            setRestante(segundos);
            setCorriendo(true);
            setPausadoDesde(null);
            setPausadoLargo(false);
            terminoRef.current = false;
          }}
        >
          Reiniciar
        </button>
      </div>
    </div>
  );
}

export function Vacio({ texto }: { texto: string }) {
  return (
    <p className="text-sm text-[var(--texto2)] text-center py-10 border border-dashed border-[var(--borde)] rounded-xl">
      {texto}
    </p>
  );
}

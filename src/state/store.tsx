import React, { createContext, useContext, useEffect, useReducer } from "react";

export type Quietud = "sí" | "parcial" | "no";
export type TipoEntrada = "sueno" | "practica" | "libre";

export interface Entrada {
  id: string;
  tipo: TipoEntrada;
  fecha: string; // ISO yyyy-mm-dd
  creado: number;
  texto: string;
  tags: string[];
  sentimiento?: string;
  fraseFijaDicha?: boolean;
  vinculo?: string;
  meta?: Record<string, string>;
}

export interface Sesion {
  fecha: string;
  creado: number;
  peldano: number;
  duracionMin: number;
  quietud: Quietud;
  notas?: string;
  trampas?: string;
}

export type EstadoSigilo = "disenado" | "cargado" | "viviendo" | "cumplido" | "archivado";

export interface Sigilo {
  id: string;
  nombre: string;
  metodo: "clasico" | "picto" | "mantra";
  imagen?: string;
  intencionCifrada: string;
  tag?: string;
  estado: EstadoSigilo;
  creado: number;
  fechaCargaPrevista?: string;
  recordatorioDias?: number;
  cargas: { fecha: string; duracionGnosis: number; notas?: string }[];
  resultado?: { texto: string; fecha: string };
}

export interface Criterio {
  [id: string]: boolean;
}

export interface NivelEstado {
  criterios: Criterio;
}

export interface Estado {
  version: 1;
  onboardingHecho: boolean;
  nombreViaje: string;
  fraseCreencia: string;
  camino: {
    niveles: Record<number, NivelEstado>;
  };
  bitacora: Entrada[];
  meditacion: {
    peldanoActual: 1 | 2 | 3 | 4;
    sesiones: Sesion[];
  };
  sigilos: Sigilo[];
  config: {
    duracionDefault: number;
    volumen: number;
    recordatorioDiario?: string;
  };
}

export const estadoInicial: Estado = {
  version: 1,
  onboardingHecho: false,
  nombreViaje: "",
  fraseCreencia: "",
  camino: { niveles: {} },
  bitacora: [],
  meditacion: { peldanoActual: 1, sesiones: [] },
  sigilos: [],
  config: { duracionDefault: 20, volumen: 0.7 },
};

export type Accion =
  | { type: "onboarding"; nombre: string; frase: string }
  | { type: "setFrase"; frase: string }
  | { type: "setPeldano"; peldano: 1 | 2 | 3 | 4 }
  | { type: "addSesion"; sesion: Sesion }
  | { type: "addEntrada"; entrada: Entrada }
  | { type: "borrarEntrada"; id: string }
  | { type: "addSigilo"; sigilo: Sigilo }
  | { type: "addCarga"; id: string; carga: { fecha: string; duracionGnosis: number; notas?: string } }
  | { type: "setEstadoSigilo"; id: string; estado: EstadoSigilo }
  | { type: "setResultado"; id: string; resultado: { texto: string; fecha: string } }
  | { type: "toggleCriterio"; nivel: number; criterio: string }
  | { type: "setConfig"; patch: Partial<Estado["config"]> }
  | { type: "reset" };

function reducer(estado: Estado, accion: Accion): Estado {
  switch (accion.type) {
    case "onboarding":
      return { ...estado, onboardingHecho: true, nombreViaje: accion.nombre, fraseCreencia: accion.frase };
    case "setFrase":
      return { ...estado, fraseCreencia: accion.frase };
    case "setPeldano":
      return { ...estado, meditacion: { ...estado.meditacion, peldanoActual: accion.peldano } };
    case "addSesion":
      return { ...estado, meditacion: { ...estado.meditacion, sesiones: [...estado.meditacion.sesiones, accion.sesion] } };
    case "addEntrada":
      return { ...estado, bitacora: [accion.entrada, ...estado.bitacora] };
    case "borrarEntrada":
      return { ...estado, bitacora: estado.bitacora.filter((e) => e.id !== accion.id) };
    case "addSigilo":
      return { ...estado, sigilos: [accion.sigilo, ...estado.sigilos] };
    case "addCarga":
      return {
        ...estado,
        sigilos: estado.sigilos.map((s) =>
          s.id === accion.id
            ? {
                ...s,
                estado: "viviendo" as EstadoSigilo,
                cargas: [...s.cargas, accion.carga],
              }
            : s
        ),
      };
    case "setEstadoSigilo":
      return { ...estado, sigilos: estado.sigilos.map((s) => (s.id === accion.id ? { ...s, estado: accion.estado } : s)) };
    case "setResultado":
      return { ...estado, sigilos: estado.sigilos.map((s) => (s.id === accion.id ? { ...s, resultado: accion.resultado } : s)) };
    case "toggleCriterio": {
      const nivel = estado.camino.niveles[accion.nivel] ?? { criterios: {} };
      const criterios = { ...nivel.criterios, [accion.criterio]: !nivel.criterios[accion.criterio] };
      return { ...estado, camino: { niveles: { ...estado.camino.niveles, [accion.nivel]: { criterios } } } };
    }
    case "setConfig":
      return { ...estado, config: { ...estado.config, ...accion.patch } };
    case "reset":
      return { ...estadoInicial, onboardingHecho: false };
    default:
      return estado;
  }
}

const CLAVE = "psiconauta.state.v1";

function cargar(): Estado {
  try {
    const raw = localStorage.getItem(CLAVE);
    if (!raw) return estadoInicial;
    const data = JSON.parse(raw);
    if (data?.version !== 1) return estadoInicial;
    return { ...estadoInicial, ...data };
  } catch {
    return estadoInicial;
  }
}

interface Ctx {
  estado: Estado;
  dispatch: React.Dispatch<Accion>;
}

const EstadoCtx = createContext<Ctx | null>(null);

export function EstadoProvider({ children }: { children: React.ReactNode }) {
  const [estado, dispatch] = useReducer(reducer, undefined, cargar);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(estado));
    } catch {
      // almacenamiento lleno o restringido: la app sigue funcionando en memoria
    }
  }, [estado]);

  return <EstadoCtx.Provider value={{ estado, dispatch }}>{children}</EstadoCtx.Provider>;
}

export function useEstado(): Ctx {
  const ctx = useContext(EstadoCtx);
  if (!ctx) throw new Error("useEstado fuera del provider");
  return ctx;
}

export function hoyISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function fechaLarga(iso: string): string {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

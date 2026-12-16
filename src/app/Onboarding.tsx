import { useState } from "react";
import { useEstado } from "../state/store";
import { Ojo } from "../components/ui";
import { Marco, Ornamento, Roseta } from "../components/gotico";

const SUGERENCIAS = [
  "Mi inconsciente me habla y yo escucho",
  "Confío en lo que sé sin saber cómo lo sé",
  "Mis sueños son datos; los registro y los uso",
  "Lo que repito con el cuerpo, el cuerpo lo cree",
];

export default function Onboarding() {
  const { dispatch } = useEstado();
  const [paso, setPaso] = useState(0);
  const [nombre, setNombre] = useState("");
  const [frase, setFrase] = useState("");

  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="max-w-md w-full aparece">
        <div className="flex flex-col items-center gap-3 mb-10">
          <Roseta size={86} className="text-[var(--acento)]" />
          <div className="flex items-center gap-3">
            <Ojo size={22} />
            <h1 className="display text-2xl">Psiconauta</h1>
          </div>
          <Ornamento className="w-40" />
        </div>

        {paso === 0 && (
          <Marco>
            <p className="text-[var(--texto2)] text-sm mb-5">
              Antes de arrancar, dos cosas: un nombre para el viaje y una frase fija de creencia. La frase se repite en
              cada registro de sueño hasta que deje de sonar falsa. Elegí una de abajo o escribí la tuya.
            </p>
            <input className="input mb-3" placeholder="Nombre del viaje (ej: Operación Silencio)" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            <input className="input mb-3" placeholder="Tu frase fija de creencia" value={frase} onChange={(e) => setFrase(e.target.value)} />
            <div className="flex flex-wrap gap-2 mb-5">
              {SUGERENCIAS.map((s) => (
                <button key={s} className={`chip ${frase === s ? "on" : ""}`} onClick={() => setFrase(s)}>
                  {s}
                </button>
              ))}
            </div>
            <button className="btn btn-acento w-full" disabled={!frase.trim()} onClick={() => setPaso(1)}>
              Continuar
            </button>
          </Marco>
        )}

        {paso === 1 && (
          <Marco>
            <p className="text-sm leading-relaxed mb-5">
              Una sola vez, con seriedad: esto es tecnología de tu propia mente, probada por gente que vino antes. No es
              un juego, ni un movimiento de fe, ni un reemplazo de nada. <strong>Si algo te desestabiliza, cortá y
              consultá con un profesional de salud mental.</strong> La app registra y acompaña; no es tu terapeuta.
              Todo lo que escribás acá vive solo en este navegador.
            </p>
            <button className="btn btn-acento w-full" onClick={() => setPaso(2)}>
              Entendido, en serio
            </button>
          </Marco>
        )}

        {paso === 2 && (
          <Marco className="text-center">
            <p className="text-sm text-[var(--texto2)] mb-5">
              Listo. El mapa tiene 23 niveles; los primeros 5 están abiertos y el resto se escribe cuando llegues.
              Empezá por el diario de sueños: es la puerta.
            </p>
            <button
              className="btn btn-acento w-full"
              onClick={() => dispatch({ type: "onboarding", nombre: nombre.trim() || "Sin nombre", frase: frase.trim() })}
            >
              Abrir el mapa
            </button>
          </Marco>
        )}

        <p className="text-center text-xs text-[var(--texto2)] mt-6">
          {paso + 1} / 3 — menos de 90 segundos, prometido
        </p>
      </div>
    </div>
  );
}

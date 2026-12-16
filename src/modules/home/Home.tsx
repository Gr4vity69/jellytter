import { Link } from "react-router-dom";
import { fechaLarga, hoyISO, useEstado } from "../../state/store";
import { Marco, Ornamento, Roseta, Arco } from "../../components/gotico";
import { Titulo, Vacio } from "../../components/ui";
import { NIVELES, criteriosCumplidos, nivelDesbloqueado } from "../../data/camino";

export default function Home() {
  const { estado, dispatch } = useEstado();
  const hoy = hoyISO();

  const proximo = NIVELES.find((n) => nivelDesbloqueado(n.numero, estado) && !criteriosCumplidos(n, estado)) ?? NIVELES[4];
  const sesiones = estado.meditacion.sesiones.length;
  const viviendo = estado.sigilos.filter((s) => s.estado === "viviendo").length;
  const hoyEntradas = estado.bitacora.filter((e) => e.fecha === hoy);

  const agregarRapido = () => {
    const texto = window.prompt("¿Qué querés dejar anotado en la bitácora de hoy?");
    if (!texto?.trim()) return;
    dispatch({
      type: "addEntrada",
      entrada: { id: Math.random().toString(36).slice(2), tipo: "libre", fecha: hoy, creado: Date.now(), texto: texto.trim(), tags: [] },
    });
  };

  const stats: [number, string][] = [
    [sesiones, "sesiones de gnosis"],
    [viviendo, "sigilos viviendo"],
    [estado.bitacora.length, "entradas"],
  ];

  return (
    <div className="grid gap-6">
      <Marco className="text-center">
        <Arco className="text-[var(--oro)] opacity-70 -mt-3 mb-1" />
        <div className="grid justify-items-center gap-2 py-2">
          <Roseta size={120} className="text-[var(--acento)]" />
          <p className="text-[0.7rem] uppercase tracking-[0.25em] text-[var(--texto2)]">{fechaLarga(hoy)}</p>
          <h1 className="display text-2xl">{estado.nombreViaje || "El viaje"}</h1>
          {estado.fraseCreencia && (
            <p className="display text-sm text-[var(--oro)] respira pt-1">“{estado.fraseCreencia}”</p>
          )}
        </div>
        <Arco className="text-[var(--oro)] opacity-40 rotate-180 -mb-3 mt-1" />
      </Marco>

      <div className="grid grid-cols-3 gap-3">
        {stats.map(([n, label]) => (
          <div key={label} className="placa">
            <p className="numeral" style={{ fontSize: "2rem" }}>{n}</p>
            <p className="text-[0.62rem] uppercase tracking-[0.18em] text-[var(--texto2)] mt-1.5">{label}</p>
          </div>
        ))}
      </div>

      <Marco>
        <p className="display text-[0.68rem] text-[var(--texto2)] mb-1">próxima práctica</p>
        <Ornamento className="max-w-[110px] mb-4" />
        <div className="flex items-start gap-5">
          <span className="numeral shrink-0" style={{ fontSize: "3.2rem" }}>{proximo.numero}</span>
          <div className="min-w-0">
            <p className="font-semibold leading-snug">{proximo.escrito ? proximo.titulo : "Capítulo por escribir"}</p>
            <p className="text-sm text-[var(--texto2)] mt-1 leading-relaxed">{proximo.resumen}</p>
          </div>
        </div>
        <div className="flex gap-3 flex-wrap mt-5">
          {proximo.practicar && (
            <Link to={proximo.practicar.destino} className="btn btn-acento">
              {proximo.practicar.label}
            </Link>
          )}
          <Link to={`/camino/${proximo.numero}`} className="btn">
            Ver la lección ▸
          </Link>
        </div>
      </Marco>

      <Marco>
        <Titulo>Hoy en la bitácora</Titulo>
        {hoyEntradas.length === 0 ? (
          <Vacio texto="Todavía no registraste nada hoy. Un fragmento de sueño vale." />
        ) : (
          <ul className="grid gap-2">
            {hoyEntradas.map((e) => (
              <li key={e.id} className="text-sm border-l-2 border-[var(--borde)] pl-3 text-[var(--texto2)] line-clamp-2">
                {e.texto}
              </li>
            ))}
          </ul>
        )}
        <button className="btn mt-4" onClick={agregarRapido}>
          ✒ Anotar algo ahora
        </button>
      </Marco>
    </div>
  );
}

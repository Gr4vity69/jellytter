import { Link } from "react-router-dom";
import { fechaLarga, hoyISO, useEstado } from "../../state/store";
import { Card, Titulo, Vacio } from "../../components/ui";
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

  return (
    <div className="grid gap-5">
      <div>
        <p className="text-xs text-[var(--texto2)] mb-1">{fechaLarga(hoy)}</p>
        <h1 className="display text-2xl">{estado.nombreViaje || "El viaje"}</h1>
        {estado.fraseCreencia && (
          <p className="mt-3 text-[var(--oro)] display text-sm respira">“{estado.fraseCreencia}”</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card className="!p-4 text-center">
          <p className="mono text-2xl">{sesiones}</p>
          <p className="text-xs text-[var(--texto2)] mt-1">sesiones de gnosis</p>
        </Card>
        <Card className="!p-4 text-center">
          <p className="mono text-2xl">{viviendo}</p>
          <p className="text-xs text-[var(--texto2)] mt-1">sigilos viviendo</p>
        </Card>
        <Card className="!p-4 text-center">
          <p className="mono text-2xl">{estado.bitacora.length}</p>
          <p className="text-xs text-[var(--texto2)] mt-1">entradas totales</p>
        </Card>
      </div>

      <Card>
        <Titulo>Próxima práctica</Titulo>
        <p className="text-sm font-semibold mb-1">
          Nivel {proximo.numero} — {proximo.titulo}
        </p>
        <p className="text-sm text-[var(--texto2)] mb-4">{proximo.resumen}</p>
        <div className="flex gap-3 flex-wrap">
          {proximo.practicar && (
            <Link to={proximo.practicar.destino} className="btn btn-acento">
              {proximo.practicar.label}
            </Link>
          )}
          <Link to={`/camino/${proximo.numero}`} className="btn">
            Ver la lección
          </Link>
        </div>
      </Card>

      <Card>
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
          Anotar algo ahora
        </button>
      </Card>
    </div>
  );
}

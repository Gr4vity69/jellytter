import { Link, useNavigate, useParams } from "react-router-dom";
import { useEstado } from "../../state/store";
import { Card, Titulo } from "../../components/ui";
import { Ornamento } from "../../components/gotico";
import { NIVELES, RANGOS, criteriosCumplidos, nivelDef, nivelDesbloqueado, rangoDe, type NivelDef } from "../../data/camino";

function criterioRespaldo(def: NivelDef, criterioId: string, estado: ReturnType<typeof useEstado>["estado"]) {
  const c = def.criterios.find((x) => x.id === criterioId);
  return c?.auto ? c.auto(estado) : null;
}

export default function Camino() {
  const { nivel } = useParams();
  const navigate = useNavigate();
  const { estado, dispatch } = useEstado();

  if (nivel === undefined) {
    return (
      <div className="grid gap-8">
        <div>
          <h1 className="display text-2xl mb-1">El camino</h1>
          <Ornamento className="max-w-[130px] mb-3" />
          <p className="text-sm text-[var(--texto2)]">
            23 niveles, 5 rangos. Un nivel se domina con datos, no con intenciones.
          </p>
        </div>
        {RANGOS.map((rango) => (
          <section key={rango.nombre}>
            <Titulo>
              {rango.nombre} — niveles {rango.desde} a {rango.hasta}
            </Titulo>
            <div className="grid gap-3">
              {Array.from({ length: rango.hasta - rango.desde + 1 }, (_, i) => rango.desde + i).map((n) => {
                const def = nivelDef(n);
                const desbloqueado = nivelDesbloqueado(n, estado);
                const dominado = criteriosCumplidos(def, estado);
                return (
                  <button
                    key={n}
                    disabled={!desbloqueado}
                    onClick={() => navigate(`/camino/${n}`)}
                    className={`menuitem ${dominado ? "activo" : ""}`}
                  >
                    <span
                      className="numeral w-9 text-center shrink-0"
                      style={{ fontSize: "1.6rem", color: dominado ? "var(--gnosis)" : desbloqueado ? "var(--oro)" : "var(--texto2)" }}
                    >
                      {dominado ? "✓" : n}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold">
                        {def.escrito ? def.titulo : "Este nivel se abre cuando llegues"}
                      </span>
                      <span className="block text-xs text-[var(--texto2)] mt-0.5">
                        {desbloqueado ? (def.escrito ? def.resumen : "🔒 El capítulo se escribe con tu práctica, no de antemano") : "Bloqueado: dominá el nivel anterior"}
                      </span>
                    </span>
                    <span className="menu-flecha">▸</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    );
  }

  const n = parseInt(nivel, 10);
  const def = nivelDef(n);
  const desbloqueado = nivelDesbloqueado(n, estado);
  const dominado = criteriosCumplidos(def, estado);
  const marca = estado.camino.niveles[n]?.criterios ?? {};

  if (!desbloqueado) {
    return (
      <div className="grid gap-4 place-items-center py-20 text-center">
        <p className="text-4xl">🔒</p>
        <p className="text-sm text-[var(--texto2)] max-w-sm">
          Este nivel se abre con la práctica del anterior. La app es jueza honesta: primero los criterios, después la
          puerta.
        </p>
        <Link to="/camino" className="btn">
          Volver al mapa
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <div>
        <Link to="/camino" className="text-xs text-[var(--texto2)] hover:text-[var(--acento)]">
          ← el camino
        </Link>
        <p className="text-xs text-[var(--texto2)] mt-3">
          Nivel {n} · {rangoDe(n)}
        </p>
        <div className="flex items-center gap-4 mt-1">
          <span className="numeral" style={{ fontSize: "2.8rem" }}>{n}</span>
          <div className="min-w-0">
            <h1 className="display text-2xl leading-tight">{def.titulo}</h1>
            <Ornamento className="max-w-[110px] mt-2" />
          </div>
        </div>
        {dominado && (
          <p className="text-xs mt-2" style={{ color: "var(--gnosis)" }}>
            ✓ nivel dominado — los criterios están cumplidos
          </p>
        )}
      </div>

      {def.escrito ? (
        <>
          <Card className="grid gap-4">
            {def.leccion.map((p, i) => (
              <p key={i} className="text-sm leading-relaxed">
                {p}
              </p>
            ))}
          </Card>

          <Card>
            <Titulo>La práctica</Titulo>
            <ol className="grid gap-2">
              {def.practica.map((p, i) => (
                <li key={i} className="text-sm leading-relaxed flex gap-3">
                  <span className="mono text-[var(--acento)] shrink-0">{i + 1}.</span>
                  {p}
                </li>
              ))}
            </ol>
            {def.practicar && (
              <Link to={def.practicar.destino} className="btn btn-acento mt-4">
                {def.practicar.label}
              </Link>
            )}
          </Card>

          <Card>
            <Titulo>Criterios de avance</Titulo>
            <p className="text-xs text-[var(--texto2)] mb-4">
              La app muestra el registro que respalda cada criterio. Marcar sin datos es hacerte trampa, y el único
              perjudicado sos vos.
            </p>
            <ul className="grid gap-3">
              {def.criterios.map((c) => {
                const respaldo = criterioRespaldo(def, c.id, estado);
                const cumplido = respaldo?.cumplido;
                return (
                  <li key={c.id}>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={marca[c.id] === true}
                        onChange={() => dispatch({ type: "toggleCriterio", nivel: n, criterio: c.id })}
                        className="mt-0.5 accent-[var(--acento)]"
                      />
                      <span className="text-sm">
                        {c.texto}
                        {respaldo && (
                          <span className="block text-xs mt-0.5" style={{ color: cumplido ? "var(--gnosis)" : "var(--texto2)" }}>
                            {cumplido ? "✓ " : ""}
                            {respaldo.progreso}
                          </span>
                        )}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </Card>
        </>
      ) : (
        <Card className="text-center py-16">
          <p className="text-4xl mb-4">🔒</p>
          <p className="text-sm text-[var(--texto2)] max-w-sm mx-auto">
            Este nivel se abre cuando llegues. El contenido se escribe con tu práctica, no de antemano — inventarlo
            ahora sería humo.
          </p>
        </Card>
      )}
    </div>
  );
}

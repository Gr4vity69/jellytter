import { useMemo, useState } from "react";
import { hoyISO, uid, useEstado, type Entrada, type TipoEntrada } from "../../state/store";
import { Card, Titulo, Vacio } from "../../components/ui";
import { Ornamento } from "../../components/gotico";

const SENTIMIENTOS = ["calma", "ansia", "vergüenza", "alegría", "miedo", "confusión", "euforia", "nostalgia"];

export default function Bitacora() {
  const { estado, dispatch } = useEstado();
  const [tipoNuevo, setTipoNuevo] = useState<TipoEntrada>("sueno");
  const [texto, setTexto] = useState("");
  const [tags, setTags] = useState("");
  const [sentimiento, setSentimiento] = useState<string | null>(null);
  const [fraseDicha, setFraseDicha] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<TipoEntrada | "todas">("todas");
  const [verTemas, setVerTemas] = useState(false);

  const agregar = () => {
    if (!texto.trim()) return;
    const entrada: Entrada = {
      id: uid(),
      tipo: tipoNuevo,
      fecha: hoyISO(),
      creado: Date.now(),
      texto: texto.trim(),
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      sentimiento: tipoNuevo === "sueno" && sentimiento ? sentimiento : undefined,
      fraseFijaDicha: tipoNuevo === "sueno" ? fraseDicha : undefined,
    };
    dispatch({ type: "addEntrada", entrada });
    setTexto("");
    setTags("");
    setSentimiento(null);
    setFraseDicha(false);
  };

  const filtradas = useMemo(() => {
    const q = busqueda.toLowerCase();
    return estado.bitacora.filter(
      (e) =>
        (filtroTipo === "todas" || e.tipo === filtroTipo) &&
        (q === "" || e.texto.toLowerCase().includes(q) || e.tags.some((t) => t.toLowerCase().includes(q)))
    );
  }, [estado.bitacora, busqueda, filtroTipo]);

  const temas = useMemo(() => {
    const conteo = new Map<string, { n: number; reciente: string }>();
    estado.bitacora.forEach((e) =>
      e.tags.forEach((t) => {
        const prev = conteo.get(t);
        conteo.set(t, { n: (prev?.n ?? 0) + 1, reciente: prev && prev.reciente > e.fecha ? prev.reciente : e.fecha });
      })
    );
    return [...conteo.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 12);
  }, [estado.bitacora]);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="display text-2xl mb-1">Bitácora</h1>
        <Ornamento className="max-w-[130px] mb-3" />
        <p className="text-sm text-[var(--texto2)]">Lo que no se registra no pasó. Todo queda en este navegador.</p>
      </div>

      <Card className="grid gap-3">
        <Titulo>Nueva entrada</Titulo>
        <div className="flex gap-2">
          {([["sueno", "Sueño"], ["libre", "Libre / reflexión"]] as [TipoEntrada, string][]).map(([t, l]) => (
            <button key={t} className={`chip ${tipoNuevo === t ? "on" : ""}`} onClick={() => setTipoNuevo(t)}>
              {l}
            </button>
          ))}
        </div>
        <textarea className="input" rows={3} placeholder={tipoNuevo === "sueno" ? "Al despertar, antes de tocar el teléfono…" : "Lo que surja…"} value={texto} onChange={(e) => setTexto(e.target.value)} />
        {tipoNuevo === "sueno" && (
          <>
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-xs text-[var(--texto2)]">sentimiento al despertar:</span>
              {SENTIMIENTOS.map((s) => (
                <button key={s} className={`chip ${sentimiento === s ? "on" : ""}`} onClick={() => setSentimiento(sentimiento === s ? null : s)}>
                  {s}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-3 text-sm cursor-pointer">
              <input type="checkbox" checked={fraseDicha} onChange={(e) => setFraseDicha(e.target.checked)} className="accent-[var(--acento)]" />
              Dije mi frase fija: <span className="text-[var(--oro)]">“{estado.fraseCreencia}”</span>
            </label>
          </>
        )}
        <input className="input" placeholder="tags separados por coma (ej: agua, casa abuela, vuelo)" value={tags} onChange={(e) => setTags(e.target.value)} />
        <button className="btn btn-acento w-fit" disabled={!texto.trim()} onClick={agregar}>
          Registrar
        </button>
      </Card>

      <div className="flex gap-2 flex-wrap items-center">
        <input className="input !w-auto flex-1 min-w-40" placeholder="buscar en la bitácora…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        {(["todas", "sueno", "practica", "libre"] as const).map((t) => (
          <button key={t} className={`chip ${filtroTipo === t ? "on" : ""}`} onClick={() => setFiltroTipo(t)}>
            {t === "todas" ? "todas" : t === "sueno" ? "sueños" : t === "practica" ? "prácticas" : "libres"}
          </button>
        ))}
        <button className={`chip ${verTemas ? "on" : ""}`} onClick={() => setVerTemas(!verTemas)}>
          temas recurrentes
        </button>
      </div>

      {verTemas && (
        <Card>
          <Titulo>Temas recurrentes</Titulo>
          {temas.length === 0 ? (
            <Vacio texto="Sin tags todavía. Los temas recurrentes se arman solos cuando etiquetás." />
          ) : (
            <ul className="grid gap-2">
              {temas.map(([tag, { n, reciente }]) => (
                <li key={tag} className="flex items-center gap-3 text-sm">
                  <span className="w-40 truncate">{tag}</span>
                  <div className="flex-1 h-2 rounded-full bg-[var(--superficie2)] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.min(100, n * 12)}%`, background: "var(--acento)", opacity: 0.7 }}
                    />
                  </div>
                  <span className="mono text-xs text-[var(--texto2)] w-20 text-right">
                    {n}× · {reciente.slice(5)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <div className="grid gap-3">
        {filtradas.length === 0 ? (
          <Vacio texto="Nada por acá con esos filtros." />
        ) : (
          filtradas.map((e) => (
            <Card key={e.id} className="!p-4">
              <div className="flex items-center gap-3 text-xs text-[var(--texto2)] mb-2">
                <span
                  className="chip !py-0.5 !px-2 !cursor-default"
                  style={{ borderColor: e.tipo === "sueno" ? "var(--oro)" : e.tipo === "practica" ? "var(--gnosis)" : "var(--borde)" }}
                >
                  {e.tipo === "sueno" ? "sueño" : e.tipo === "practica" ? "práctica" : "libre"}
                </span>
                <span>{e.fecha}</span>
                {e.sentimiento && <span>· {e.sentimiento}</span>}
                {e.fraseFijaDicha && <span style={{ color: "var(--oro)" }}>· frase dicha ✓</span>}
                <button
                  className="ml-auto hover:text-[var(--aviso)]"
                  onClick={() => dispatch({ type: "borrarEntrada", id: e.id })}
                  title="borrar"
                >
                  ✕
                </button>
              </div>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{e.texto}</p>
              {e.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {e.tags.map((t) => (
                    <span key={t} className="chip !py-0.5 !px-2 !cursor-default">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

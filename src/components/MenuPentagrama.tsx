import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Ojo } from "./ui";

const R = 112;
const C = 150;

const ITEMS = [
  { to: "/", label: "Hoy" },
  { to: "/camino", label: "Camino" },
  { to: "/gnosis", label: "Gnosis" },
  { to: "/sigilos", label: "Sigilos" },
  { to: "/bitacora", label: "Bitácora" },
];

function Icono({ to }: { to: string }) {
  const props = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (to) {
    case "/":
      return <Ojo size={22} color="currentColor" />;
    case "/camino":
      return (
        <svg {...props}>
          <path d="M3.5 19h5l3-5 4 2 4.5-9.5" />
          <circle cx="20" cy="6.5" r="1.4" />
        </svg>
      );
    case "/gnosis":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="12" cy="12" r="0.9" fill="currentColor" />
        </svg>
      );
    case "/sigilos":
      return (
        <svg {...props}>
          <path d="M12 3.5v17M4.6 7.75l14.8 8.5M19.4 7.75l-14.8 8.5" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <rect x="5" y="3.5" width="14" height="17" rx="2" />
          <path d="M9.5 3.5v17M12.5 8h4M12.5 11.5h4" />
        </svg>
      );
  }
}

export default function MenuPentagrama() {
  const [abierto, setAbierto] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const cerrarConEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    addEventListener("keydown", cerrarConEsc);
    return () => removeEventListener("keydown", cerrarConEsc);
  }, []);

  const verts = ITEMS.map((_, i) => {
    const a = ((-90 + i * 72) * Math.PI) / 180;
    return { x: C + R * Math.cos(a), y: C + R * Math.sin(a) };
  });
  const star = verts.map((v, i) => {
    const n = verts[(i + 2) % 5];
    return `M${v.x.toFixed(1)} ${v.y.toFixed(1)} L${n.x.toFixed(1)} ${n.y.toFixed(1)}`;
  });

  return (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center pointer-events-none">
      {abierto && (
        <div
          className="fixed inset-0 z-40 pointer-events-auto"
          style={{ background: "rgba(13,10,20,0.55)", backdropFilter: "blur(2px)" }}
          onClick={() => setAbierto(false)}
        />
      )}

      <div
        className={`relative z-50 transition-all duration-300 ${abierto ? "opacity-100 translate-y-0 scale-100 pointer-events-auto" : "opacity-0 translate-y-8 scale-90 pointer-events-none"}`}
        style={{ marginBottom: 52, transformOrigin: "bottom center" }}
      >
        <div className="relative" style={{ width: 300, height: 300 }}>
          <svg width="300" height="300" viewBox="0 0 300 300" className="absolute inset-0 pointer-events-none">
            <g className="rotar" style={{ transformOrigin: "150px 150px" }}>
              <circle cx={C} cy={C} r={R + 22} fill="none" stroke="#2b2440" strokeWidth="1" strokeDasharray="2 8" />
            </g>
            <circle cx={C} cy={C} r={R + 4} fill="rgba(13,10,20,0.88)" stroke="#2b2440" strokeWidth="1.2" />
            <g className="plineas" stroke="rgba(167,139,250,0.45)" strokeWidth="1">
              {star.map((d, i) => (
                <path key={i} d={d} fill="none" style={{ animationDelay: `${0.1 + i * 0.09}s` }} />
              ))}
            </g>
            <circle cx={C} cy={C} r="27" fill="#0d0a14" stroke="#2b2440" />
          </svg>

          <div className="absolute pointer-events-none respira" style={{ left: C, top: C, transform: "translate(-50%,-50%)" }}>
            <Ojo size={26} />
          </div>

          {ITEMS.map((item, i) => {
            const activo = location.pathname === item.to;
            return (
              <div
                key={item.to}
                className="absolute"
                style={{ left: verts[i].x, top: verts[i].y, transform: "translate(-50%,-50%)", animation: `aparece 0.35s ease-out ${0.15 + i * 0.07}s backwards` }}
              >
                <button
                  className={`pitem ${activo ? "activo" : ""}`}
                  onClick={() => {
                    navigate(item.to);
                    setAbierto(false);
                  }}
                  aria-label={item.label}
                >
                  <Icono to={item.to} />
                  <span className="plabel">{item.label}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <button
        className={`notch pointer-events-auto ${abierto ? "abierta" : ""}`}
        onClick={() => setAbierto(!abierto)}
        aria-label="menú"
        title="menú"
      >
        <span style={{ transform: abierto ? "rotate(180deg)" : "none", transition: "transform .4s var(--jelly), opacity .3s", display: "grid" }}>
          <Ojo size={20} color={abierto ? "var(--acento)" : "var(--texto2)"} />
        </span>
      </button>
    </div>
  );
}

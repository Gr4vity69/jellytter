import { HashRouter, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { EstadoProvider, useEstado } from "../state/store";
import { Ojo } from "../components/ui";
import Onboarding from "./Onboarding";
import Home from "../modules/home/Home";
import Camino from "../modules/camino/Camino";
import Gnosis from "../modules/gnosis/Gnosis";
import Sigilos from "../modules/sigilos/Sigilos";
import Bitacora from "../modules/bitacora/Bitacora";

const LINKS = [
  { to: "/", label: "Hoy" },
  { to: "/camino", label: "Camino" },
  { to: "/gnosis", label: "Gnosis" },
  { to: "/sigilos", label: "Sigilos" },
  { to: "/bitacora", label: "Bitácora" },
];

function Layout() {
  const { estado } = useEstado();
  const location = useLocation();

  if (!estado.onboardingHecho) return <Onboarding />;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-[var(--borde)]" style={{ background: "rgba(13,10,20,0.85)", backdropFilter: "blur(12px)" }}>
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-6">
          <NavLink to="/" className="flex items-center gap-3 shrink-0">
            <Ojo size={20} />
            <span className="display text-xs">Psiconauta</span>
          </NavLink>
          <nav className="flex gap-1 overflow-x-auto ml-auto">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg text-sm whitespace-nowrap transition-colors ${
                    isActive || (isActive === false && location.pathname === l.to)
                      ? "text-[var(--acento)] bg-[rgba(167,139,250,0.08)]"
                      : "text-[var(--texto2)] hover:text-[var(--texto)]"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-8">
        <div key={location.pathname} className="aparece">
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/camino" element={<Camino />} />
            <Route path="/camino/:nivel" element={<Camino />} />
            <Route path="/gnosis" element={<Gnosis />} />
            <Route path="/sigilos" element={<Sigilos />} />
            <Route path="/bitacora" element={<Bitacora />} />
          </Routes>
        </div>
      </main>
      <footer className="border-t border-[var(--borde)] py-4 px-4">
        <p className="max-w-3xl mx-auto text-xs text-[var(--texto2)] leading-relaxed">
          Esto es tecnología de tu propia mente. Si algo te desestabiliza: profesional de salud mental. La app es
          herramienta, no terapeuta. Todo vive en este navegador; no sale nada a ninguna nube.
        </p>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <EstadoProvider>
      <div className="grano">
        <HashRouter>
          <Layout />
        </HashRouter>
      </div>
    </EstadoProvider>
  );
}

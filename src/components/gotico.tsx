import React from "react";

/* Kit de ornamentación gótica: line-art SVG propio, sin assets externos. */

export function Esquina({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={`esquina ${className}`} style={style} aria-hidden>
      <path d="M27 3H11Q3 3 3 11v16" stroke="currentColor" strokeWidth="1.2" />
      <path d="M27 8H13Q8 8 8 13v14" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <rect x="12.6" y="0.6" width="4.8" height="4.8" transform="rotate(45 15 3)" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Marco({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`marco ${className}`}>
      <Esquina style={{ top: 6, left: 6 }} />
      <Esquina style={{ top: 6, right: 6, transform: "scaleX(-1)" }} />
      <Esquina style={{ bottom: 6, left: 6, transform: "scaleY(-1)" }} />
      <Esquina style={{ bottom: 6, right: 6, transform: "scale(-1,-1)" }} />
      <div className="relative">{children}</div>
    </div>
  );
}

/* Banda superior con arco ojival y florón central. */
export function Arco({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 26"
      preserveAspectRatio="none"
      className={`w-full h-6 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden
    >
      <path d="M0 24 H168 Q182 24 188 13 Q194 3 200 3 Q206 3 212 13 Q218 24 232 24 H400" />
      <path d="M200 3 V0.5" strokeWidth="1" />
      <circle cx="200" cy="9" r="2.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

/* Roseta: ventana circular de 8 pétalos. */
export function Roseta({ size = 130, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      className={`respira ${className}`}
      aria-hidden
    >
      <circle cx="60" cy="60" r="57" />
      <circle cx="60" cy="60" r="46" opacity="0.55" />
      {Array.from({ length: 8 }).map((_, i) => (
        <ellipse key={i} cx="60" cy="27" rx="8.5" ry="15" transform={`rotate(${i * 45} 60 60)`} />
      ))}
      <circle cx="60" cy="60" r="11" />
      <circle cx="60" cy="60" r="4.5" />
      <circle cx="60" cy="60" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Ornamento({ glifo = "❖", className = "" }: { glifo?: string; className?: string }) {
  return (
    <div className={`ornamento ${className}`} style={{ color: "var(--oro)" }} aria-hidden>
      {glifo}
    </div>
  );
}

# PSICONAUTA

Equipo de campo para la práctica de magia del caos: temporizador de gnosis con audio sintetizado, creador y bóveda de sigilos, bitácora mágica y diario de sueños, y un tutor guiado que presenta el camino por niveles con criterios de avance verificables.

**Local primero.** Sin cuentas, sin nube, sin analytics: todo persiste en tu navegador (localStorage). El audio se sintetiza en tiempo real con Web Audio API, sin archivos externos.

## Uso

La app se despliega sola a GitHub Pages con cada push a `main` (requiere activar Pages con fuente "GitHub Actions" en *Settings → Pages*).

Para correrla en local:

```bash
npm install
npm run dev      # desarrollo
npm run build    # producción en dist/
```

## Estructura

```
src/
  app/            router, layout, onboarding
  modules/
    camino/       tutor guiado: 23 niveles, 5 rangos
    gnosis/       temporizador, audio (ruidos + binaurales), respiración
    sigilos/      creador multi-método, bóveda, ritual de carga
    bitacora/     entradas: sueños, prácticas, libres; temas recurrentes
    home/         pantalla "hoy"
  components/     UI compartida (anillo, cronómetro, modo ritual)
  data/           contenido de las lecciones y criterios
  lib/            motor de audio, generadores de sigilos
  state/          reducer + persistencia (psiconauta.state.v1)
```

## Estado del proyecto

- **Fases 1-3** del roadmap: columna vertebral, audio + bitácora, sigilos con ritual de carga.
- **Pendiente** (fases 4-5): PWA offline, runner de rituales genérico, visualizador de círculo, trainer de imagen residual del nivel 3, gráficos de progreso, onboarding avanzado.

## Nota

Esto es tecnología de tu propia mente. Si algo te desestabiliza: profesional de salud mental. La app es herramienta, no terapeuta.

---

La demo anterior (`demo/`) sigue disponible: era el experimento de UI jelly que dio origen a este repo.

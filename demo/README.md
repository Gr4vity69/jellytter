# 🍮 Jellytter

Demo de una red social "jelly": un feed tipo Twitter con exceso de animaciones pero sensación ultra responsive.

## Cómo probarla

Es un solo archivo autocontenido, sin dependencias ni build:

1. Descarga `index.html` (botón *Code → Download ZIP*, o ábrelo y guárdalo).
2. Ábrelo con doble click en tu navegador.

También puedes servirlo localmente: `python3 -m http.server` y abrir `http://localhost:8000`.

## Qué tiene

- **Squash & stretch por velocidad de scroll**: cada tweet cuelga de un resorte físico propio (rigidez aleatoria por tarjeta) que lo estira y aplasta según qué tan rápido te deslizas, con un toque de `skewY`.
- **Overscroll elástico**: al llegar al tope o al fondo y seguir haciendo scroll, el feed se estira como banda y rebota de vuelta.
- **Feed infinito**: al acercarte al final aparecen más posts con animación de rebote.
- **Likes** ❤️ con explosión de partículas, retweets que giran y contadores con "bump" squishy.
- **Logo que se estira** con la velocidad del scroll, switch "Para ti / Siguiendo" con thumb elástico, tab bar flotante con glow deslizante, cursor "goo" que se estira con la velocidad del mouse.
- **Publicar**: escribe algo y presiona *Publicar* para ver tu post entrar con boing y confetti.
- **Easter egg**: haz click en el logo 🍮.
- Respeta `prefers-reduced-motion`.

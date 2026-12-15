# Pizarra táctica

Página para analizar fútbol sobre tus propios videos. Todo corre en tu navegador (Chrome recomendado); los videos no se suben a ningún servidor.

**Manual:** pausa el video y dibuja pases, carreras, líneas, zonas, círculos, foco y texto. Cada jugada dibujada congela el video los segundos que elijas. Recorta y exporta un MP4 con audio.

**Automático:** marca la cancha (4 o más puntos), analiza el recorte y la página detecta jugadores, los sigue, separa los equipos por color de camiseta y calcula posesión, pases, espacio, forma del equipo, línea defensiva, velocidades y mapas de calor, con cancha 2D. Todo se puede corregir a mano (mover, agregar, quitar jugadores y marcar el balón).

Límites: mide solo lo que sale en cámara; la detección usa un modelo general (no entrenado en fútbol) y el balón casi nunca se detecta solo; la posesión y los pases son aproximados. La detección necesita abrir la página desde su dirección web (no desde el archivo) y un navegador con WebGPU.

## Componentes de terceros (carpeta `lib/`)

- RF-DETR Small, pesos COCO exportados a ONNX (Apache-2.0): <https://huggingface.co/tuxracer/coco-rfdetr-small> (revisión `fe19ed78`), basado en <https://github.com/roboflow/rf-detr>
- onnxruntime-web 1.31.1 (MIT)
- OpenCV.js 4.10.0 (Apache-2.0)

Las licencias están en `lib/LICENSE-*.txt`.

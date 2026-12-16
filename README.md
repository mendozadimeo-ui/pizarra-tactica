# Tactical board (English)

A page for analysing football on your own videos. Everything runs in your browser (Chrome recommended); videos are never uploaded.

**Manual:** pause the video and draw passes, runs, lines, zones, circles, spotlight and text. Each drawn moment freezes the video for as many seconds as you choose. Trim and export an MP4 with audio.

**Automatic:** mark the pitch (4+ points), analyse the trim, and the page detects players, tracks them, splits the teams by shirt colour and computes possession, passes, space control, team shape, defensive line, speeds and heatmaps, with a 2D pitch. Everything can be corrected by hand.

When you open a video you can cut it to the part you need (e.g. 0:33 to 2:29). Images (JPG/PNG) can be opened and drawn on. Long analyses can be done in parts and are saved in the browser.

Use the **EN/ES** button in the header to switch language.

Limits: it only measures what is on camera; detection uses a general model (not football-trained) and the ball is almost never detected on its own, so possession and passes are approximate. Detection needs the page opened from its web address and a WebGPU browser. On an integrated-GPU laptop, expect roughly 19 s of analysis per second of video.

---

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

**Cortar e imágenes:** al abrir un video puedes cortarlo al tramo que necesitas (ej. 0:33 a 2:29); también se abren imágenes para dibujar encima. El análisis largo se puede hacer por partes y queda guardado en el navegador.

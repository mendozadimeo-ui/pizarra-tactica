/* Español / English. Las cadenas de la página están en español; en inglés se traducen al mostrarlas. */
(function(){
"use strict";
const D={
"Abrir video o imagen":"Open video or image","Arrastra aquí un video o una imagen.":"Drag a video or an image here.",
"Nada se sube a internet: se abre solo en tu computador.":"Nothing is uploaded: it opens only on your computer.",
"Cortar antes de empezar":"Cut before you start","Escribe el tramo que quieres editar (ej. 0:33 a 2:29).":"Type the part you want to edit (e.g. 0:33 to 2:29).",
"Escribe el tramo que quieres editar (ej.":"Type the part you want to edit (e.g.","0:33 a 2:29).":"0:33 to 2:29).",
"Desde":"From","Hasta":"To","Cortar":"Cut","Usar todo el video":"Use whole video","✂ Cortar video":"✂ Cut video",
"Escribe los tiempos así: 0:33 o 2:29.":"Type the times like this: 0:33 or 2:29.",
"El final debe ser mayor que el inicio y no pasar la duración del video.":"The end must be after the start and within the video's length.",
"Video cortado.":"Video cut.","No pude abrir esa imagen. Usa JPG o PNG.":"I couldn't open that image. Use JPG or PNG.",
"Con una imagen usa «Guardar imagen».":"With an image, use “Save image”.",
"El análisis automático es para videos; en una imagen puedes dibujar.":"Automatic analysis is for videos; on an image you can draw.",
"Análisis detenido: guardé lo que alcanzó a analizar.":"Analysis stopped: I saved what was analyzed.",
"Borrar análisis":"Delete analysis","¿Borrar el análisis de este video?":"Delete the analysis of this video?",
"No pude guardar el análisis en este navegador: usa «Guardar proyecto».":"I couldn't save the analysis in this browser: use “Save project”.",
"Pizarra: análisis táctico de fútbol":"Tactical board: football analysis",
"Pizarra táctica":"Tactical board","Video":"Video","Pizarra":"Board",
"Abrir video":"Open video","Guardar imagen":"Save image","Guardar proyecto":"Save project","Abrir proyecto":"Open project",
"Mover":"Move","Pase":"Pass","Carrera":"Run","Unir línea":"Link line","Zona":"Zone","Círculo":"Circle","Foco":"Spotlight","Texto":"Text","Lápiz":"Pen",
"L: clic en cada jugador, doble clic para terminar":"L: click each player, double-click to finish",
"Z: clic en cada esquina, doble clic para terminar":"Z: click each corner, double-click to finish",
"O: arrastra desde los pies":"O: drag from the feet","F: arrastra desde los pies":"F: drag from the feet",
"Color":"Color","Grosor":"Thickness","Fino":"Thin","Medio":"Medium","Grueso":"Thick",
"Deshacer":"Undo","Rehacer":"Redo","Borrar selección":"Delete selection","Limpiar":"Clear","Colocar equipos":"Place teams",
"Arrastra aquí un video o usa «Abrir video».":"Drag a video here or use “Open video”.",
"El video no se sube a internet: se abre solo en tu computador.":"The video is not uploaded: it opens only on your computer.",
"Pausa en una jugada y dibuja encima.":"Pause on a play and draw over it.",
"Momentos dibujados":"Drawn moments",
"Pausa el video y dibuja: el momento aparece aquí. Al reproducir, el video se congela en él.":"Pause the video and draw: the moment appears here. When playing, the video freezes on it.",
"▶ Reproducir":"▶ Play","⏸ Pausar":"⏸ Pause","‹ cuadro":"‹ frame","cuadro ›":"frame ›",
"Posición del video":"Video position","Sonido":"Sound","Velocidad":"Speed",
"Recorte:":"Trim:","Inicio aquí":"Start here","Final aquí":"End here","todo el video":"whole video","Exportar video":"Export video","Cancelar":"Cancel",
"Nombre (ej. salida de balón)":"Name (e.g. build-up)","Segundos congelado":"Seconds frozen","Borrar":"Delete","Texto:":"Text:",
"No se pudo reproducir este video.":"This video could not be played.",
"Recuperé tus dibujos anteriores de este video.":"I restored your earlier drawings for this video.",
"Tu navegador no puede abrir este formato. Convierte el video a MP4 (H.264).":"Your browser can't open this format. Convert the video to MP4 (H.264).",
"Primero abre un video.":"Open a video first.",
"Proyecto cargado.":"Project loaded.","Ese archivo no es un proyecto válido.":"That file is not a valid project.",
"Este navegador no puede exportar video. Usa Chrome.":"This browser can't export video. Use Chrome.",
"Video exportado a tu carpeta de descargas (con audio).":"Video exported to your downloads folder (with audio).",
"Video exportado a tu carpeta de descargas (sin audio).":"Video exported to your downloads folder (no audio).",
"Exportando en tiempo real. No cambies de pestaña.":"Exporting in real time. Don't switch tabs.",
"Haz clic en cada punto y doble clic para terminar.":"Click each point and double-click to finish.",
"Usa «Mover» y toca un dibujo para seleccionarlo.":"Use “Move” and tap a drawing to select it.",
/* análisis */
"Análisis":"Analysis","1. Marcar cancha":"1. Mark the pitch","2. Analizar recorte":"2. Analyze trim","Cancelar análisis":"Cancel analysis",
"Calidad y velocidad":"Quality and speed",
"Rápido (2 por segundo)":"Fast (2 per second)","Normal (3 por segundo)":"Normal (3 per second)","Detallado (más lento)":"Detailed (slower)","Solo cámara: jugadores a mano":"Camera only: players by hand",
"Ver:":"Show:","Jugadores":"Players","Número":"Number","Sin etiqueta":"No label","Rastros":"Trails","Espacio":"Space","Línea defensiva":"Defensive line","Forma":"Shape",
"Sin calor":"No heatmap","Calor equipo A":"Heatmap team A","Calor equipo B":"Heatmap team B","Balón":"Ball",
"Cancha 2D en la esquina":"2D pitch in the corner","Cancha 2D al lado (al exportar)":"2D pitch beside (on export)","Sin cancha 2D":"No 2D pitch",
"Editar jugadores":"Edit players","Agregar jugador":"Add player","Marcar balón":"Mark ball","Clic donde está el balón en cada cuadro analizado":"Click where the ball is in each analyzed frame",
"Equipo A":"Team A","Equipo B":"Team B","Otro":"Other","Quitar jugador":"Remove player","Deshacer edición":"Undo edit",
"◂ cuadro analizado":"◂ analyzed frame","cuadro analizado ▸":"analyzed frame ▸",
"Hacia dónde ataca el equipo A":"Which way team A attacks","A ataca →":"A attacks →","A ataca ←":"A attacks ←",
"Marcar la cancha":"Mark the pitch","Largo":"Length","Ancho":"Width","Ajustar a las líneas":"Snap to lines","Guardar cancha":"Save pitch","Quitar puntos":"Clear points",
"Estadísticas":"Statistics","Jugadores en cuadro":"Players in frame","Posesión":"Possession","Pases":"Passes","Espacio (visible)":"Space (visible)","Área":"Area",
"Velocidad máx.":"Top speed","Sprints":"Sprints","fuera de cuadro":"out of frame",
"▲ banda lejana (arriba en la imagen)":"▲ far touchline (top of the image)",
"Marca la cancha y analiza el recorte para ver estadísticas.":"Mark the pitch and analyze the trim to see statistics.",
"Mide solo lo que sale en cámara.":"It only measures what is on camera.",
"El balón casi nunca se detecta solo: usa «Marcar balón» para posesión y pases.":"The ball is almost never detected on its own: use “Mark ball” for possession and passes.",
"Son aproximados.":"They are approximate.",
"No pude separar los equipos por color: usa «Editar jugadores» para asignarlos.":"I couldn't separate the teams by color: use “Edit players” to assign them.",
"Primero marca la cancha (botón «1. Marcar cancha»).":"Mark the pitch first (“1. Mark the pitch” button).",
"El recorte es muy corto: pon el final después del cuadro donde marcaste la cancha.":"The trim is too short: set the end after the frame where you marked the pitch.",
"Cargando OpenCV…":"Loading OpenCV…","Cargando el modelo de detección…":"Loading the detection model…",
"Cargando OpenCV (10 MB, solo la primera vez)…":"Loading OpenCV (10 MB, first time only)…",
"Siguiendo jugadores y equipos…":"Tracking players and teams…",
"Análisis terminado. Usa los botones «Ver» para mostrar cada cosa.":"Analysis finished. Use the “Show” buttons to display each thing.",
"Análisis cancelado.":"Analysis cancelled.","No se pudo leer el video":"Could not read the video",
"La detección automática necesita abrir la página desde su dirección web (no desde el archivo). Mientras tanto puedes marcar la cancha y colocar los jugadores a mano.":"Automatic detection needs the page opened from its web address (not from the file). Meanwhile you can mark the pitch and place the players by hand.",
"Este navegador no tiene WebGPU. Usa Chrome actualizado.":"This browser has no WebGPU. Use an up-to-date Chrome.",
"Abierto como archivo: la detección automática solo funciona desde la dirección web.":"Opened as a file: automatic detection only works from the web address.",
"Primero analiza el recorte (aunque sea «solo cámara»).":"Analyze the trim first (even in “camera only” mode).",
"Toca un jugador con «Editar jugadores» para cambiarle el equipo.":"Tap a player with “Edit players” to change their team.",
"Con «Editar jugadores», toca un jugador y luego «Quitar jugador». Con «Marcar balón», quita el balón del cuadro.":"With “Edit players”, tap a player and then “Remove player”. With “Mark ball”, it removes the ball from the frame.",
"No hay ediciones de jugadores que deshacer.":"There are no player edits to undo.",
"No pude cargar el análisis guardado.":"I couldn't load the saved analysis.","Cancha cargada.":"Pitch loaded.",
"Esos puntos no forman una cancha válida. Revisa que no estén en línea recta.":"Those points don't form a valid pitch. Check they aren't in a straight line.",
"El ajuste sale en espejo: revisa que el lado de arriba del diagrama sea la banda lejana.":"The fit comes out mirrored: check that the top of the diagram is the far touchline.",
"Marca primero 4 puntos o más.":"Mark 4 or more points first.","Ajustando a las líneas pintadas…":"Snapping to the painted lines…",
"No pude ajustar a las líneas con estos puntos. Corrige los puntos o usa «Guardar cancha» tal cual.":"I couldn't snap to the lines with these points. Fix the points or use “Save pitch” as is.",
"Todavía no hay un ajuste válido.":"There is no valid fit yet.",
"Cancha guardada. Ahora pulsa «2. Analizar recorte».":"Pitch saved. Now press “2. Analyze trim”.",
"Todavía cargando OpenCV, espera unos segundos.":"OpenCV is still loading, wait a few seconds.",
"Primero toca un punto del diagrama (derecha) y luego el mismo punto en el video.":"First tap a point on the diagram (right) and then the same point in the video.",
"Toca un punto del diagrama y luego ese mismo punto en el video (necesito 4 o más).":"Tap a point on the diagram and then that same point in the video (I need 4 or more).",
"Puntos borrados.":"Points cleared.","Ahora toca ese punto en el video.":"Now tap that point in the video."
};
const RULES=[
[/^Puntos marcados: (\d+)\. Necesito al menos 4, repartidos por la cancha\.$/,m=>`Points marked: ${m[1]}. I need at least 4, spread across the pitch.`],
[/^Ajuste con (\d+) de (\d+) puntos\. Revisa las líneas rojas y pulsa «Ajustar a las líneas»\.$/,m=>`Fit with ${m[1]} of ${m[2]} points. Check the red lines and press “Snap to lines”.`],
[/^Ajustado a las líneas \(error (.+) px\)\. Si coincide, pulsa «Guardar cancha»\.$/,m=>`Snapped to the lines (error ${m[1]} px). If it matches, press “Save pitch”.`],
[/^Analizando (\d+)\/(\d+) · quedan ~(.+) min$/,m=>`Analyzing ${m[1]}/${m[2]} · ~${m[3]} min left`],
[/^Listo: (\d+) cuadros, (.+) jugadores por cuadro\.$/,m=>`Done: ${m[1]} frames, ${m[2]} players per frame.`],
[/^Análisis cargado: (\d+) cuadros\.$/,m=>`Analysis loaded: ${m[1]} frames.`],
[/^Cancha lista en (.+)\.$/,m=>`Pitch ready at ${m[1]}.`],
[/^(\d+:\d\d) a (\d+:\d\d) \((\d+) s\)$/,m=>`${m[1]} to ${m[2]} (${m[3]} s)`],
[/^No se pudo cargar (.+)$/,m=>`Could not load ${m[1]}`]
];
let lang;
try{lang=localStorage.getItem("pizarra:lang")}catch(e){}
if(lang!=="es"&&lang!=="en")lang=(navigator.language||"es").toLowerCase().startsWith("es")?"es":"en";
function one(s){
  const t=s.trim();if(!t)return s;
  let r=D[t];
  if(r===undefined)for(const[re,f]of RULES){const m=t.match(re);if(m){r=f(m);break}}
  if(r===undefined)return null;
  return s.replace(t,()=>r);
}
function tr(s){
  if(lang!=="en"||typeof s!=="string")return s;
  const a=one(s);if(a!==null)return a;
  const parts=s.split(/(?<=[.!?]) /);
  if(parts.length>1){let hit=false;const o=parts.map(p=>{const q=one(p);if(q!==null){hit=true;return q}return p});if(hit)return o.join(" ")}
  return s;
}
const nodes=new WeakMap(),attrs=new WeakMap(),ATT=["title","placeholder","aria-label"];
function doText(n){
  const v=n.nodeValue,o=nodes.get(n);
  if(o&&v===o.shown){const w=lang==="en"?tr(o.src):o.src;if(w!==v)n.nodeValue=w;o.shown=w;return}
  const w=lang==="en"?tr(v):v;nodes.set(n,{src:v,shown:w});if(w!==v)n.nodeValue=w;
}
function doAttr(e,a){
  const v=e.getAttribute(a);if(v===null)return;
  let m=attrs.get(e);if(!m)attrs.set(e,m={});const o=m[a];
  if(o&&v===o.shown){const w=lang==="en"?tr(o.src):o.src;if(w!==v)e.setAttribute(a,w);o.shown=w;return}
  const w=lang==="en"?tr(v):v;m[a]={src:v,shown:w};if(w!==v)e.setAttribute(a,w);
}
function walk(root){
  if(root.nodeType===3){if(!/^(SCRIPT|STYLE|TEXTAREA)$/.test(root.parentNode&&root.parentNode.nodeName))doText(root);return}
  if(root.nodeType!==1&&root.nodeType!==9)return;
  const el=root.nodeType===9?root.documentElement:root;
  if(/^(SCRIPT|STYLE)$/.test(el.nodeName))return;
  const w=document.createTreeWalker(el,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
  const visit=n=>{
    if(n.nodeType===3){if(!/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName))doText(n)}
    else for(const a of ATT)if(n.hasAttribute&&n.hasAttribute(a))doAttr(n,a);
  };
  visit(el);let n;while((n=w.nextNode()))visit(n);
}
function apply(){walk(document)}
const mo=new MutationObserver(recs=>{
  for(const r of recs){
    if(r.type==="characterData")doText(r.target);
    else if(r.type==="attributes")doAttr(r.target,r.attributeName);
    else r.addedNodes.forEach(n=>walk(n));
  }
});
function setLang(l){
  lang=l;try{localStorage.setItem("pizarra:lang",l)}catch(e){}
  document.documentElement.lang=l;apply();
  const b=document.getElementById("lang");if(b){b.textContent=l==="en"?"ES":"EN";b.title=l==="en"?"Cambiar a español":"Switch to English"}
  dispatchEvent(new Event("langchange"));
}
window.tr=tr;window.getLang=()=>lang;window.setLang=setLang;
document.addEventListener("DOMContentLoaded",()=>{
  const h=document.querySelector("header");
  if(h){const b=document.createElement("button");b.id="lang";b.style.marginLeft="auto";b.onclick=()=>setLang(lang==="en"?"es":"en");h.insertBefore(b,document.getElementById("msg"))}
  mo.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATT});
  setLang(lang);
});
})();

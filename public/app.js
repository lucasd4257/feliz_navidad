const $ = (id) => document.getElementById(id);

// Respeta la preferencia «reducir movimiento», pero permite activar las animaciones
let quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
document.documentElement.classList.toggle("quieto", quieto);
$("animaciones").hidden = !quieto;
$("animaciones").addEventListener("click", () => {
  quieto = false;
  document.documentElement.classList.remove("quieto");
  $("animaciones").hidden = true;
  actualizarNieve();
});

/* ---------- Contenido ---------- */

$("saludo").textContent = `Para ${CARTA.para}`;
$("despedida").textContent = CARTA.despedida;
$("firma").textContent = CARTA.firma;
$("parrafos").append(...CARTA.parrafos.map((texto) => {
  const p = document.createElement("p");
  p.textContent = texto;
  return p;
}));

/* ---------- Sobre y carta ---------- */

function animar(elemento, fotogramas, opciones) {
  const duration = quieto ? 0 : opciones.duration;
  const delay = quieto ? 0 : opciones.delay ?? 0;
  return elemento.animate(fotogramas, { easing: "ease-in-out", fill: "forwards", ...opciones, duration, delay }).finished;
}

async function abrirSobre() {
  const sobre = $("sobre");
  if (sobre.disabled) return;
  sobre.disabled = true;
  iniciarMusica();

  const solapa = sobre.querySelector(".sobre-solapa");
  const papel = sobre.querySelector(".sobre-papel");
  animar($("pista"), { opacity: [1, 0] }, { duration: 300 });

  // El sello se parte en dos
  await Promise.all([["izquierda", -1], ["derecha", 1]].map(([lado, signo]) =>
    animar(sobre.querySelector(`.${lado}`), [
      { transform: "none", opacity: 1 },
      { transform: `translateX(${signo * 7}%) rotate(${signo * 5}deg)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${signo * 65}%, 190%) rotate(${signo * 70}deg)`, opacity: 0 },
    ], { duration: 850, easing: "ease-in" })));

  // La solapa gira; a mitad de camino se ve el forro
  await animar(solapa, { transform: ["perspective(900px) rotateX(0)", "perspective(900px) rotateX(90deg)"] }, { duration: 380, easing: "ease-in" });
  solapa.classList.add("dentro");
  sobre.prepend(solapa); // queda detrás del papel
  await animar(solapa, { transform: ["perspective(900px) rotateX(90deg)", "perspective(900px) rotateX(180deg)"] }, { duration: 420, easing: "ease-out" });

  // Sale el papel y el sobre se retira
  await animar(papel, { transform: ["none", "translateY(-72%)"] }, { duration: 900 });
  await animar(sobre, { transform: ["none", "translateY(30vh)"], opacity: [1, 0] }, { duration: 450, easing: "ease-in" });

  $("escena-sobre").hidden = true;
  mostrarCarta();
}

function mostrarCarta() {
  const carta = $("carta");
  document.body.dataset.escena = "carta";
  $("escena-arbol").hidden = true;
  $("escena-carta").hidden = false;
  $("escena-carta").scrollTop = 0;
  carta.focus({ preventScroll: true });
  animar(carta, { clipPath: ["inset(42% 0 42% 0)", "inset(-60px)"], transform: ["translateY(24px)", "none"] }, { duration: 1200, easing: "cubic-bezier(.2,.75,.25,1)" });
}

async function irAlArbol() {
  await animar($("carta"), { transform: ["none", "translateY(60px)"], opacity: [1, 0] }, { duration: 400, easing: "ease-in" });
  $("carta").getAnimations().forEach((a) => a.cancel());
  $("escena-carta").hidden = true;
  $("escena-arbol").hidden = false;
  document.body.dataset.escena = "arbol";
  if (encendidas === luces.length) $("titulo-final").focus();
  else luces.find((l) => !l.classList.contains("encendida")).focus({ focusVisible: false });
}

$("sobre").addEventListener("click", abrirSobre);
$("ir-arbol").addEventListener("click", irAlArbol);
$("releer").addEventListener("click", mostrarCarta);

/* ---------- Árbol ---------- */

const COLORES = ["#ffd166", "#ff7a6b", "#8fe3ff", "#ffb3d1", "#ffe9b0"];
// Posición en el viewBox del árbol (400 x 520)
const POSICIONES = [[200, 184], [150, 299], [250, 299], [128, 419], [262, 423]];
const LUCECITAS = [
  [[200, 110], [184, 140], [218, 146], [165, 188], [237, 187]],
  [[186, 232], [165, 262], [120, 318], [193, 280], [178, 326]],
  [[212, 250], [236, 268], [283, 318], [222, 326], [206, 300]],
  [[170, 372], [130, 384], [82, 430], [180, 425], [158, 442]],
  [[228, 366], [274, 386], [318, 430], [222, 432], [204, 398]],
];

const razones = CARTA.razones.slice(0, POSICIONES.length);
let encendidas = 0;

const lucecitas = LUCECITAS.map((grupo, i) => grupo.map(([cx, cy]) => {
  const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  c.setAttribute("cx", cx);
  c.setAttribute("cy", cy);
  c.setAttribute("r", 4);
  c.setAttribute("class", "lucecita");
  c.style.setProperty("--color", COLORES[i]);
  $("lucecitas").append(c);
  return c;
}));

const luces = razones.map((razon, i) => {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "luz";
  boton.setAttribute("aria-label", `Encender la luz ${i + 1} de ${razones.length}`);
  boton.style.left = `${POSICIONES[i][0] / 4}%`;
  boton.style.top = `${POSICIONES[i][1] / 5.2}%`;
  boton.style.setProperty("--color", COLORES[i]);
  boton.addEventListener("click", () => encender(boton, razon, i));
  $("luces").append(boton);
  return boton;
});

$("razon").textContent = "El árbol está apagado. Toca cada luz para encenderla.";

function decir(texto) {
  $("razon").textContent = texto;
  animar($("razon"), { opacity: [0, 1] }, { duration: 500 });
}

function encender(boton, razon, i) {
  if (encendidas === luces.length && $("titulo-final").hidden) return; // espera al final
  decir(razon);
  campanita(i);
  if (boton.classList.contains("encendida")) return;

  boton.classList.add("encendida");
  boton.setAttribute("aria-label", `Luz ${i + 1}: ${razon}`);
  lucecitas[i].forEach((c) => c.classList.add("encendida"));
  encendidas += 1;
  // Deja tiempo para leer la última frase antes del final
  if (encendidas === luces.length) setTimeout(completarArbol, 3600);
}

function completarArbol() {
  lucecitas.flat().forEach((c) => c.classList.add("encendida"));
  $("arbol").classList.add("completo");
  $("titulo-final").hidden = false;
  $("releer").hidden = false;
  $("ir-arbol").textContent = "Volver al árbol";
  animar($("titulo-final"), { opacity: [0, 1], transform: ["scale(.9)", "none"] }, { duration: 1200, easing: "ease-out" });
  decir(CARTA.final);
  luces.forEach((_, i) => setTimeout(() => campanita(i), i * 130));
  chispas();
}

/* ---------- Nieve y chispas ---------- */

const lienzo = $("nieve");
const pincel = lienzo.getContext("2d");
let ancho, alto, copos = [], brillos = [], anterior = 0, cuadro = 0;

function medir() {
  const escala = Math.min(devicePixelRatio || 1, 2);
  ancho = innerWidth;
  alto = innerHeight;
  lienzo.width = ancho * escala;
  lienzo.height = alto * escala;
  pincel.setTransform(escala, 0, 0, escala, 0, 0);
  const cantidad = Math.min(130, Math.round(ancho * alto / 6500));
  copos = Array.from({ length: cantidad }, () => ({
    x: Math.random() * ancho, y: Math.random() * alto,
    r: 0.8 + Math.random() * 2.4, fase: Math.random() * 6.28,
  }));
  if (quieto) dibujar(0);
}

function chispas() {
  if (quieto) return;
  const caja = $("estrella").getBoundingClientRect();
  const x = caja.left + caja.width / 2, y = caja.top + caja.height / 2;
  brillos = Array.from({ length: 70 }, (_, i) => {
    const angulo = Math.random() * 6.28, v = 50 + Math.random() * 190;
    return { x, y, vx: Math.cos(angulo) * v, vy: Math.sin(angulo) * v - 50, vida: 1.2 + Math.random() * 1.4, color: COLORES[i % COLORES.length] };
  });
}

function dibujar(dt) {
  pincel.clearRect(0, 0, ancho, alto);
  pincel.fillStyle = "#fff";
  for (const c of copos) {
    c.fase += dt;
    c.y += (14 + c.r * 16) * dt;
    c.x += Math.sin(c.fase) * 9 * dt;
    if (c.y > alto + 5) { c.y = -5; c.x = Math.random() * ancho; }
    pincel.globalAlpha = 0.35 + c.r / 6;
    pincel.beginPath();
    pincel.arc(c.x, c.y, c.r, 0, 6.29);
    pincel.fill();
  }
  brillos = brillos.filter((b) => (b.vida -= dt) > 0);
  for (const b of brillos) {
    b.vy += 90 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    pincel.globalAlpha = Math.min(1, b.vida);
    pincel.fillStyle = b.color;
    pincel.beginPath();
    pincel.arc(b.x, b.y, 2.6, 0, 6.29);
    pincel.fill();
  }
  pincel.globalAlpha = 1;
}

function bucle(ahora) {
  dibujar(Math.min((ahora - anterior) / 1000, 0.05));
  anterior = ahora;
  cuadro = requestAnimationFrame(bucle);
}

function actualizarNieve() {
  cancelAnimationFrame(cuadro);
  if (quieto) dibujar(0);
  else cuadro = requestAnimationFrame(bucle);
}

addEventListener("resize", medir);
medir();
actualizarNieve();

/* ---------- Música: «Noche de paz» (dominio público) como caja de música ---------- */

const TIEMPO = 0.62; // segundos por pulso
const FRASE = [[67, 1.5], [69, .5], [67, 1], [64, 3]];
const MELODIA = [
  ...FRASE, ...FRASE,
  [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3],
  [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], ...FRASE,
  [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], ...FRASE,
  [74, 2], [74, 1], [77, 1.5], [74, .5], [71, 1], [72, 3], [76, 3],
  [72, 1], [67, 1], [64, 1], [67, 1.5], [65, .5], [62, 1], [60, 6],
];
const BAJOS = [48, 48, 48, 48, 43, 43, 48, 48, 41, 41, 48, 48, 41, 41, 48, 48, 43, 43, 48, 48, 48, 43, 48, 48];

const NOTAS = [];
let pulso = 0;
for (const [nota, duracion] of MELODIA) {
  NOTAS.push({ pulso, nota: nota + 12, volumen: 0.16 });
  pulso += duracion;
}
BAJOS.forEach((nota, i) => {
  NOTAS.push({ pulso: i * 3, nota: nota + 12, volumen: 0.09 });
  NOTAS.push({ pulso: i * 3 + 1, nota: nota + 19, volumen: 0.05 });
});
NOTAS.sort((a, b) => a.pulso - b.pulso);
const VUELTA = pulso + 3;

let audio = null, sonando = false, siguiente = 0, inicio = 0;

function tocar(nota, cuando, volumen) {
  const frecuencia = 440 * 2 ** ((nota - 69) / 12);
  for (const [armonico, fuerza, cola] of [[1, 1, 1.9], [3, 0.18, 0.6]]) {
    const oscilador = audio.createOscillator(), ganancia = audio.createGain();
    oscilador.frequency.value = frecuencia * armonico;
    ganancia.gain.setValueAtTime(0, cuando);
    ganancia.gain.linearRampToValueAtTime(volumen * fuerza, cuando + 0.008);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + cola);
    oscilador.connect(ganancia).connect(audio.destination);
    oscilador.start(cuando);
    oscilador.stop(cuando + cola);
  }
}

function programar() {
  if (audio.state !== "running") return;
  for (;;) {
    const n = NOTAS[siguiente], cuando = inicio + n.pulso * TIEMPO;
    if (cuando > audio.currentTime + 1.5) return;
    tocar(n.nota, Math.max(cuando, audio.currentTime), n.volumen);
    if (++siguiente === NOTAS.length) { siguiente = 0; inicio += VUELTA * TIEMPO; }
  }
}

function iniciarMusica() {
  const Contexto = window.AudioContext || window.webkitAudioContext;
  if (!Contexto) return;
  audio = new Contexto();
  inicio = audio.currentTime + 0.8;
  $("musica").hidden = false;
  setInterval(programar, 250);
  ponerMusica(true);
}

function ponerMusica(activa) {
  sonando = activa;
  $("musica").textContent = activa ? "Silenciar" : "Poner música";
  if (activa) audio.resume();
  else audio.suspend();
}

function campanita(i) {
  if (audio && sonando) tocar([84, 86, 88, 91, 96][i], audio.currentTime, 0.12);
}

$("musica").addEventListener("click", () => ponerMusica(!sonando));
document.addEventListener("visibilitychange", () => {
  if (!audio) return;
  if (document.hidden) audio.suspend();
  else if (sonando) audio.resume();
});

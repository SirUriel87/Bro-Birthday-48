const $ = (s) => document.querySelector(s);
const tela = $("#cielo");
const c = tela.getContext("2d", { alpha: false });
const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAU = Math.PI * 2;
const STELLE = 48;

const caso = (a, b) => a + Math.random() * (b - a);
const limita = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const morbido = (t) => { t = limita(t, 0, 1); return t * t * (3 - 2 * t); };
const esce = (t) => 1 - (1 - limita(t, 0, 1)) ** 3;
const insegui = (da, a, forza, dt) => mix(da, a, 1 - Math.exp(-forza * dt));

// ───────────── testi ─────────────
const giorni = Math.round(TESTI.anni * 365.25).toLocaleString("it-IT", { useGrouping: true });
const km = Math.round(TESTI.anni * 0.94); // un'orbita terrestre è lunga circa 940 milioni di km
const riempi = (s) => s.replace("{giorni}", giorni).replace("{km}", km);
document.querySelectorAll("[data-t]").forEach((el) => {
  el.textContent = riempi(String(el.dataset.t.split(".").reduce((o, k) => o[k], TESTI)));
});
const paragrafo = (testo, classe, i) => {
  const p = document.createElement("p");
  p.textContent = riempi(testo); p.className = classe;
  if (i !== undefined) p.style.setProperty("--i", i);
  return p;
};
TESTI.diario.righe.forEach((r, i) => $("#diario-righe").append(paragrafo(r, "arriva", i)));
const ICONE = [
  '<path d="M15 4v22M4 15h22M11.500 7.500L15 4l3.500 3.500M11.500 22.500L15 26l3.500-3.500M7.500 11.500L4 15l3.500 3.500M22.500 11.500L26 15l-3.500 3.500" stroke="#86e0cf"/>',
  '<path d="M15 26L7 8h16z" fill="#ffe6b833" stroke="#ffe6b8"/><circle cx="15" cy="12" r="2.200" fill="#ffe6b8" stroke="none"/>',
  '<path d="M9 8l8-3 7 6 1 8-7 6-9-1-5-8z" stroke="#ff7a52"/><circle cx="13" cy="13" r="2" stroke="#ff7a52"/>',
  '<path d="M15 4l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V7z" fill="#86e0cf33" stroke="#86e0cf"/>',
];
if (matchMedia("(hover: hover) and (pointer: fine)").matches) TESTI.diario.istruzioni[0] = TESTI.diario.conIlMouse;
TESTI.diario.istruzioni.forEach((r, i) => {
  const li = document.createElement("li");
  li.innerHTML = `<svg viewBox="0 0 30 30" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE[i % ICONE.length]}</svg>`;
  li.append(r);
  $("#diario-istruzioni").append(li);
});
TESTI.messaggio.testo.forEach((r) => $("#m-testo").append(paragrafo(r, "")));
$("#m-testo").append(paragrafo(TESTI.messaggio.firma, "firma"));

// ───────────── immagini preparate una volta sola ─────────────
function nuovaTela(w, h) { const k = document.createElement("canvas"); k.width = w; k.height = h; return k; }

function bagliore(r, g, b, punte) {
  const k = nuovaTela(128, 128), x = k.getContext("2d");
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(.1, `rgba(${r},${g},${b},.95)`);
  gr.addColorStop(.28, `rgba(${r},${g},${b},.26)`);
  gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  if (punte) {
    x.globalCompositeOperation = "lighter";
    x.fillStyle = `rgba(${r},${g},${b},.9)`;
    for (let i = 0; i < 4; i++) {
      x.save(); x.translate(64, 64); x.rotate(i * Math.PI / 2);
      x.beginPath(); x.moveTo(-3.4, 0); x.quadraticCurveTo(-.4, -14, 0, -58); x.quadraticCurveTo(.4, -14, 3.4, 0); x.fill();
      x.restore();
    }
  }
  return k;
}
const LUCE = bagliore(255, 220, 165), MENTA = bagliore(134, 224, 207), CORALLO = bagliore(255, 122, 82), BIANCA = bagliore(222, 238, 245);
const STELLA = bagliore(255, 224, 165, true), STELLA_M = bagliore(150, 232, 216, true);
const PALETTE = [LUCE, MENTA, CORALLO, BIANCA];
function brilla(sprite, x, y, d, a = 1, k = c) { k.globalAlpha = limita(a, 0, 1); k.drawImage(sprite, x - d / 2, y - d / 2, d, d); }

// Nebulosa: rumore frattale che si ripete senza giunture in orizzontale e in verticale
const NEBULOSA = (() => {
  const N = 384, k = nuovaTela(N, N), x = k.getContext("2d"), img = x.createImageData(N, N), px = img.data;
  let seme = 480048;
  const tab = new Float32Array(4096).map(() => (seme = (seme * 16807) % 2147483647) / 2147483647);
  const nodo = (i, j, s) => tab[(i * 73 + j * 179 + s * 911) & 4095];
  const rumore = (u, v, f, s) => {
    u *= f; v *= f;
    const i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j;
    a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    const i0 = ((i % f) + f) % f, j0 = ((j % f) + f) % f, i1 = (i0 + 1) % f, j1 = (j0 + 1) % f;
    return mix(mix(nodo(i0, j0, s), nodo(i1, j0, s), a), mix(nodo(i0, j1, s), nodo(i1, j1, s), a), b);
  };
  const frattale = (u, v, s, ott) => { let t = 0, w = .5, f = 3; for (let o = 0; o < ott; o++) { t += rumore(u, v, f, s + o) * w; w *= .5; f *= 2; } return t / (1 - w * 2 + 1e-6) * .98; };
  for (let j = 0, p = 0; j < N; j++) for (let i = 0; i < N; i++, p += 4) {
    const u = i / N, v = j / N;
    const w = frattale(u, v, 1, 3) - .5;
    const d = morbido((frattale(u + w * .35, v + w * .28, 20, 5) - .37) / .4);
    const h = morbido((frattale(u - w * .2, v, 40, 3) - .42) / .26);
    const luce = d * d * d * h;
    px[p] = mix(mix(6, 22, d), 212, d * h * .72) + luce * 70;
    px[p + 1] = mix(mix(20, 98, d), 92, d * h * .72) + luce * 92;
    px[p + 2] = mix(mix(27, 106, d), 84, d * h * .72) + luce * 60;
    px[p + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return k;
})();
function nebulosa(k, ox, oy, lx, ly, a, w, h) {
  lx = Math.ceil(lx); ly = Math.ceil(ly);
  ox = ((Math.round(ox) % lx) + lx) % lx; oy = ((Math.round(oy) % ly) + ly) % ly;
  const bordo = a === 1 ? 1 : 0; // con la trasparenza una sovrapposizione si vedrebbe
  k.globalAlpha = a;
  for (let y = oy - ly; y < h; y += ly) for (let x = ox - lx; x < w; x += lx) k.drawImage(NEBULOSA, x, y, lx + bordo, ly + bordo);
  k.globalAlpha = 1;
}

// ───────────── stato ─────────────
let L = 0, A = 0; // larghezza e altezza in px CSS
let scena = "chiamata", tS = 0, tempo = 0, scossa = 0, lampo = 0;
let velocita = 14, deriva = 0;
let zona = {}; // posizioni misurate dalla pagina
const proiezione = nuovaTela(2, 2), pk = proiezione.getContext("2d");
const fondo = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random(), z: caso(.15, 1) ** 1.6, f: caso(0, TAU), m: Math.random() < .12 }));
const anello = { x: 200, y: 300, r: 150, sq: 1, rot: 0, a: 0, accese: 0 };
let scintille = [], onde = [], cadenti = [], prossimaCadente = 2;

function misura() {
  L = tela.clientWidth; A = tela.clientHeight;
  const d = Math.min(devicePixelRatio || 1, 2);
  tela.width = Math.round(L * d); tela.height = Math.round(A * d);
  c.setTransform(d, 0, 0, d, 0, 0);
  proiezione.width = Math.ceil(L * .75); proiezione.height = Math.ceil(A * .75);
  pk.setTransform(.75, 0, 0, .75, 0, 0);
  misuraZona();
}
function misuraZona() {
  const s = $(`.scena[data-scena="${scena}"]`), t = s.querySelector(".testo"), b = s.querySelector(".basso");
  const rt = t && t.getBoundingClientRect(), rb = b && b.getBoundingClientRect();
  zona = { su: rt ? rt.top : 0, giu: rt ? rt.bottom : 0, base: rb ? rb.top : A };
  if (scena === "costellazione") preparaCostellazione();
}

const VELOCITA = { chiamata: 14, diario: 26, gioco: 150, costellazione: 3, auguri: 2, messaggio: 2, cielo: 0 };

function vai(nome) {
  scena = nome; tS = 0; document.body.dataset.ora = nome;
  document.querySelectorAll(".scena").forEach((s) => {
    const si = s.dataset.scena === nome;
    s.classList.toggle("attiva", si); s.inert = !si;
  });
  misuraZona();
  if (nome === "gioco") iniziaGioco();
  if (nome === "cielo") iniziaCielo();
  if (nome === "auguri" || nome === "messaggio") anello.accese = STELLE;
}

// ───────────── particelle ─────────────
function scintilla(x, y, vx, vy, vita, sprite, d) { if (scintille.length < 420) scintille.push({ x, y, vx, vy, vita, max: vita, sprite, d }); }
function scoppio(x, y, n, forza, sprite, d = 12) {
  for (let i = 0; i < n; i++) { const a = caso(0, TAU), v = forza * caso(.25, 1); scintilla(x, y, Math.cos(a) * v, Math.sin(a) * v, caso(.4, 1), sprite, d * caso(.6, 1.3)); }
}
function supernova(x, y, misuraS = 1) {
  const s = PALETTE[Math.floor(Math.random() * 3)], n = calmo ? 18 : 44;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + caso(-.06, .06), v = caso(90, 210) * misuraS;
    scintilla(x, y, Math.cos(a) * v, Math.sin(a) * v, caso(.9, 1.8), Math.random() < .3 ? BIANCA : s, caso(8, 18));
  }
  onde.push({ x, y, t: 0, r: 130 * misuraS });
}
function aggiornaParticelle(dt) {
  for (const p of scintille) { p.vita -= dt; p.vx *= 1 - 1.5 * dt; p.vy *= 1 - 1.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  scintille = scintille.filter((p) => p.vita > 0);
  for (const o of onde) o.t += dt; onde = onde.filter((o) => o.t < 1.2);
}
function disegnaParticelle() {
  c.globalCompositeOperation = "lighter";
  for (const p of scintille) brilla(p.sprite, p.x, p.y, p.d, p.vita / p.max);
  for (const o of onde) {
    const t = o.t / 1.2; c.globalAlpha = (1 - t) * .5; c.strokeStyle = "#ffe6b8"; c.lineWidth = 2 * (1 - t) + .3;
    c.beginPath(); c.arc(o.x, o.y, esce(t) * o.r, 0, TAU); c.stroke();
    if (t < .35) brilla(BIANCA, o.x, o.y, 120 * (1 - t), (1 - t / .35));
  }
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
}

// ───────────── cielo di fondo, anello, astronave ─────────────
function disegnaFondo(dt) {
  deriva += velocita * dt;
  c.globalAlpha = 1; c.fillStyle = "#06141b"; c.fillRect(0, 0, L, A);
  nebulosa(c, 0, deriva * .16, Math.max(L, A) * 1.15, Math.max(L, A) * 1.15, .6, L, A);
  c.globalCompositeOperation = "lighter"; c.lineCap = "round";
  for (const s of fondo) {
    s.y += velocita * s.z * dt / A;
    if (s.y > 1.02) { s.y = -.02 - Math.random() * .04; s.x = Math.random(); }
    const x = s.x * L, y = s.y * A, scia = velocita * s.z * .045;
    const a = (.35 + .65 * s.z) * (.72 + .28 * Math.sin(tempo * 2 + s.f));
    if (scia > 9) {
      c.globalAlpha = a; c.strokeStyle = s.m ? "#ffd9a8" : "#d5f2ee"; c.lineWidth = .6 + s.z * 1.5;
      c.beginPath(); c.moveTo(x, y - scia); c.lineTo(x, y); c.stroke();
    } else brilla(s.m ? LUCE : BIANCA, x, y, 3 + s.z * 8, a);
  }
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
}

// L'anello a 48 tacche, una per anno, accompagna tutto il biglietto: quadrante della
// chiamata, anello dell'astronave che si riempie, infine lente del proiettore.
function disegnaAnello(x, y, r, sq, rot, accese, a, spazza = -1) {
  if (a < .01) return;
  const spess = limita(r * TAU / STELLE * .36, 1.3, 5), dentro = r < 60 ? .76 : .9;
  c.lineWidth = spess; c.lineCap = "butt";
  for (let i = 0; i < STELLE; i++) {
    const t = -Math.PI / 2 + rot + (i / STELLE) * TAU, si = i < accese;
    let f = si ? 1 : .34;
    if (spazza >= 0) f = .2 + .8 * Math.max(0, 1 - (((spazza - i / STELLE) % 1 + 1) % 1) * 2.2);
    c.globalAlpha = a * f; c.strokeStyle = si || spazza >= 0 ? "#ffe6b8" : "#86e0cf";
    const cx = Math.cos(t), sy = Math.sin(t) * sq;
    c.beginPath(); c.moveTo(x + cx * r * dentro, y + sy * r * dentro); c.lineTo(x + cx * r, y + sy * r); c.stroke();
  }
  c.globalAlpha = 1;
}

// Nave da esplorazione di Federico: scafo a manta, cupola planetario al centro, lanterna a prua
function scafoNave() {
  c.beginPath(); c.moveTo(0, -35);
  c.bezierCurveTo(5, -33, 7.5, -25, 8.5, -15); c.bezierCurveTo(12, -6, 22, 2, 30, 13); c.lineTo(30.5, 20);
  c.bezierCurveTo(23, 15.5, 18, 14, 14.5, 15); c.lineTo(12, 23); c.lineTo(6, 21.5); c.lineTo(3.5, 27); c.lineTo(-3.5, 27); c.lineTo(-6, 21.5); c.lineTo(-12, 23);
  c.lineTo(-14.5, 15); c.bezierCurveTo(-18, 14, -23, 15.5, -30.5, 20); c.lineTo(-30, 13);
  c.bezierCurveTo(-22, 2, -12, -6, -8.5, -15); c.bezierCurveTo(-7.5, -25, -5, -33, 0, -35); c.closePath();
}
function disegnaNave(x, y, piega, spinta, accese, a = 1) {
  c.save(); c.translate(x, y); c.scale(1.12, 1.12);
  disegnaAnello(0, 0, 33, 1, 0, accese, a * .9);
  c.rotate(piega);
  // tre motori
  const fl = 1 + Math.sin(tempo * 38) * .12;
  c.globalCompositeOperation = "lighter";
  for (const [mx, my, k] of [[-9, 24, .8], [9, 24, .8], [0, 29, 1]]) { brilla(CORALLO, mx, my + spinta * 7, (20 + spinta * 24) * k * fl, .85 * a); brilla(LUCE, mx, my, 12 * k * fl, .85 * a); }
  c.globalCompositeOperation = "source-over"; c.globalAlpha = a; c.lineJoin = c.lineCap = "round";
  // scafo
  const g = c.createLinearGradient(-30, -8, 30, 12);
  g.addColorStop(0, "#fbf5e6"); g.addColorStop(.5, "#d3dbd4"); g.addColorStop(1, "#6f8b8d");
  c.fillStyle = g; scafoNave(); c.fill();
  c.strokeStyle = "#17333a"; c.lineWidth = .9; c.globalAlpha = a * .75; c.stroke();
  // dorso in rilievo e pannelli delle ali
  c.globalAlpha = a * .9; c.fillStyle = "#b4c3be"; c.beginPath(); c.moveTo(0, -29); c.quadraticCurveTo(5, -22, 5.5, -10); c.lineTo(6, 17); c.lineTo(0, 22); c.lineTo(-6, 17); c.lineTo(-5.5, -10); c.quadraticCurveTo(-5, -22, 0, -29); c.fill();
  c.strokeStyle = "#4c686c"; c.lineWidth = .8; c.globalAlpha = a * .7; c.beginPath();
  for (const s of [-1, 1]) { c.moveTo(s * 8, -5); c.lineTo(s * 25, 13.5); c.moveTo(s * 8, 5); c.lineTo(s * 16, 13); } c.stroke();
  // finestre illuminate lungo le ali
  c.fillStyle = "#ffb35c"; c.globalAlpha = a;
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(s * (11 + i * 3.4), -4.2 + i * 3.7, .85, 0, TAU); c.fill(); }
  // cupola planetario
  const d = c.createRadialGradient(-2, -2, 0, 0, 0, 7.5); d.addColorStop(0, "#d9fff6"); d.addColorStop(.45, "#4fb3a6"); d.addColorStop(1, "#0f3a44");
  c.fillStyle = d; c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill(); c.strokeStyle = "#17333a"; c.lineWidth = 1.1; c.stroke();
  // lanterna di prua e luci di navigazione
  c.fillStyle = "#17333a"; c.beginPath(); c.arc(0, -21, 3.6, 0, TAU); c.fill();
  c.globalCompositeOperation = "lighter"; brilla(LUCE, 0, -21, 20, a); brilla(BIANCA, -1.5, -2, 9, a * .7);
  const via = .55 + .45 * Math.sin(tempo * 4); brilla(CORALLO, -30, 16, 13, a * via); brilla(MENTA, 30, 16, 13, a * via);
  c.restore(); c.globalAlpha = 1;
}

// ───────────── missione ─────────────
// A quante stelle arriva ogni potenziamento, e quanti secondi dura
const POTERI = [[5, "traente"], [13, "scudo"], [23, "traente"], [33, "scudo"]];
const DURATA = { traente: 8, scudo: 9 }, SCUDO_R = 48;
const G = { n: 0 };
const nave = { x: 0, y: 0, tx: 0, ty: 0, piega: 0 };
let record = null;
try { record = Number(localStorage.getItem("missione48")) || null; } catch {}

function iniziaGioco() {
  Object.assign(G, { n: 0, max: 0, t: 0, urti: 0, stelle: [], rocce: [], poteri: [], fase: caso(0, TAU), tStella: 1.1, tRoccia: 4, invul: 0, fascio: 0, scudo: 0, lampoScudo: 0, prossimo: 0, attesa: 0, fine: -1 });
  nave.x = nave.tx = L / 2; nave.y = A + 80; nave.ty = A * .76;
  anello.accese = 0; scintille = []; mostraConta(); $("#g-tappa").classList.remove("visibile");
}
function mostraConta() { $("#g-anni").textContent = G.n; }
let spegniTappa, spegniColpo;
function annuncia(testo, ms = 2300) {
  const el = $("#g-tappa"); el.textContent = testo; el.classList.add("visibile");
  clearTimeout(spegniTappa); spegniTappa = setTimeout(() => el.classList.remove("visibile"), ms);
}
function nuovaRoccia() {
  const q = G.n / STELLE, r = caso(15, 24 + q * 12);
  const mira = Math.random() < .4 ? nave.x + caso(-40, 40) : caso(bordoCampo(), L - bordoCampo());
  const lati = 10, forma = Array.from({ length: lati }, (_, i) => { const a = i / lati * TAU, k = caso(.76, 1.08); return [Math.cos(a) * k, Math.sin(a) * k]; });
  G.rocce.push({ x: limita(mira, bordoCampo() + 10, L - bordoCampo() - 10), y: -50, vx: caso(-34, 34), vy: caso(150, 205) + q * 95, r, rot: caso(0, TAU), vr: caso(-1.6, 1.6), forma, crateri: [[caso(-.4, 0), caso(-.4, 0), .22], [caso(.1, .4), caso(0, .45), .15]] });
}
// Quanto è facile prendere le stelle: raggio di cattura e raggio in cui la nave le attira comunque
const PRESA = 44, RICHIAMO = 108;
// Su schermi larghi si gioca in una fascia centrale, altrimenti le stelle sarebbero irraggiungibili
const bordoCampo = () => Math.max(0, (L - 560) / 2);
// Fascio normale e raggio traente: lunghezza (in altezze di schermo) e apertura
const misuraFascio = () => G.fascio > 0 ? { lung: A * .52, ap: .85 } : { lung: A * .36, ap: .46 };
function nelFascio(o) {
  const dx = o.x - nave.x, dy = nave.y - 26 - o.y, { lung, ap } = misuraFascio();
  return dy > 0 && dy < lung && Math.abs(dx) < dy * ap + 22;
}
function prendiStella(s) {
  G.n++; mostraConta(); Suoni.stella(G.n);
  scoppio(s.x, s.y, 8, 130, LUCE, 11);
  if (G.n > G.max) { G.max = G.n; const f = TESTI.tappe[G.n]; if (f) annuncia(f); }
  if (G.n >= STELLE) {
    G.fine = 0; Suoni.salto();
    for (const r of G.rocce) scoppio(r.x, r.y, 16, 170, MENTA, 12);
    G.rocce = []; G.poteri = []; G.scudo = 0; G.stelle.forEach((q) => scoppio(q.x, q.y, 4, 60, LUCE)); G.stelle = [];
    const s = Math.round(G.t), u = G.urti;
    let esito = `Missione completata in ${s} secondi, ${u === 0 ? "nessun urto" : u === 1 ? "un urto" : u + " urti"}.`;
    if (record && s >= record) esito += ` Il record è ${record}.`;
    else { if (record) esito += " Nuovo record!"; record = s; try { localStorage.setItem("missione48", s); } catch {} }
    $("#c-esito").textContent = esito;
  }
}
function colpito(r) {
  const perse = Math.min(2, G.n);
  G.n -= perse; G.urti++; G.invul = 1.7; scossa = calmo ? 0 : 1; mostraConta(); Suoni.urto();
  scoppio(r.x, r.y, 20, 190, CORALLO, 13);
  for (let i = 0; i < perse; i++) scintilla(nave.x, nave.y, caso(-170, 170), caso(-240, -90), 1.3, STELLA, 34);
  const k = $(".conta"); k.classList.add("colpito"); clearTimeout(spegniColpo); spegniColpo = setTimeout(() => k.classList.remove("colpito"), 600);
}

function aggiornaGioco(dt) {
  const q = G.n / STELLE;
  if (G.fine >= 0) { // salto finale
    G.fine += dt;
    if (G.fine < .9) { nave.tx = L / 2; nave.ty = A * .8; } else { nave.ty = -260; nave.tx = L / 2; }
    nave.x = insegui(nave.x, nave.tx, 5, dt); nave.y = insegui(nave.y, nave.ty, G.fine < .9 ? 4 : 3.4, dt);
    velocita = insegui(velocita, calmo ? 260 : 3000, 2.2, dt);
    nave.piega = insegui(nave.piega, 0, 6, dt);
    if (G.fine > 2.1) { lampo = calmo ? .35 : 1; vai("costellazione"); velocita = calmo ? 60 : 700; }
    return;
  }
  if (tS > .8) G.t += dt;
  G.invul -= dt; G.fascio -= dt; G.scudo -= dt; G.attesa -= dt; G.lampoScudo = Math.max(0, G.lampoScudo - dt * 3);
  const spinta = 420 * dt;
  if (tasti.ArrowLeft) nave.tx -= spinta; if (tasti.ArrowRight) nave.tx += spinta;
  if (tasti.ArrowUp) nave.ty -= spinta; if (tasti.ArrowDown) nave.ty += spinta;
  nave.tx = limita(nave.tx, bordoCampo() + 30, L - bordoCampo() - 30); nave.ty = limita(nave.ty, A * .3, A - 62);
  const px = nave.x;
  nave.x = insegui(nave.x, nave.tx, 15, dt); nave.y = insegui(nave.y, nave.ty, tS < 1.2 ? 4 : 15, dt);
  nave.piega = insegui(nave.piega, limita((nave.x - px) / Math.max(dt, .001) / 900, -.42, .42), 9, dt);

  G.tStella -= dt;
  if (G.tStella <= 0) {
    G.tStella = caso(.7, 1) - q * .12; G.fase += caso(.45, 1.15);
    G.stelle.push({ x: L * .5 + Math.sin(G.fase) * (L * .5 - bordoCampo() - 34), y: -30, vx: 0, vy: caso(175, 215) + q * 90, f: caso(0, TAU), m: Math.random() < .25 });
  }
  G.tRoccia -= dt;
  if (G.tRoccia <= 0) { nuovaRoccia(); G.tRoccia = caso(1.15, 1.75) - q * .62; }
  const prossimo = POTERI[G.prossimo];
  if (prossimo && G.n >= prossimo[0] && !G.poteri.length && G.attesa <= 0) G.poteri.push({ tipo: prossimo[1], x: caso(bordoCampo() + 60, L - bordoCampo() - 60), y: -40, f: 0 });

  for (const s of G.stelle) {
    const dx = nave.x - s.x, dy = nave.y - s.y, d = Math.hypot(dx, dy) || 1;
    if (nelFascio(s) || d < RICHIAMO) { const f = (d < RICHIAMO ? 1700 : G.fascio > 0 ? 1300 : 900) * dt; s.vx += dx / d * f; s.vy += dy / d * f; s.vx *= 1 - 2.4 * dt; s.preso = true; } else { s.vx *= 1 - 3 * dt; s.preso = false; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (d < PRESA && G.fine < 0) { s.via = true; prendiStella(s); if (G.fine >= 0) return; }
  }
  G.stelle = G.stelle.filter((s) => !s.via && s.y < A + 40);

  for (const p of G.poteri) {
    p.y += 125 * dt; p.f += dt; p.x += Math.sin(p.f * 2) * 40 * dt;
    if (nelFascio(p)) p.x = insegui(p.x, nave.x, 1.6, dt);
    if (Math.hypot(p.x - nave.x, p.y - nave.y) < 58) {
      p.via = true; G.prossimo++; G.attesa = 2;
      if (p.tipo === "scudo") { G.scudo = DURATA.scudo; Suoni.scudoSu(); } else { G.fascio = DURATA.traente; Suoni.traente(); }
      scoppio(p.x, p.y, 20, 180, p.tipo === "scudo" ? MENTA : LUCE); annuncia(TESTI.poteri[p.tipo]);
    } else if (p.y > A + 50) { p.via = true; G.attesa = 3; } // mancato: ripassa tra poco
  }
  G.poteri = G.poteri.filter((p) => !p.via);

  for (const r of G.rocce) {
    r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt;
    const d = Math.hypot(r.x - nave.x, r.y - nave.y);
    if (G.scudo > 0) {
      if (d < r.r * .86 + SCUDO_R) { // lo scudo polverizza l'asteroide: nessuna stella persa
        r.via = true; G.lampoScudo = 1; scossa = calmo ? 0 : .35; Suoni.scudoColpo();
        scoppio(r.x, r.y, 26, 240, MENTA, 13); scoppio(r.x, r.y, 10, 130, BIANCA, 9);
      }
    } else if (G.invul <= 0 && d < r.r * .86 + 17) { r.via = true; colpito(r); }
  }
  G.rocce = G.rocce.filter((r) => !r.via && r.y < A + 60);
}

function sagomaScudo(k) {
  c.beginPath(); c.moveTo(0, -22 * k); c.quadraticCurveTo(9 * k, -15 * k, 19 * k, -15 * k);
  c.bezierCurveTo(20 * k, 4 * k, 13 * k, 16 * k, 0, 24 * k); c.bezierCurveTo(-13 * k, 16 * k, -20 * k, 4 * k, -19 * k, -15 * k);
  c.quadraticCurveTo(-9 * k, -15 * k, 0, -22 * k); c.closePath();
}
function disegnaPotere(p) {
  const scudo = p.tipo === "scudo", colore = scudo ? "#86e0cf" : "#ffe6b8", batte = 1 + Math.sin(p.f * 5) * .05;
  c.save(); c.translate(p.x, p.y); c.scale(batte, batte); c.lineJoin = c.lineCap = "round";
  c.globalCompositeOperation = "lighter"; brilla(scudo ? MENTA : LUCE, 0, 0, 130, .55); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
  c.strokeStyle = colore; c.fillStyle = "#0a2028"; c.lineWidth = 2.6;
  if (scudo) {
    sagomaScudo(1.12); c.fill(); c.stroke();
    c.save(); sagomaScudo(.78); c.clip(); c.fillStyle = colore; c.globalAlpha = .9; c.fillRect(-30, -30, 30, 60); c.globalAlpha = .35; c.fillRect(0, -30, 30, 60); c.restore();
  } else {
    // raggio traente: un emettitore che tira giù una stella
    c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.fill(); c.stroke();
    const g = c.createLinearGradient(0, 16, 0, -14); g.addColorStop(0, "rgba(255,230,184,.95)"); g.addColorStop(1, "rgba(255,230,184,.12)");
    c.fillStyle = g; c.beginPath(); c.moveTo(-3, 16); c.lineTo(3, 16); c.lineTo(14, -12); c.lineTo(-14, -12); c.fill();
    c.lineWidth = 2.4; c.strokeStyle = "#0a2028";
    for (let i = 0; i < 2; i++) { const y = -1 + ((p.f * 14 + i * 7) % 14) * .8 - 2, w = 6.5 - (y + 3) * .28; c.beginPath(); c.moveTo(-w, y - w * .5); c.lineTo(0, y + 1); c.lineTo(w, y - w * .5); c.stroke(); }
    c.strokeStyle = colore; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-6, 18); c.lineTo(6, 18); c.stroke();
    c.globalCompositeOperation = "lighter"; brilla(STELLA, 0, -13, 36); brilla(BIANCA, 0, -13, 16);
  }
  c.restore(); c.globalAlpha = 1;
}
function disegnaScudo() {
  if (G.scudo <= 0 || G.fine >= 0) return;
  const fine = G.scudo < 2 ? .55 + .45 * Math.sin(tempo * 20) : 1, nato = esce((DURATA.scudo - G.scudo) / .35), r = SCUDO_R * nato + G.lampoScudo * 5;
  c.save(); c.translate(nave.x, nave.y); c.globalCompositeOperation = "lighter";
  const g = c.createRadialGradient(0, 0, r * .55, 0, 0, r);
  g.addColorStop(0, "rgba(134,224,207,0)"); g.addColorStop(.8, `rgba(134,224,207,${.14 + G.lampoScudo * .3})`); g.addColorStop(1, `rgba(134,224,207,${.42 + G.lampoScudo * .5})`);
  c.globalAlpha = fine; c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  // il bordo si consuma: è il tempo che resta
  c.globalCompositeOperation = "source-over"; c.lineCap = "round"; c.strokeStyle = "#86e0cf"; c.globalAlpha = fine * .4; c.lineWidth = 1.5; c.stroke();
  c.globalAlpha = fine; c.strokeStyle = G.lampoScudo > .4 ? "#e6fffa" : "#7df0da"; c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * limita(G.scudo / DURATA.scudo, 0, 1)); c.stroke();
  c.restore(); c.globalAlpha = 1;
}
function disegnaRoccia(r) {
  c.save(); c.translate(r.x, r.y); c.rotate(r.rot);
  const luce = nelFascio(r);
  const g = c.createLinearGradient(Math.cos(-r.rot - 2.2) * r.r, Math.sin(-r.rot - 2.2) * r.r, Math.cos(-r.rot + .9) * r.r, Math.sin(-r.rot + .9) * r.r);
  g.addColorStop(0, "#7e9a98"); g.addColorStop(.55, "#3c5559"); g.addColorStop(1, "#1a2f35");
  c.fillStyle = g; c.beginPath(); r.forma.forEach(([x, y], i) => i ? c.lineTo(x * r.r, y * r.r) : c.moveTo(x * r.r, y * r.r)); c.closePath(); c.fill();
  c.strokeStyle = luce ? "#ffd9a0" : "#ff7a52"; c.globalAlpha = luce ? .95 : .5; c.lineWidth = 1.4; c.lineJoin = "round"; c.stroke();
  c.globalAlpha = .5; c.fillStyle = "#14272d";
  for (const [x, y, k] of r.crateri) { c.beginPath(); c.arc(x * r.r, y * r.r, k * r.r, 0, TAU); c.fill(); }
  c.restore(); c.globalAlpha = 1;
}
function disegnaGioco() {
  // fascio di luce
  if (G.fine < 0) {
    const forte = G.fascio > 0, { lung, ap } = misuraFascio();
    c.save(); c.translate(nave.x, nave.y - 26); c.rotate(nave.piega * .35); c.globalCompositeOperation = "lighter";
    const g = c.createLinearGradient(0, 0, 0, -lung), k = forte && G.fascio < 1.5 ? .6 + .4 * Math.sin(tempo * 18) : 1;
    g.addColorStop(0, `rgba(255,224,170,${.24 * k})`); g.addColorStop(.5, `rgba(255,214,150,${.075 * k})`); g.addColorStop(1, "rgba(255,214,150,0)");
    c.fillStyle = g;
    for (const z of [1, .84, .66, .46]) { c.beginPath(); c.moveTo(-5, 0); c.lineTo(5, 0); c.lineTo(lung * ap * z, -lung); c.lineTo(-lung * ap * z, -lung); c.fill(); }
    if (forte) { // onde che scendono verso la nave: il raggio sta tirando
      c.strokeStyle = "#ffe6b8"; c.lineCap = "round";
      for (let i = 0; i < 5; i++) {
        const q = 1 - (tempo * .9 + i / 5) % 1, y = -lung * q, w = lung * ap * q * .8;
        c.globalAlpha = k * .55 * Math.sin(q * Math.PI); c.lineWidth = 1.2 + (1 - q) * 2;
        c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y + w * .34, w, y); c.stroke();
      }
    }
    c.restore();
  }
  c.globalCompositeOperation = "lighter";
  for (const s of G.stelle) brilla(s.m ? STELLA_M : STELLA, s.x, s.y, (s.preso ? 48 : 40) + Math.sin(tempo * 5 + s.f) * 5);
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
  G.poteri.forEach(disegnaPotere); G.rocce.forEach(disegnaRoccia);
  const lamp = G.invul > 0 && G.fine < 0 ? .45 + .4 * Math.sin(tempo * 26) : 1;
  disegnaNave(nave.x, nave.y, nave.piega, limita((velocita - 130) / 900, .15, 2.4), G.n, lamp);
  disegnaScudo();
}

// ───────────── costellazione del 48 ─────────────
let punti = [], tratti = [];
(() => {
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647 - .5) * .035;
  const aggiungi = (x, y) => punti.push({ u: x + r(), v: y + r(), m: Math.abs(r()) * 40 }) - 1;
  const linea = (x0, y0, x1, y1, n, da) => { const t = da === undefined ? [] : [da]; for (let i = da === undefined ? 0 : 1; i < n + (da === undefined ? 0 : 1); i++) { const k = i / (da === undefined ? n - 1 : n); t.push(aggiungi(mix(x0, x1, k), mix(y0, y1, k))); } return t; };
  const diag = linea(.66, 0, 0, 1, 7); tratti.push(diag, linea(0, 1, .94, 1, 5, diag[6]), linea(.66, 0, .66, 1.5, 8, diag[0]));
  const giro = (cx, cy, rx, ry, n, f) => { const t = []; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i + f) / n * TAU; t.push(aggiungi(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry)); } t.push(t[0]); return t; };
  tratti.push(giro(1.72, .35, .34, .35, 12, 0), giro(1.72, 1.1, .43, .4, 16, 0));
  punti.forEach((p) => { p.da = Math.random() * TAU; p.ritardo = Math.random() * .9; p.f = Math.random() * TAU; });
})();
function preparaCostellazione() {
  const su = zona.giu + 26, giu = zona.base - 26, w = 2.15, h = 1.5;
  const k = Math.min((Math.min(L, 480) - 76) / w, (giu - su) / h);
  const x0 = L / 2 - w * k / 2, y0 = su + (giu - su - h * k) / 2;
  for (const p of punti) { p.x = x0 + p.u * k; p.y = y0 + p.v * k; }
}
function disegnaCostellazione(assorbi = 0) {
  const cx = L / 2, cy = A * .45;
  c.globalCompositeOperation = "lighter"; c.lineCap = "round";
  if (assorbi === 0) {
    c.strokeStyle = "#86e0cf"; c.lineWidth = 1.3;
    for (const t of tratti) for (let i = 1; i < t.length; i++) {
      const k = limita((tS - 2 - i * .09) / .3, 0, 1); if (!k) continue;
      const a = punti[t[i - 1]], b = punti[t[i]];
      c.globalAlpha = .5; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(mix(a.x, b.x, k), mix(a.y, b.y, k)); c.stroke();
    }
  }
  for (const p of punti) {
    const k = assorbi ? 1 : esce((tS - p.ritardo) / 1.2), dist = Math.max(L, A) * .8;
    let x = mix(cx + Math.cos(p.da) * dist, p.x, k), y = mix(cy + Math.sin(p.da) * dist, p.y, k);
    let d = 22 + p.m * 18 + Math.sin(tempo * 3 + p.f) * 4;
    if (assorbi) { const z = morbido(assorbi * 1.5 - p.ritardo * .5); x = mix(x, anello.x, z); y = mix(y, anello.y, z * z); d *= 1 - z * .75; if (z >= 1) continue; }
    brilla(STELLA, x, y, d, k);
  }
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
}

// ───────────── proiettore e proiezione ─────────────
const polvere = Array.from({ length: 34 }, () => ({ u: caso(-1, 1), v: Math.random(), s: caso(.02, .07), f: caso(0, TAU) }));
let apertura = 0, pieno = 0, accensioneT = 0, velo = 0;

// Il regalo: sfera nera opaca con ghiera zigrinata in alto, snodo e base rotonda con tre pulsanti.
// (x, y) è il centro della lente; in tutto è alto 114 px sotto quel punto.
const ALTO_PROIETTORE = 114, LENTE = 24;
function disegnaProiettore(x, y, a) {
  const R = 41, CY = 41, luce = apertura;
  c.save(); c.translate(x, y); c.lineCap = c.lineJoin = "round";
  // alone sul tavolo
  c.globalCompositeOperation = "lighter"; c.save(); c.translate(0, 111); c.scale(1, .15); brilla(LUCE, 0, 0, 290, a * (.1 + .3 * luce)); c.restore();
  c.globalCompositeOperation = "source-over"; c.globalAlpha = a;

  // base: tamburo basso con fascia argento
  let g = c.createLinearGradient(-38, 0, 38, 0);
  g.addColorStop(0, "#4c525b"); g.addColorStop(.18, "#a4abb3"); g.addColorStop(.6, "#7b828b"); g.addColorStop(1, "#3b4048");
  c.fillStyle = g; c.beginPath(); c.roundRect(-37, 104, 74, 10, 4); c.fill();
  g = c.createLinearGradient(-38, 0, 38, 0);
  g.addColorStop(0, "#15181d"); g.addColorStop(.25, "#3a3f48"); g.addColorStop(.6, "#22262c"); g.addColorStop(1, "#0d0f13");
  c.fillStyle = g; c.beginPath(); c.moveTo(-38, 109); c.lineTo(-38, 95); c.quadraticCurveTo(-38, 92.500, -35, 92.500);
  c.bezierCurveTo(-22, 92, -15, 91, -11, 87); c.lineTo(11, 87); c.bezierCurveTo(15, 91, 22, 92, 35, 92.500); c.quadraticCurveTo(38, 92.500, 38, 95); c.lineTo(38, 109); c.closePath(); c.fill();
  c.strokeStyle = "#6f8d96"; c.lineWidth = .9; c.globalAlpha = a * .75; c.stroke(); c.globalAlpha = a;
  c.fillStyle = "#8f98a3"; for (let i = 0; i < 11; i++) { c.beginPath(); c.arc(-20 + i * 4, 90.600 + Math.abs(i - 5) * .1, .55, 0, TAU); c.fill(); }
  // pannello con i tre pulsanti e le spie del timer
  c.fillStyle = "#0a0c0f"; c.strokeStyle = "#3d444e"; c.lineWidth = .8; c.beginPath(); c.roundRect(-24, 96, 40, 8.500, 4.200); c.fill(); c.stroke();
  for (let i = 0; i < 3; i++) { c.fillStyle = i === 0 && luce > 0 ? "#ffe6b8" : "#aab1ba"; c.beginPath(); c.arc(-18.500 + i * 8.500, 100.200, 2.900, 0, TAU); c.fill(); }
  c.fillStyle = "#86e0cf"; for (let i = 0; i < 3; i++) { c.globalAlpha = a * (i === 1 ? 1 : .4); c.beginPath(); c.arc(9, 98 + i * 2.200, .75, 0, TAU); c.fill(); } c.globalAlpha = a;

  // snodo
  g = c.createLinearGradient(-5, 0, 5, 0); g.addColorStop(0, "#50565f"); g.addColorStop(.4, "#b3bac2"); g.addColorStop(1, "#434850");
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 87, 8, 3.200, 0, 0, TAU); c.fill(); c.fillRect(-4.500, 78, 9, 9);

  // sfera, tagliata in alto dove poggia la ghiera
  const taglio = Math.asin((7 - CY) / R);
  const sfera = () => { c.beginPath(); c.arc(0, CY, R, taglio, Math.PI - taglio); c.closePath(); };
  g = c.createRadialGradient(-11, CY - 14, 2, -4, CY - 4, R * 1.120);
  g.addColorStop(0, "#8b929c"); g.addColorStop(.38, "#474d57"); g.addColorStop(.75, "#1b1e24"); g.addColorStop(1, "#0c0e12");
  c.fillStyle = g; sfera(); c.fill();
  c.save(); sfera(); c.clip();
  // feritoie in basso e giunto a metà
  c.strokeStyle = "#020305"; c.lineWidth = 1.700;
  for (let i = -5; i <= 5; i++) { const k = i / 5.500; c.beginPath(); c.moveTo(k * 33, CY + 27 - Math.abs(k) * 4); c.quadraticCurveTo(k * 29, CY + 34, k * 21, CY + 38); c.stroke(); }
  c.strokeStyle = "#05070a"; c.lineWidth = 1; c.beginPath(); c.ellipse(0, CY - 1, R, 2.400, 0, 0, Math.PI); c.stroke();
  // riflesso caldo della luce accesa sulla calotta
  if (luce > 0) { c.globalCompositeOperation = "lighter"; c.save(); c.translate(0, 8); c.scale(1, .42); brilla(LUCE, 0, 0, 96, a * .4 * luce); c.restore(); c.globalCompositeOperation = "source-over"; c.globalAlpha = a; }
  c.restore();
  // controluce: la stacca dal buio della stanza
  g = c.createLinearGradient(0, 4, 0, 82); g.addColorStop(0, luce > .5 ? "#ffe0ae" : "#9fb6bd"); g.addColorStop(.45, "#6f939c"); g.addColorStop(1, "#2c464e");
  c.strokeStyle = g; c.lineWidth = 1.300; c.globalAlpha = a * .9; sfera(); c.stroke(); c.globalAlpha = a;
  // levetta laterale
  c.fillStyle = "#4b515a"; c.beginPath(); c.ellipse(34, CY - 17, 6.500, 4.600, .25, 0, TAU); c.fill();
  g = c.createLinearGradient(34, 0, 43, 0); g.addColorStop(0, "#c3c9d0"); g.addColorStop(1, "#6a717b"); c.fillStyle = g; c.beginPath(); c.arc(38, CY - 16.500, 4.400, 0, TAU); c.fill();

  // ghiera: le 48 tacche diventano la zigrinatura
  g = c.createLinearGradient(-LENTE, 0, LENTE, 0); g.addColorStop(0, "#4d535c"); g.addColorStop(.35, "#a9b0b8"); g.addColorStop(1, "#4a5059");
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, LENTE + 1, (LENTE + 1) * .32, 0, Math.PI, 0); c.lineTo(LENTE + 2, 5.500); c.ellipse(0, 5.500, LENTE + 2, (LENTE + 2) * .32, 0, 0, Math.PI); c.closePath(); c.fill();
  c.strokeStyle = "#2a2e35"; c.lineWidth = .9; c.beginPath();
  for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI, px = Math.cos(t), py = Math.sin(t) * .32; c.moveTo(px * (LENTE + 1), py * (LENTE + 1) + .8); c.lineTo(px * (LENTE + 2), py * (LENTE + 2) + 5); } c.stroke();
  c.fillStyle = "#0b1216"; c.beginPath(); c.ellipse(0, 0, LENTE, LENTE * .32, 0, 0, TAU); c.fill();
  c.restore();
  disegnaAnello(x, y, LENTE, .32, tempo * .15, STELLE, a);
  c.save(); c.translate(x, y); c.scale(1, .4); c.globalCompositeOperation = "lighter"; brilla(LUCE, 0, 0, 58, a * (.12 + .88 * luce)); brilla(BIANCA, 0, 0, 38, a * luce); c.restore();
  c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
}

function disegnaProiezione(dt) {
  const x = anello.x, y = anello.y + pieno * 260;
  c.globalAlpha = 1; c.fillStyle = "#02080b"; c.fillRect(0, 0, L, A);
  const sfarfallio = apertura < 1 ? .6 + .4 * Math.sin(tempo * 60) * (1 - apertura) + .4 * apertura : 1;
  const alto = anello.y - 26, cy = mix(alto * .5, A / 2, pieno), rx = mix(Math.min(L * .7, 330), L * 1.5, pieno) * esce(apertura), ry = mix(alto * .56, A * 1.5, pieno) * esce(apertura);
  if (apertura > .01) {
    // immagine proiettata, con i bordi che sfumano nel buio della stanza
    pk.globalCompositeOperation = "source-over"; pk.globalAlpha = 1;
    nebulosa(pk, NEB_X - cielo.x * .5, NEB_Y - cielo.y * .5, GIRO / 4, 860, 1, L, A);
        velo = insegui(velo, scena === "messaggio" ? .42 : 0, 2.5, dt); // dietro al messaggio il cielo si abbassa
    if (velo > .01) { pk.globalAlpha = velo; pk.fillStyle = "#06141b"; pk.fillRect(0, 0, L, A); }
    pk.globalCompositeOperation = "lighter"; disegnaStelleCielo(pk);
    if (pieno < .99) {
      pk.globalCompositeOperation = "destination-in"; pk.globalAlpha = 1; pk.save(); pk.translate(L / 2, cy); pk.scale(rx, ry);
      const m = pk.createRadialGradient(0, 0, 0, 0, 0, 1); m.addColorStop(0, "#000"); m.addColorStop(.68, "rgba(0,0,0,.95)"); m.addColorStop(.88, "rgba(0,0,0,.3)"); m.addColorStop(1, "rgba(0,0,0,0)");
      pk.fillStyle = m; pk.fillRect(-9, -9, 18, 18); pk.restore();
    }
    c.globalAlpha = limita(sfarfallio * apertura, 0, 1); c.drawImage(proiezione, 0, 0, L, A);
    pk.globalCompositeOperation = "source-over"; pk.clearRect(0, 0, L, A);
    // raggi
    c.globalCompositeOperation = "lighter";
    const meta = cy + ry * .1, forza = (1 - pieno) * apertura * sfarfallio;
    if (forza > .01) {
      const g = c.createLinearGradient(0, y, 0, meta); g.addColorStop(0, "rgba(255,228,178,.6)"); g.addColorStop(.35, "rgba(255,216,160,.17)"); g.addColorStop(1, "rgba(255,216,160,0)");
      c.fillStyle = g;
      for (let i = 0; i < 6; i++) {
        const o = calmo ? 0 : Math.sin(tempo * .5 + i * 1.9) * .16, w = [1.02, .86, .68, .5, .32, .16][i];
        c.globalAlpha = forza * .34; c.beginPath(); c.moveTo(x - 17, y); c.lineTo(x + 17, y); c.lineTo(L / 2 + rx * (w + o), meta); c.lineTo(L / 2 - rx * (w - o), meta); c.fill();
      }
      for (const p of polvere) { p.v = (p.v + p.s * dt) % 1; const yy = mix(y, meta, p.v), xx = x + p.u * mix(20, rx * .9, p.v) + Math.sin(tempo + p.f) * 4; brilla(LUCE, xx, yy, 6, forza * .6 * Math.sin(p.v * Math.PI)); }
    }
    c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
  }
  if (pieno < .99) disegnaProiettore(x, y, anello.a * (1 - pieno));
}

// ───────────── il cielo da esplorare ─────────────
const GIRO = 2400; // il cielo si richiude dopo 2400 px
const NEB_X = 60, NEB_Y = 720; // quale pezzo di nebulosa sta dietro agli auguri
const cielo = { x: 0, y: 0, vx: 0, vy: 0, trovate: 0, sotto: null };
const astri = Array.from({ length: 460 }, () => ({ x: Math.random() * GIRO, y: caso(-900, 900), d: 3 + Math.random() ** 4 * 15, f: caso(0, TAU), m: Math.random() }));
const chiudi = (n) => Array.from({ length: n }, (_, i) => [i, (i + 1) % n]);

// Ciuffi di pelo tra due punti (lato: da che parte sporgono), e nuvola di lana attorno a un'ellisse
function pelo(x0, y0, x1, y1, n, h, lato = 1) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), nx = -dy / d * lato, ny = dx / d * lato; let o = "";
  const q = (t, a) => `${(x0 + dx * t + nx * a).toFixed(1)},${(y0 + dy * t + ny * a).toFixed(1)}`;
  for (let i = 0; i < n; i++) { const a = h * [1, .72, 1.15, .85][i % 4]; o += `Q${q((i + .15) / n, a * .75)} ${q((i + .7) / n, a)} Q${q((i + .75) / n, a * .35)} ${q((i + 1) / n, 0)} `; }
  return o;
}
function lana(cx, cy, rx, ry, n) {
  const q = (i) => { const a = i / n * TAU; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; };
  let o = `M${q(0)}`; for (let i = 1; i <= n; i++) { const a = q(i - 1), b = q(i), r = (Math.hypot(b[0] - a[0], b[1] - a[1]) * .56).toFixed(1); o += `A${r},${r} 0 0 1 ${b}`; }
  return o + "Z";
}
// Fiori: petali tondi oppure a punta di stella; foglia tra due punti
function petali(x, y, r, n, stella, giro) {
  let o = ""; const q = (a, d) => `${(x + Math.cos(a) * d).toFixed(1)},${(y + Math.sin(a) * d).toFixed(1)}`, m = Math.PI / n;
  for (let i = 0; i < n; i++) { const a = giro - Math.PI / 2 + i / n * TAU; o += stella ? `M${x},${y}Q${q(a - m * 1.15, r * .72)} ${q(a, r)}Q${q(a + m * 1.15, r * .72)} ${x},${y}Z` : `M${x},${y}C${q(a - m * 1.5, r * .8)} ${q(a - m * .9, r * 1.12)} ${q(a, r)}C${q(a + m * .9, r * 1.12)} ${q(a + m * 1.5, r * .8)} ${x},${y}Z`; }
  return o;
}
function foglia(x0, y0, x1, y1, w) { const d = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / d * w, ny = (x1 - x0) / d * w, mx = (x0 + x1) / 2, my = (y0 + y1) / 2; return `M${x0},${y0}Q${mx + nx},${my + ny} ${x1},${y1}Q${mx - nx},${my - ny} ${x0},${y0}Z`; }
// Mattoni dell'arco: giunti radiali nella volta e corsi sfalsati nei pilastri; conci() scurisce o schiarisce alcuni conci
function mattoni() {
  let o = "";
  for (let i = 1; i < 11; i++) { const a = Math.PI + i / 11 * Math.PI; o += `M${(Math.cos(a) * 58).toFixed(1)},${(10 + Math.sin(a) * 58).toFixed(1)}L${(Math.cos(a) * 82).toFixed(1)},${(10 + Math.sin(a) * 82).toFixed(1)}`; }
  o += "M-82,10L-58,10M58,10L82,10";
  for (let y = 24, r = 0; y < 96; y += 14, r++) { o += `M-82,${y}L-58,${y}M58,${y}L82,${y}`; const x = r % 2 ? 6 : 14; o += `M${-82 + x},${y}L${-82 + x},${y + 14}M${58 + x},${y}L${58 + x},${y + 14}`; }
  return o.replace(/M(-?[\d.]+),(\d+)L(-?[\d.]+),(1\d\d)/g, "");
}
function conci(quali) {
  return quali.map((i) => { const a0 = Math.PI + i / 11 * Math.PI, a1 = Math.PI + (i + 1) / 11 * Math.PI, p = (a, r) => `${(Math.cos(a) * r).toFixed(1)},${(10 + Math.sin(a) * r).toFixed(1)}`; return `M${p(a0, 59.500)}L${p(a0, 80.500)}A80.500,80.500 0 0 1 ${p(a1, 80.500)}L${p(a1, 59.500)}A59.500,59.500 0 0 0 ${p(a0, 59.500)}Z`; }).join("");
}
const tondo = (x, y, r, ry = r) => `M${x - r},${y}a${r},${ry} 0 1 0 ${r * 2},0a${r},${ry} 0 1 0 ${-r * 2},0Z`;

// Ogni figura: p = stelle, l = linee tra le stelle (unità -1..1); arte = illustrazione (unità -100..100)
// Ogni tratto dell'illustrazione: [tracciato, riempimento, contorno, spessore, spostamento]
const CREMA = "#fff1d6", SCURO = "#0b222a", OCRA = "#f0a94e", ROSA = "#ff8f78", MARE = "#86e0cf", ALBICOCCA = "#f6c48d";
const FIGURE = [
  { id: "brodo",
    p: [[-.82, .05], [-.64, .54], [-.3, .84], [.3, .84], [.64, .54], [.82, .05], [0, .25], [-.38, -.28], [-.24, -.55], [-.38, -.85], [0, -.3], [.14, -.6], [0, -.94], [.38, -.28], [.52, -.55], [.38, -.85]],
    l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [7, 8], [8, 9], [10, 11], [11, 12], [13, 14], [14, 15]],
    arte: [
      ["M-78,18C-108,8 -110,50 -70,46M78,18C108,8 110,50 70,46", null, CREMA, 7],
      ["M-30,80L-36,94L36,94L30,80Z", "#b9c9c4", SCURO, 2],
      ["M-82,5C-80,54 -50,82 -28,84L28,84C50,82 80,54 82,5Z", CREMA, SCURO, 2.5],
      ["M-73,34C-40,50 40,50 73,34", null, MARE, 5],
      [tondo(0, 5, 82, 20), "#e6efe9", SCURO, 2.5], [tondo(0, 7, 71, 14.5), OCRA, SCURO, 1.5],
      [tondo(-38, 5, 9, 3.4) + tondo(44, 8, 11, 4) + tondo(-8, 14, 7, 2.600) + tondo(16, 0, 6, 2.200), "#ffd58a", null, 0],
      // tortellini
      ["M-30,11c3,-9 17,-9 19,0c-4,5 -15,5 -19,0zM20,11c3,-8 15,-8 17,0c-4,4 -13,4 -17,0zM-4,4c3,-8 14,-8 16,0c-3,4 -13,4 -16,0z", "#fff3cf", "#a8662a", 1.6],
      ["M-38,-22C-54,-40 -20,-52 -34,-70S-22,-96 -34,-104M0,-24C-16,-44 18,-58 4,-78S16,-100 4,-112M38,-22C22,-40 56,-52 42,-70S54,-96 42,-104", null, "#ffffff99", 5],
    ] },
  { id: "raj", // briquet griffon vendéen: albicocca e bianco, orecchie corte e scure, striscia bianca sul muso
    p: [[-.78, -.54], [-.54, -.68], [-.3, -.54], [-.24, -.08], [-.54, .14], [-.84, -.08], [-1, -.2], [-.08, -.2], [.2, -.15], [.6, -.12], [.72, -.46], [.83, -.84], [.74, .32], [.6, .87], [-.3, .87], [-.34, .4], [-.54, -.22]],
    l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [2, 7], [2, 8], [8, 9], [9, 10], [10, 11], [9, 12], [12, 13], [12, 15], [15, 14], [3, 15]],
    arte: [
      // coda a sciabola, allegra, con la punta chiara
      [`M56,-4C62,-28 67,-54 83,-86${pelo(83, -86, 78, 4, 6, 11, -1)}Z`, ALBICOCCA, SCURO, 2],
      [`M73,-62C76,-70 79,-78 83,-86${pelo(83, -86, 82, -56, 2, 10, -1)}Z`, CREMA, null, 0],
      // zampe dietro, corpo, zampe davanti
      ["M-8,32L-7,79C-17,81 -17,88 -8,88L13,88L14,32ZM24,28L31,56L27,79C17,81 17,88 27,88L47,88L54,30Z", "#cdb08a", SCURO, 2],
      [`M-34,-12C0,-18 36,-16 58,-13C78,-8 82,12 76,34${pelo(76, 34, -38, 44, 10, 11, 1)}C-50,26 -48,-2 -34,-12Z`, CREMA, SCURO, 2.400],
      [`M-22,-14C10,-17 40,-15 57,-12C76,-7 80,10 75,26${pelo(75, 26, -14, 22, 8, 9, 1)}C-22,10 -26,-4 -22,-14Z`, ALBICOCCA, null, 0],
      ["M-2,-6q7,5 6,14M16,-9q7,6 6,15M34,-8q7,6 5,15M52,-5q6,6 4,14M8,6q6,5 5,12M28,7q6,5 4,12M46,8q5,5 3,11", null, "#fff1d6bb", 2.200],
      ["M-24,20q5,6 3,12M-10,27q5,5 3,10M12,27q5,5 3,9M34,28q5,4 3,8", null, "#cbb48c", 2],
      [`M-44,34L-41,78C-53,80 -53,88 -43,88L-18,88L-17,34${pelo(-17, 34, -44, 34, 3, 12, 1)}Z`, CREMA, SCURO, 2],
      [`M48,28C48,42 54,50 53,60L50,78C39,80 39,88 49,88L72,88C72,74 76,60 79,46L79,28${pelo(79, 28, 48, 28, 3, 12, 1)}Z`, CREMA, SCURO, 2],
      ["M-46,88v-5M-38,88v-5M46,88v-5M54,88v-5", null, SCURO, 1.600],
      // testa (spostata più in alto del corpo con l'ultimo valore)
      ...[
        [`M-78,-34${pelo(-78, -34, -26, -34, 6, 12, -1)}C-18,-20 -18,-6 -20,10${pelo(-20, 10, -50, 27, 4, 13, -1)}${pelo(-50, 27, -84, 10, 4, 13, -1)}C-86,-6 -86,-20 -78,-34Z`, ALBICOCCA, SCURO, 2.400],
        // striscia bianca dalla fronte, che si allarga su muso e barba
        [`M-52,-41C-47,-34 -47,-22 -43,-12 -33,-5C-25,0 -22,5 -22,10${pelo(-22, 10, -50, 25, 4, 11, -1)}${pelo(-50, 25, -82, 10, 4, 11, -1)}C-82,5 -79,0 -71,-5C-61,-12 -57,-22 -52,-41Z`, "#fff8ea", null, 0],
        // orecchie corte, piegate e scure, con i ciuffi chiari che ci cadono sopra
        [`M-70,-39C-88,-46 -103,-28 -102,-6${pelo(-102, -6, -82, 2, 4, 10, 1)}C-75,-10 -69,-22 -70,-39Z`, "#6a554a", SCURO, 2.200],
        [`M-34,-39C-16,-46 -1,-28 -2,-6${pelo(-2, -6, -22, 2, 4, 10, -1)}C-29,-10 -35,-22 -34,-39Z`, "#6a554a", SCURO, 2.200],
        ["M-93,-24q-4,8 -3,16M-85,-18q-3,8 -2,15M-11,-24q4,8 3,16M-19,-18q3,8 2,15", null, "#8b7365", 2],
        [`M-68,-42C-80,-45 -90,-40 -95,-29${pelo(-95, -29, -71, -22, 4, 10, 1)}Z`, ALBICOCCA, "#9a6a3c", 1.200],
        [`M-36,-42C-24,-45 -14,-40 -9,-29${pelo(-9, -29, -33, -22, 4, 10, -1)}Z`, ALBICOCCA, "#9a6a3c", 1.200],
        // occhi, sopracciglia che ci cadono sopra, baffi, tartufo
        [tondo(-65, -16, 5.600) + tondo(-39, -16, 5.600), "#3a2114", null, 0], [tondo(-66.500, -17.500, 1.800) + tondo(-40.500, -17.500, 1.800), "#ffffff", null, 0],
        [`M-56,-26Q-67,-38 -77,-24${pelo(-77, -24, -56, -26, 4, 6.500, 1)}ZM-48,-26Q-37,-38 -27,-24${pelo(-27, -24, -48, -26, 4, 6.500, -1)}Z`, "#fde3bf", "#9a6a3c", 1.300],
        ["M-54,5C-64,4 -74,10 -80,18M-54,7C-62,10 -69,17 -71,26M-50,5C-40,4 -30,10 -24,18M-50,7C-42,10 -35,17 -33,26M-52,0L-52,10", null, "#a58f70", 1.800],
        ["M-64,-7C-62,-16 -42,-16 -40,-7C-41,2 -49,5 -52,5C-55,5 -63,2 -64,-7Z", SCURO, null, 0], [tondo(-55, -9, 3.200, 1.700), "#ffffffaa", null, 0],
      ].map((t) => [...t, [-2, -17]]),
    ] },
  { id: "bouquet", // un mazzo di fiori, alcuni con i petali a stella
    p: [[0, -.42], [-.43, -.36], [.43, -.38], [-.24, -.78], [.26, -.8], [-.66, -.04], [.66, -.04], [0, .5], [-.27, .84], [.27, .84], [-.74, -.62], [.76, -.62]],
    l: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 6], [5, 7], [6, 7], [7, 8], [7, 9], [8, 9], [1, 10], [2, 11]],
    arte: [
      // foglie e rametti dietro ai fiori
      [foglia(-30, -20, -74, -62, 13) + foglia(30, -20, 76, -62, 13) + foglia(-14, -30, -52, -90, 12) + foglia(14, -30, 54, -92, 12) + foglia(0, -40, 2, -108, 11) + foglia(-34, -10, -84, -28, 12) + foglia(34, -10, 84, -28, 12), "#5fae8d", SCURO, 2],
      ["M-30,-20L-70,-58M30,-20L72,-58M-14,-30L-50,-86M14,-30L52,-88", null, "#3c7c66", 1.600],
      // gambi e carta
      ["M-12,70L-20,102M-4,70L-6,104M5,70L8,104M13,70L22,101", null, "#5fae8d", 5],
      ["M-70,-6C-40,-26 40,-26 70,-6L15,54L-15,54Z", "#c9b48f", SCURO, 2.400],
      ...[
        [-26, -76, 23, 6, false, "#86e0cf", "#fff8ea", .2], [28, -78, 23, 5, true, "#f0a94e", "#fff8ea", -.3],
        [-46, -38, 25, 5, true, "#ff8f78", "#ffe6b8", .1], [46, -40, 25, 7, false, "#c6b3f0", "#f0a94e", .3],
        [-22, -12, 18, 5, true, "#ffd58a", "#ff8f78", .5], [24, -12, 18, 6, false, "#ff8f78", "#fff8ea", .1],
        [0, -44, 31, 9, false, "#fff8ea", "#f0a94e", 0],
      ].flatMap(([x, y, raggio, n, stella, petalo, cuore, giro]) => [[petali(x, y, raggio, n, stella, giro), petalo, SCURO, 1.800], [tondo(x, y, raggio * .3), cuore, SCURO, 1.500]]),
      [[[-64, -50], [66, -52], [-8, -96], [8, -92], [-58, -72], [60, -74], [-2, -8]].map(([x, y]) => tondo(x, y, 3.400)).join(""), "#ffffff", SCURO, 1],
      // lembi davanti della carta, fiocco
      ["M-70,-6C-48,2 -12,24 15,54L-15,54Z", CREMA, SCURO, 2.400], ["M70,-6C48,2 12,24 -15,54L15,54Z", "#efdcb8", SCURO, 2.400],
      ["M-14,56L-30,86Q0,78 30,86L14,56Z", CREMA, SCURO, 2.400],
      ["M-4,58L-20,88L-12,86L-8,93L4,60ZM4,58L20,88L12,86L8,93L-4,60Z", "#e8705a", SCURO, 1.800],
      ["M0,55C-16,36 -38,40 -36,54C-36,68 -16,70 0,57C16,70 36,68 36,54C38,40 16,36 0,55Z", ROSA, SCURO, 2.200], [tondo(0, 56, 7), "#e8705a", SCURO, 2],
    ] },
  { id: "peoro", // una pecora un po' scema: occhi che vanno ognuno per conto suo e lingua di fuori
    p: [[-.7, -.44], [-.45, -.64], [-.2, -.44], [-.24, .08], [-.45, .26], [-.66, .08], [-.98, -.2], [.14, -.36], [.46, -.42], [.78, -.18], [.84, .16], [.6, .46], [.06, .5], [-.02, .92], [.48, .92], [.76, .92], [-.57, -.18], [-.33, -.22]],
    l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [2, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 3], [12, 13], [11, 14], [11, 15]],
    arte: [
      ["M4,40L-2,88M24,42L26,90M48,42L46,90M66,38L76,88", null, "#d9ab97", 8.500], ["M-9,92L5,92M19,93L33,93M39,93L53,93M69,92L84,90", null, SCURO, 6],
      [lana(88, -4, 10, 9, 6), "#fffaf0", SCURO, 2], [lana(36, 6, 52, 40, 13), "#fff6e4", SCURO, 2.500],
      ["M20,-8a9,9 0 1 1 10,12M52,-12a9,9 0 1 1 10,12M40,20a8,8 0 1 1 9,11M8,18a7,7 0 1 1 8,10", null, "#c9b995", 2.200],
      // orecchie
      ["M-66,-30C-86,-44 -106,-30 -102,-16C-88,-8 -72,-12 -64,-20ZM-24,-32C-6,-50 16,-42 16,-28C4,-16 -14,-14 -26,-22Z", "#e2b09d", SCURO, 2],
      // muso
      ["M-70,-40C-76,-6 -68,28 -45,28C-22,28 -14,-6 -20,-40C-30,-54 -60,-54 -70,-40Z", "#efc9b6", SCURO, 2.400],
      [lana(-45, -47, 25, 12, 8), "#fffaf0", SCURO, 2.200],
      // occhi di misura diversa
      [tondo(-58, -18, 12) + tondo(-32, -21, 9.500), "#ffffff", SCURO, 2], [tondo(-52, -12, 4.200) + tondo(-29, -27, 3.600), SCURO, null, 0],
      ["M-71,-31L-52,-34M-40,-36L-22,-31", null, SCURO, 2.600],
      [tondo(-51, 5, 2.200, 3) + tondo(-40, 5, 2.200, 3), SCURO, null, 0],
      // sorriso storto, denti e lingua
      ["M-43,17C-46,38 -26,42 -27,14Z", ROSA, SCURO, 2], ["M-35,18L-34,30", null, "#b5483a", 1.600],
      ["M-61,11C-54,21 -36,21 -25,11", null, SCURO, 2.600], ["M-54,16.500L-53,24L-46,25L-45.500,18.500Z", "#ffffff", SCURO, 1.500],
    ] },
  { id: "arco", // un uomo sotto un arco di mattoni, con una bottiglia di vino in mano
    p: [[-.82, .96], [-.82, .1], [-.58, -.48], [0, -.72], [.58, -.48], [.82, .1], [.82, .96], [-.02, -.26], [0, -.04], [-.32, .3], [.34, -.1], [.5, -.46], [0, .44], [-.16, .94], [.16, .94]],
    l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [7, 8], [8, 9], [8, 10], [10, 11], [8, 12], [12, 13], [12, 14]],
    arte: [
      // il buio sotto l'arco
      ["M-58,96L-58,10A58,58 0 0 1 58,10L58,96Z", "#0e2a31", null, 0],
      // arco e pilastri di mattoni, con la chiave di volta
      ["M-82,96L-82,10A82,82 0 0 1 82,10L82,96L58,96L58,10A58,58 0 0 0 -58,10L-58,96Z", "#d9774f", SCURO, 2.500],
      [mattoni(), null, "#7a3a24", 1.600],
      [conci([1, 3, 5, 7, 9]), "#e8916a", null, 0],
      ["M-8,-81L8,-81L6,-58L-6,-58Z", "#f0a07a", SCURO, 1.800],
      // gambe un po' storte e scarpe
      ["M-12,44C-14,62 -20,76 -18,90L-8,90C-8,76 -3,62 -1,46ZM1,46C3,62 10,76 10,90L20,90C20,76 14,60 12,44Z", "#4d6f8c", SCURO, 2],
      ["M-24,96C-26,90 -20,87 -9,88L-7,96ZM8,96L9,88C20,87 26,90 25,96Z", "#2a2320", SCURO, 1.600],
      // camicia a righe con la pancia
      ["M-16,-6C-22,8 -22,30 -14,46L14,46C24,30 22,8 16,-6C8,-10 -8,-10 -16,-6Z", "#86e0cf", SCURO, 2.200],
      ["M-11,-8L-14,44M0,-9L0,46M11,-8L14,44", null, "#5ab3a3", 2],
      ["M-14,46L14,46L13,51L-13,51Z", "#2a2320", null, 0], [tondo(0, 48.500, 2.400), "#f0a94e", null, 0],
      // braccio a riposo
      ["M-15,-3C-24,6 -30,18 -31,30", null, SCURO, 8.500], ["M-15,-3C-24,6 -30,18 -31,30", null, "#86e0cf", 5.500], [tondo(-31, 31, 5), "#f2c4a2", SCURO, 1.600],
      // bottiglia alzata, un po' inclinata
      ["M28,-4L36,-1L50,-37L42,-40Z", "#2f6b4f", SCURO, 2], ["M45,-39L49,-37.500L55,-52L51,-53.500Z", "#2f6b4f", SCURO, 1.600],
      ["M50.500,-53L54.500,-51.500L56.500,-56L52.500,-57.500Z", "#c49a6c", SCURO, 1.200], ["M33,-15L41,-12L45,-23L37,-26Z", CREMA, null, 0],
      ["M30,-6L38,-2", null, "#8b2f3c", 2], ["M43,-35L35,-14", null, "#ffffff55", 1.500],
      // braccio che la tiene
      ["M15,-3C22,-2 28,-6 33,-11", null, SCURO, 8.500], ["M15,-3C22,-2 28,-6 33,-11", null, "#86e0cf", 5.500], [tondo(34, -11, 5), "#f2c4a2", SCURO, 1.600],
      // testa: guance rosse, naso a peperone, occhi beati, sorriso storto
      ["M-4,-10L4,-10L4,-4L-4,-4Z", "#f2c4a2", null, 0],
      // testa: guarda dritto verso chi guarda, sorriso aperto, papalina in testa
      [tondo(-1, -25, 15.500, 16), "#f2c4a2", SCURO, 2],
      [tondo(-15.500, -23, 3, 4) + tondo(13.500, -23, 3, 4), "#f2c4a2", SCURO, 1.400],
      ["M-15.500,-27C-15,-37 -7,-41 -1,-41C5,-41 13,-37 13.500,-27C10,-32 4,-34.500 -1,-34.500C-6,-34.500 -12,-32 -15.500,-27Z", "#6b4a35", null, 0],
      ["M-15.500,-29C-16,-26 -15.500,-24.500 -14,-23.500M13.500,-29C14,-26 13.500,-24.500 12,-23.500", null, "#6b4a35", 2.400],
      [tondo(-10.500, -17, 3.800, 2.600) + tondo(8.500, -17, 3.800, 2.600), "#ff9a8a", null, 0],
      [tondo(-7, -24.500, 2.500, 2.900) + tondo(5, -24.500, 2.500, 2.900), "#ffffff", SCURO, 1.100],
      [tondo(-7, -24.300, 1.600) + tondo(5, -24.300, 1.600), "#2a1a12", null, 0], [tondo(-6.400, -25, .6) + tondo(5.600, -25, .6), "#ffffff", null, 0],
      ["M-10,-29.500Q-7,-31.300 -4.300,-29.700M2.300,-29.700Q5,-31.300 8,-29.500", null, "#6b4a35", 1.500],
      [tondo(-1, -19.500, 2.500, 2.100), "#e8705a", SCURO, 1],
      ["M-8,-15C-5.500,-9 3.500,-9 6,-15C2,-13.800 -4,-13.800 -8,-15Z", "#7a2f2a", SCURO, 1.400], ["M-6.500,-14.700C-3,-13.900 1,-13.900 4.500,-14.700L4,-13.300C1,-12.700 -3,-12.700 -6,-13.300Z", "#ffffff", null, 0],
      // papalina: zuccotto a spicchi sulla sommità del capo, con il picciolo
      ["M-11,-35.500C-11.500,-44.500 9.500,-44.500 9,-35.500C3,-37.500 -5,-37.500 -11,-35.500Z", "#8b2f3c", SCURO, 1.600],
      ["M-1,-36.800L-1,-44.300M-6.500,-36.300C-6.500,-40 -4.500,-43 -1,-44.300M4.500,-36.300C4.500,-40 2.500,-43 -1,-44.300", null, "#5e1c27", 1],
      ["M-7,-42C-5,-43.200 -3,-43.800 -1.500,-43.900", null, "#c45a68", 1.100],
      [tondo(-1, -45.200, 1.500), "#8b2f3c", SCURO, 1],
    ] },
].map((f, i) => ({ ...f, x: 330 + i * GIRO / 5, y: [-30, 130, -150, 90, -110][i], t: -1, vista: 0 }));

// Le illustrazioni si dipingono una volta sola, in una tela da 2,5 unità di lato
for (const f of FIGURE) {
  f.tela = nuovaTela(750, 750); const k = f.tela.getContext("2d");
  k.translate(375, 375); k.scale(3, 3); k.lineJoin = k.lineCap = "round";
  for (const [d, pieno, bordo, spess, [sx, sy] = [0, 0]] of f.arte) {
    const t = new Path2D(d); k.save(); k.translate(sx, sy);
    if (pieno) { k.fillStyle = pieno; k.fill(t); }
    if (bordo) { k.strokeStyle = bordo; k.lineWidth = spess; k.stroke(t); }
    k.restore();
  }
}

const avvolgi = (d) => ((d + GIRO / 2) % GIRO + GIRO) % GIRO - GIRO / 2;
function iniziaCielo() {
  clearTimeout(festa); Object.assign(cielo, { vx: 34, vy: 0, trovate: 0, sotto: null });
  FIGURE.forEach((f) => { f.t = -1; f.vista = 0; });
  $("#s-nome").classList.remove("visibile"); $("#s-nome").textContent = ""; contaCielo();
  $("#s-aiuto").textContent = TESTI.cielo.istruzioni;
}
function contaCielo() { $("#s-conta").textContent = TESTI.cielo.trovate.replace("{n}", cielo.trovate).replace("{tot}", FIGURE.length); }
let festa;
function aggiornaCielo(dt) {
  if (!dito) { cielo.x += cielo.vx * dt; cielo.y += cielo.vy * dt; cielo.vx = insegui(cielo.vx, calmo ? 0 : 10, 1.6, dt); cielo.vy = insegui(cielo.vy, 0, 3, dt); }
  cielo.y = limita(cielo.y, -260, 260);
  for (const f of FIGURE) {
    if (f.t >= 0) f.t += dt;
    // per far sparire il nome bisogna allontanarsi un po' di più che per farlo comparire: così non sfarfalla
    const largo = cielo.sotto === f ? 1.35 : 1;
    const vicino = tS > 1.6 && Math.abs(avvolgi(f.x - cielo.x)) < Math.min(L * .24, 150) * largo && Math.abs(f.y - cielo.y) < A * .2 * largo;
    f.vista = vicino ? f.vista + dt : 0;
    if (f.vista > .3) {
      if (cielo.sotto !== f) { cielo.sotto = f; $("#s-nome").textContent = TESTI.cielo.nomi[f.id] || ""; $("#s-nome").classList.add("visibile"); }
      if (f.t < 0) scopri(f);
    } else if (!vicino && cielo.sotto === f) { cielo.sotto = null; $("#s-nome").classList.remove("visibile"); }
  }
}
function scopri(f) {
  f.t = 0; cielo.trovate++; contaCielo(); Suoni.trovata();
  if (cielo.trovate < FIGURE.length) return;
  festa = setTimeout(() => {
    if (scena !== "cielo") return;
    $("#s-aiuto").textContent = TESTI.cielo.fine;
    for (let i = 0; i < 7; i++) setTimeout(() => { if (scena === "cielo") { supernova(caso(.15, .85) * L, caso(.2, .75) * A, caso(.8, 1.3)); Suoni.supernova(); } }, i * 330);
  }, 2200);
}
function disegnaStelleCielo(k) {
  for (const s of astri) {
    const x = L / 2 + avvolgi(s.x - cielo.x), y = A / 2 + s.y - cielo.y;
    if (x < -20 || x > L + 20 || y < -20 || y > A + 20) continue;
    brilla(s.m < .16 ? LUCE : s.m < .26 ? MENTA : BIANCA, x, y, s.d, .62 + .38 * Math.sin(tempo * 1.7 + s.f), k);
  }
}
function disegnaFigure() {
  const k = Math.min(L * .36, 150); c.lineCap = "round";
  for (const f of FIGURE) {
    const x = L / 2 + avvolgi(f.x - cielo.x), y = A / 2 + f.y - cielo.y; if (x < -k * 1.3 || x > L + k * 1.3) continue;
    const svelata = morbido((f.t - .9) / 1.1); // prima le linee, poi l'illustrazione
    if (svelata > 0) { c.globalAlpha = svelata * .86 * pieno; c.drawImage(f.tela, x - k * 1.25, y - k * 1.25, k * 2.5, k * 2.5); }
    c.globalCompositeOperation = "lighter";
    if (f.t >= 0) {
      c.strokeStyle = "#ffe6b8"; c.lineWidth = 1.5; const tenue = mix(.7, .3, svelata);
      f.l.forEach(([a, b], i) => { const z = limita((f.t - i * .07) / .35, 0, 1); if (!z) return; const p = f.p[a], q = f.p[b]; c.globalAlpha = tenue * pieno; c.beginPath(); c.moveTo(x + p[0] * k, y + p[1] * k); c.lineTo(x + mix(p[0], q[0], z) * k, y + mix(p[1], q[1], z) * k); c.stroke(); });
    }
    f.p.forEach((p, i) => brilla(f.t >= 0 ? STELLA : STELLA_M, x + p[0] * k, y + p[1] * k, (f.t >= 0 ? 30 - svelata * 8 : 22) + Math.sin(tempo * 3 + i) * 4, pieno * (1 - svelata * .35)));
    c.globalCompositeOperation = "source-over";
  }
  c.globalAlpha = 1;
}
function disegnaCadenti(dt) {
  prossimaCadente -= dt;
  if (prossimaCadente < 0) { prossimaCadente = caso(1.8, 4.5); cadenti.push({ x: caso(.1, .9) * L, y: caso(.05, .4) * A, a: caso(.35, .8) * (Math.random() < .5 ? 1 : -1) + Math.PI / 2, t: 0 }); }
  c.globalCompositeOperation = "lighter";
  for (const s of cadenti) {
    s.t += dt; const k = s.t / .8, d = k * 230, x = s.x + Math.cos(s.a) * d, y = s.y + Math.sin(s.a) * d, cx = x - Math.cos(s.a) * 80, cy = y - Math.sin(s.a) * 80;
    const g = c.createLinearGradient(x, y, cx, cy); g.addColorStop(0, "rgba(255,244,220,.9)"); g.addColorStop(1, "rgba(255,244,220,0)");
    c.globalAlpha = Math.sin(limita(k, 0, 1) * Math.PI); c.strokeStyle = g; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, y); c.lineTo(cx, cy); c.stroke();
  }
  cadenti = cadenti.filter((s) => s.t < .8); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
}

// ───────────── ciclo principale ─────────────
function bersaglioAnello() {
  if (scena === "chiamata") return { x: L / 2, y: (zona.su + zona.giu) / 2, r: Math.min(L * .455, 210, (zona.base - 40) / 2), a: 1 };
  if (scena === "diario") return { x: L / 2 + Math.min(L, 480) * .36, y: 70, r: Math.min(L, 480) * .56, a: .34 };
  if (scena === "costellazione") return { x: L / 2, y: A * .5, r: Math.max(L, A) * .75, a: 0 };
  return { x: L / 2, y: zona.base - ALTO_PROIETTORE - 10, r: LENTE, a: 1 };
}
function quadro(dt) {
  tempo += dt; tS += dt;
  scossa = Math.max(0, scossa - dt * 2.6); lampo = Math.max(0, lampo - dt * 1.3);
  if (!(scena === "gioco" && G.fine >= 0)) velocita = insegui(velocita, VELOCITA[scena], scena === "costellazione" ? 3.2 : 1.8, dt);
  const b = bersaglioAnello(), f = scena === "messaggio" || scena === "auguri" ? 9 : 2.6;
  for (const k of ["x", "y", "r", "a"]) anello[k] = insegui(anello[k], b[k], f, dt);
  anello.rot += dt * .04;

  const proietta = scena === "auguri" || scena === "messaggio" || scena === "cielo";
  if (proietta) {
    accensioneT += dt; apertura = limita((accensioneT - .75) / 1.3, 0, 1);
    pieno = insegui(pieno, scena === "cielo" ? 1 : 0, 2.6, dt);
  } else { apertura = pieno = 0; accensioneT = 0; }
  if (scena === "gioco") aggiornaGioco(dt);
  if (scena === "cielo") aggiornaCielo(dt); else if (proietta && !calmo) cielo.x += dt * 5;
  aggiornaParticelle(dt);

  c.save();
  if (scossa > 0) c.translate(caso(-7, 7) * scossa, caso(-7, 7) * scossa);
  if (proietta) {
    disegnaProiezione(dt);
    if (scena === "auguri" && accensioneT < 1.1) disegnaCostellazione(Math.max(.001, accensioneT / 1.1));
    if (apertura === 1) { disegnaCadenti(dt); }
    if (pieno > .02) disegnaFigure();
  } else {
    disegnaFondo(dt);
    if (scena === "chiamata") {
      for (let i = 0; i < 3 && !calmo; i++) { const k = (tempo * .28 + i / 3) % 1; c.globalAlpha = (1 - k) * .3 * anello.a; c.strokeStyle = "#86e0cf"; c.lineWidth = 1.2; c.beginPath(); c.arc(anello.x, anello.y, anello.r * (1.02 + k * .8), 0, TAU); c.stroke(); }
      c.globalAlpha = 1;
    }
    if (scena !== "gioco") disegnaAnello(anello.x, anello.y, anello.r, 1, anello.rot, anello.accese, anello.a, scena === "chiamata" && !calmo ? tempo * .22 : -1);
    if (scena === "gioco") disegnaGioco();
    if (scena === "costellazione") disegnaCostellazione();
  }
  disegnaParticelle();
  c.restore();
  if (lampo > 0) { c.globalAlpha = lampo * lampo; c.fillStyle = "#fff3d9"; c.fillRect(0, 0, L, A); c.globalAlpha = 1; }
}
let prima = 0;
// in orizzontale compare "Gira il telefono": intanto la partita resta ferma
const girato = matchMedia("(orientation: landscape) and (max-height: 460px) and (pointer: coarse)");
function ciclo(t) { const dt = girato.matches ? 0 : limita((t - prima) / 1000, 0, .05); prima = t; quadro(dt); requestAnimationFrame(ciclo); }

// ───────────── comandi ─────────────
const tasti = {};
let dito = null;
addEventListener("keydown", (e) => { if (e.key.startsWith("Arrow")) { tasti[e.key] = true; if (scena === "cielo") { if (e.key === "ArrowLeft") cielo.vx = -380; if (e.key === "ArrowRight") cielo.vx = 380; if (e.key === "ArrowUp") cielo.vy = -240; if (e.key === "ArrowDown") cielo.vy = 240; } } });
addEventListener("keyup", (e) => { delete tasti[e.key]; });
tela.addEventListener("pointerdown", (e) => {
  if (dito) return;
  dito = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() };
  try { tela.setPointerCapture(e.pointerId); } catch {}
});
tela.addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse" && scena === "gioco" && G.fine < 0) { // col mouse la nave segue il cursore, senza premere
    nave.tx = limita(e.clientX, 30, L - 30); nave.ty = limita(e.clientY, A * .3, A - 62);
    return;
  }
  if (!dito || e.pointerId !== dito.id) return;
  const dx = e.clientX - dito.x, dy = e.clientY - dito.y, ora = performance.now(), dt = Math.max(8, ora - (dito.tm || dito.t)) / 1000;
  dito.x = e.clientX; dito.y = e.clientY; dito.tm = ora;
  if (scena === "gioco" && G.fine < 0) { nave.tx = limita(nave.tx + dx * 1.3, 30, L - 30); nave.ty = limita(nave.ty + dy * 1.3, A * .3, A - 62); }
  if (scena === "cielo") { cielo.x -= dx; cielo.y -= dy; cielo.vx = mix(cielo.vx, -dx / dt, .5); cielo.vy = mix(cielo.vy, -dy / dt, .5); }
});
function alza(e) {
  if (!dito || e.pointerId !== dito.id) return;
  const fermo = Math.hypot(e.clientX - dito.x0, e.clientY - dito.y0) < 10 && performance.now() - dito.t < 450;
  if (fermo && e.type === "pointerup" && apertura === 1) { supernova(e.clientX, e.clientY); Suoni.supernova(); if (scena === "cielo") cielo.vx = 0; }
  dito = null;
}
tela.addEventListener("pointerup", alza); tela.addEventListener("pointercancel", alza);
// iOS concede l'audio solo dentro un tocco, e lo sospende dopo una telefonata o un blocco schermo
document.addEventListener("touchend", () => { if (scena !== "chiamata") Suoni.avvia(); }, { passive: true });
document.addEventListener("gesturestart", (e) => e.preventDefault());

// I bottoni stanno nello stesso punto: un doppio tocco non deve far saltare una scena
const clic = (id, fn) => $(id).addEventListener("click", () => { if (tS > (scena === "auguri" ? 2.4 : .6)) fn(); });
clic("#b-rispondi", () => { Suoni.avvia(); Suoni.tocco(); vai("diario"); });
clic("#b-comandi", () => { Suoni.avvia(); Suoni.tocco(); vai("gioco"); });
clic("#b-salta", () => { $("#c-esito").textContent = ""; lampo = calmo ? .3 : .8; Suoni.salto(); vai("costellazione"); });
clic("#b-accendi", () => {
  Suoni.accensione(); Suoni.auguri(); accensioneT = 0; anello.r = LENTE; anello.a = 0; vai("auguri");
  const b = bersaglioAnello(); anello.x = b.x; anello.y = b.y;
  for (let i = 0; i < 6; i++) setTimeout(() => { if (scena === "auguri") supernova(caso(.15, .85) * L, caso(.08, .5) * A, caso(.6, 1)); }, 2300 + i * 620);
});
clic("#b-leggi", () => { Suoni.tocco(); vai("messaggio"); });
clic("#b-cielo", () => { Suoni.tocco(); vai("cielo"); });
clic("#b-indietro", () => { Suoni.tocco(); vai("messaggio"); });
clic("#b-rigioca", () => { Suoni.tocco(); vai("gioco"); });
$("#b-audio").addEventListener("click", () => { const b = $("#b-audio"), si = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", si); Suoni.attiva(si); });

document.addEventListener("visibilitychange", () => { Suoni.pausa(document.hidden); dito = null; prima = performance.now(); });
addEventListener("resize", misura);
misura(); vai("chiamata");
if (document.fonts) document.fonts.ready.then(misura);
requestAnimationFrame((t) => { prima = t; ciclo(t); });

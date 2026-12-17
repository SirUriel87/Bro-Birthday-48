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
  const s = $(`[data-scena="${scena}"]`), t = s.querySelector(".testo"), b = s.querySelector(".basso");
  const rt = t && t.getBoundingClientRect(), rb = b && b.getBoundingClientRect();
  zona = { su: rt ? rt.top : 0, giu: rt ? rt.bottom : 0, base: rb ? rb.top : A };
  if (scena === "costellazione") preparaCostellazione();
}

const VELOCITA = { chiamata: 14, diario: 26, gioco: 150, costellazione: 3, auguri: 2, messaggio: 2, cielo: 0 };

function vai(nome) {
  scena = nome; tS = 0; document.body.dataset.scena = nome;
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

function disegnaProiettore(x, y, a) {
  // y è il centro della lente, vista quasi di taglio: il proiettore punta verso l'alto
  c.save(); c.translate(x, y); c.globalAlpha = a;
  const r = 40, h = 52;
  c.globalCompositeOperation = "lighter"; c.save(); c.translate(0, h + 24); c.scale(1, .16); brilla(LUCE, 0, 0, 300, a * .35 * apertura); c.restore(); c.globalCompositeOperation = "source-over"; c.globalAlpha = a;
  // staffa a U
  c.strokeStyle = "#8fa5a3"; c.lineWidth = 6; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath(); c.moveTo(-r - 7, 26); c.lineTo(-r - 7, h + 12); c.quadraticCurveTo(-r - 7, h + 22, -r + 4, h + 22); c.lineTo(r - 4, h + 22); c.quadraticCurveTo(r + 7, h + 22, r + 7, h + 12); c.lineTo(r + 7, 26); c.stroke();
  // corpo cilindrico
  const g = c.createLinearGradient(-r, 0, r, 0);
  g.addColorStop(0, "#77898a"); g.addColorStop(.22, "#f2ece0"); g.addColorStop(.6, "#c3ccc7"); g.addColorStop(1, "#41585c");
  c.fillStyle = g; c.beginPath(); c.moveTo(-r, 0); c.lineTo(-r, h); c.ellipse(0, h, r, r * .3, 0, Math.PI, 0, true); c.lineTo(r, 0); c.closePath(); c.fill();
  c.fillStyle = "#17333a"; for (let i = 0; i < 5; i++) { c.beginPath(); c.roundRect(-18 + i * 8, h - 11 + [0, 1.5, 2, 1.5, 0][i], 3.600, 12, 1.800); c.fill(); }
  c.fillStyle = "#ff7a52"; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * (r + 7), 26, 5.500, 0, TAU); c.fill(); }
  // lente
  c.fillStyle = "#0b2027"; c.beginPath(); c.ellipse(0, 0, r, r * .36, 0, 0, TAU); c.fill();
  c.restore();
  disegnaAnello(x, y, r - 2, .36, tempo * .15, STELLE, a);
  c.save(); c.translate(x, y); c.scale(1, .42); c.globalCompositeOperation = "lighter"; brilla(LUCE, 0, 0, 74, a * (.15 + .85 * apertura)); brilla(BIANCA, 0, 0, 46, a * apertura); c.restore();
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
        c.globalAlpha = forza * .34; c.beginPath(); c.moveTo(x - 24, y); c.lineTo(x + 24, y); c.lineTo(L / 2 + rx * (w + o), meta); c.lineTo(L / 2 - rx * (w - o), meta); c.fill();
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
const cielo = { x: 0, y: 0, vx: 0, vy: 0, trovate: 0, fine: false };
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
const tondo = (x, y, r, ry = r) => `M${x - r},${y}a${r},${ry} 0 1 0 ${r * 2},0a${r},${ry} 0 1 0 ${-r * 2},0Z`;

// Ogni figura: p = stelle, l = linee tra le stelle (unità -1..1); arte = illustrazione (unità -100..100)
// Ogni tratto dell'illustrazione: [tracciato, riempimento, contorno, spessore]
const CREMA = "#fff1d6", SCURO = "#0b222a", BRUNO = "#e39a5b", OCRA = "#f0a94e", ROSA = "#ff8f78", MARE = "#86e0cf";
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
  { id: "raj", // basset griffon vendéen: lungo, basso, pelo ruvido, orecchie pendenti, barba e sopracciglia
    p: [[-.76, -.38], [-.52, -.52], [-.28, -.38], [-.22, .08], [-.52, .32], [-.82, .08], [-.97, .2], [-.06, .2], [.24, -.12], [.72, -.1], [.88, -.4], [.98, -.72], [.84, .34], [.76, .8], [-.3, .8], [-.22, .46], [-.52, -.06]],
    l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [2, 7], [2, 8], [8, 9], [9, 10], [10, 11], [9, 12], [12, 13], [12, 15], [15, 14], [3, 15]],
    arte: [
      // coda a sciabola, allegra
      [`M68,0C74,-22 78,-52 93,-84${pelo(93, -84, 90, 6, 6, 12, -1)}Z`, CREMA, SCURO, 2],
      // zampe dietro, corpo lungo e basso, zampe davanti corte
      ["M-8,46L-9,72C-20,73 -20,82 -11,82L12,82L14,46ZM46,46L46,72C35,73 35,82 44,82L66,82L68,46Z", "#cdbfa5", SCURO, 2],
      [`M-34,-6C0,-15 40,-11 70,-10C90,-6 96,20 89,56${pelo(89, 56, -40, 61, 12, 13, 1)}C-52,38 -48,6 -34,-6Z`, CREMA, SCURO, 2.400],
      [`M18,-12.500C36,-12 54,-11 68,-10C84,-2 82,20 66,22${pelo(66, 22, 24, 17, 5, 8, 1)}C10,8 10,-8 18,-12.500Z`, BRUNO, null, 0],
      ["M-10,14q5,6 3,13M4,24q5,6 3,13M40,32q5,5 3,12M-22,30q5,6 3,12M58,34q5,5 3,12M20,36q5,5 3,11", null, "#cbb48c", 2],
      [`M-46,52L-45,71C-58,73 -58,82 -47,82L-14,82L-14,52${pelo(-14, 52, -46, 52, 3, 12, 1)}Z`, CREMA, SCURO, 2],
      [`M62,50L62,71C50,73 50,82 61,82L91,82L92,50${pelo(92, 50, 62, 50, 3, 12, 1)}Z`, CREMA, SCURO, 2],
      ["M-50,82v-5M-42,82v-5M58,82v-5M66,82v-5", null, SCURO, 1.600],
      // testa
      [`M-78,-34${pelo(-78, -34, -26, -34, 6, 12, -1)}C-18,-20 -18,-6 -20,10${pelo(-20, 10, -50, 27, 4, 13, -1)}${pelo(-50, 27, -84, 10, 4, 13, -1)}C-86,-6 -86,-20 -78,-34Z`, CREMA, SCURO, 2.400],
      // orecchie lunghe e pelose
      [`M-73,-40C-96,-42 -106,-8 -104,20${pelo(-104, 20, -84, 22, 3, 12, 1)}C-76,2 -70,-18 -73,-40Z`, BRUNO, SCURO, 2.200],
      [`M-31,-40C-8,-42 2,-8 0,20${pelo(0, 20, -20, 22, 3, 12, -1)}C-28,2 -34,-18 -31,-40Z`, BRUNO, SCURO, 2.200],
      // occhi, sopracciglia che ci cadono sopra, baffi, tartufo
      [tondo(-64, -17, 5.600) + tondo(-40, -17, 5.600), "#3a2114", null, 0], [tondo(-65.500, -18.500, 1.800) + tondo(-41.500, -18.500, 1.800), "#ffffff", null, 0],
      [`M-54,-27Q-66,-39 -77,-25${pelo(-77, -25, -54, -27, 4, 6.500, 1)}ZM-50,-27Q-38,-39 -27,-25${pelo(-27, -25, -50, -27, 4, 6.500, -1)}Z`, "#fffaf0", "#8d7a5e", 1.300],
      ["M-54,5C-64,4 -74,10 -80,18M-54,7C-62,10 -69,17 -71,26M-50,5C-40,4 -30,10 -24,18M-50,7C-42,10 -35,17 -33,26M-52,0L-52,10", null, "#8d7a5e", 1.800],
      ["M-63,-7C-61,-15 -43,-15 -41,-7C-42,1 -50,4 -52,4C-54,4 -62,1 -63,-7Z", SCURO, null, 0], [tondo(-55, -8.500, 3, 1.600), "#ffffffaa", null, 0],
    ] },
  { id: "telecomando", p: [[-.36, -1], [.36, -1], [.36, 1], [-.36, 1], [0, -.68], [0, -.36], [.2, -.14], [0, .08], [-.2, -.14], [-.14, .5], [.14, .5]], l: [...chiudi(4), [5, 6], [6, 7], [7, 8], [8, 5], [9, 10]],
    arte: [
      ["M-22,-100L22,-100Q36,-100 36,-86L36,86Q36,100 22,100L-22,100Q-36,100 -36,86L-36,-86Q-36,-100 -22,-100Z", "#31525a", CREMA, 2.500],
      [tondo(0, -68, 8), ROSA, SCURO, 1.500], [tondo(0, -14, 24), "#1b3840", CREMA, 1.800], [tondo(0, -14, 8), CREMA, null, 0],
      [tondo(-14, 34, 6) + tondo(14, 34, 6) + tondo(-14, 52, 6) + tondo(14, 52, 6) + tondo(-14, 70, 6) + tondo(14, 70, 6), MARE, SCURO, 1.200],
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
  { id: "nave", p: [[0, -1], [.24, -.43], [.86, .37], [.87, .57], [.41, .43], [.34, .66], [0, .77], [-.34, .66], [-.41, .43], [-.87, .57], [-.86, .37], [-.24, -.43], [0, -.2], [.2, 0], [0, .2], [-.2, 0]], l: [...chiudi(12), [12, 13], [13, 14], [14, 15], [15, 12]],
    arte: [
      ["M0,-100C14,-94 21,-71 24,-43C34,-17 63,6 86,37L87,57C66,44 51,40 41,43L34,66L17,61L10,77L-10,77L-17,61L-34,66L-41,43C-51,40 -66,44 -87,57L-86,37C-63,6 -34,-17 -24,-43C-21,-71 -14,-94 0,-100Z", "#dfe6dd", SCURO, 2.500],
      ["M0,-83C13,-63 16,-29 17,49L0,63L-17,49C-16,-29 -13,-63 0,-83Z", "#b4c3be", null, 0],
      ["M23,-14L71,38M23,14L46,37M-23,-14L-71,38M-23,14L-46,37", null, "#4c686c", 2],
      [[0, 1, 2, 3, 4].map((i) => tondo(31 + i * 9.700, -12 + i * 10.600, 2.500) + tondo(-31 - i * 9.700, -12 + i * 10.600, 2.500)).join(""), OCRA, null, 0],
      [tondo(0, 0, 20), "#4fb3a6", SCURO, 3], [tondo(-6, -6, 5), "#d9fff6", null, 0], [tondo(0, -60, 10), SCURO, null, 0], [tondo(0, -60, 5), "#ffe6b8", null, 0],
    ] },
].map((f, i) => ({ ...f, x: 330 + i * GIRO / 5, y: [-30, 130, -150, 90, -110][i], t: -1, vista: 0 }));

// Le illustrazioni si dipingono una volta sola, in una tela da 2,5 unità di lato
for (const f of FIGURE) {
  f.tela = nuovaTela(750, 750); const k = f.tela.getContext("2d");
  k.translate(375, 375); k.scale(3, 3); k.lineJoin = k.lineCap = "round";
  for (const [d, pieno, bordo, spess] of f.arte) {
    const t = new Path2D(d);
    if (pieno) { k.fillStyle = pieno; k.fill(t); }
    if (bordo) { k.strokeStyle = bordo; k.lineWidth = spess; k.stroke(t); }
  }
}

const avvolgi = (d) => ((d + GIRO / 2) % GIRO + GIRO) % GIRO - GIRO / 2;
function iniziaCielo() {
  Object.assign(cielo, { vx: 34, vy: 0, trovate: 0, fine: false });
  FIGURE.forEach((f) => { f.t = -1; f.vista = 0; });
  $("#s-nome").classList.remove("visibile"); $("#s-nome").textContent = ""; contaCielo();
  $("#s-aiuto").textContent = TESTI.cielo.istruzioni;
}
function contaCielo() { $("#s-conta").textContent = TESTI.cielo.trovate.replace("{n}", cielo.trovate).replace("{tot}", FIGURE.length); }
let spegniNome;
function aggiornaCielo(dt) {
  if (!dito) { cielo.x += cielo.vx * dt; cielo.y += cielo.vy * dt; cielo.vx = insegui(cielo.vx, calmo ? 0 : 10, 1.6, dt); cielo.vy = insegui(cielo.vy, 0, 3, dt); }
  cielo.y = limita(cielo.y, -260, 260);
  for (const f of FIGURE) {
    if (f.t >= 0) { f.t += dt; continue; }
    const vicino = tS > 1.6 && Math.abs(avvolgi(f.x - cielo.x)) < Math.min(L * .24, 150) && Math.abs(f.y - cielo.y) < A * .2;
    f.vista = vicino ? f.vista + dt : 0;
    if (f.vista > .3) {
      f.t = 0; cielo.trovate++; contaCielo(); Suoni.trovata();
      const el = $("#s-nome"); el.textContent = TESTI.cielo.nomi[f.id] || ""; el.classList.add("visibile"); clearTimeout(spegniNome);
      if (cielo.trovate === FIGURE.length) spegniNome = setTimeout(() => {
        $("#s-aiuto").textContent = TESTI.cielo.fine; if (scena !== "cielo") return;
        for (let i = 0; i < 7; i++) setTimeout(() => { if (scena === "cielo") { supernova(caso(.15, .85) * L, caso(.2, .75) * A, caso(.8, 1.3)); Suoni.supernova(); } }, i * 330);
      }, 2200);
      else spegniNome = setTimeout(() => el.classList.remove("visibile"), 3200);
    }
  }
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
  return { x: L / 2, y: zona.base - 94, r: 38, a: 1 };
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
  Suoni.accensione(); Suoni.auguri(); accensioneT = 0; anello.r = 38; anello.a = 0; vai("auguri");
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

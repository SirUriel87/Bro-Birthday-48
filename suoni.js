// Tutti i suoni sono sintetizzati al momento: nessun file audio da scaricare.
const Suoni = (() => {
  let ctx, uscita, eco, tappeto, acceso = true;
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

  // "Tanti auguri" (melodia di pubblico dominio): [nota, durata in battiti].
  // Ogni stella raccolta suona la nota successiva. Con 48 stelle la melodia gira due
  // volte e si ferma a due note dalla fine: le ultime due arrivano col proiettore.
  const MELODIA = [
    [67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2],
    [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2],
    [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2],
    [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 3],
  ];

  function avvia() {
    if (ctx) { if (ctx.state !== "running") ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    // su iPhone fa suonare anche con l'interruttore laterale su silenzioso
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}
    ctx = new AC();
    uscita = ctx.createGain();
    uscita.gain.value = acceso ? .8 : 0;
    const limite = ctx.createDynamicsCompressor();
    uscita.connect(limite).connect(ctx.destination);
    eco = ctx.createDelay(1); eco.delayTime.value = .31;
    const ritorno = ctx.createGain(); ritorno.gain.value = .36;
    const filtro = ctx.createBiquadFilter(); filtro.type = "lowpass"; filtro.frequency.value = 2400;
    eco.connect(filtro).connect(ritorno).connect(eco);
    ritorno.connect(uscita);
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    avviaTappeto();
  }

  function avviaTappeto() {
    tappeto = ctx.createGain(); tappeto.gain.value = 0;
    const filtro = ctx.createBiquadFilter(); filtro.type = "lowpass"; filtro.frequency.value = 420;
    const lfo = ctx.createOscillator(); lfo.frequency.value = .06;
    const ampiezza = ctx.createGain(); ampiezza.gain.value = 190;
    lfo.connect(ampiezza).connect(filtro.frequency); lfo.start();
    for (const [nota, stonatura] of [[36, 0], [43, 4], [48, -5], [55, 3], [64, -3]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = nota < 45 ? "triangle" : "sawtooth";
      o.frequency.value = hz(nota); o.detune.value = stonatura;
      g.gain.value = nota < 45 ? .3 : .07;
      o.connect(g).connect(filtro); o.start();
    }
    filtro.connect(tappeto).connect(uscita);
    tappeto.gain.linearRampToValueAtTime(.22, ctx.currentTime + 4);
  }

  function campana(midi, quando = 0, durata = 1.1, volume = .2) {
    if (!ctx) return;
    const t = ctx.currentTime + quando;
    for (const [mult, peso, coda] of [[1, 1, 1], [2, .35, .6], [4.02, .12, .25]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = hz(midi) * mult;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(volume * peso, t + .008);
      g.gain.exponentialRampToValueAtTime(.0001, t + durata * coda);
      o.connect(g); g.connect(uscita); g.connect(eco);
      o.start(t); o.stop(t + durata * coda + .05);
    }
  }

  function soffio(da, a, durata, volume, tipo = "bandpass") {
    if (!ctx) return;
    const t = ctx.currentTime, n = Math.ceil(ctx.sampleRate * durata);
    const b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = b;
    const f = ctx.createBiquadFilter(); f.type = tipo; f.Q.value = .8;
    f.frequency.setValueAtTime(da, t);
    f.frequency.exponentialRampToValueAtTime(a, t + durata);
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + durata * .35);
    g.gain.exponentialRampToValueAtTime(.0001, t + durata);
    s.connect(f).connect(g).connect(uscita); s.start(t);
  }

  return {
    avvia,
    stella: (n) => campana(MELODIA[(n - 1) % MELODIA.length][0] + 12, 0, .9, .16),
    tocco: () => { campana(72, 0, .5, .12); campana(79, .07, .6, .1); },
    traente: () => { soffio(1800, 160, .7, .22); [84, 79, 76, 72].forEach((m, i) => campana(m, i * .06, .7, .13)); },
    scudoSu: () => { soffio(120, 900, .6, .25, "lowpass"); [60, 67, 72, 79].forEach((m, i) => campana(m, i * .05, 1, .13)); },
    scudoColpo: () => { soffio(1400, 120, .35, .45); campana(55, 0, .6, .2); campana(91, .02, .4, .07); },
    urto: () => { soffio(500, 60, .5, .7, "lowpass"); campana(41, 0, .5, .25); },
    salto: () => { soffio(140, 3200, 2.2, .4); },
    supernova: () => {
      const scala = [67, 69, 72, 74, 76, 79, 81, 84], i = Math.floor(Math.random() * 6);
      campana(scala[i], 0, 1.6, .14); campana(scala[i + 2], .09, 1.6, .1);
    },
    trovata: () => [67, 72, 76, 79].forEach((m, i) => campana(m, i * .11, 1.3, .13)),
    // le due note che mancavano, poi l'accordo
    accensione: () => {
      soffio(90, 1800, 1.6, .35);
      campana(86, .5, 1.1, .2); campana(84, 1.05, 3, .24);
      [60, 64, 67, 72].forEach((m) => campana(m, 1.05, 3.4, .12));
    },
    // melodia intera, con accordi sotto
    auguri: () => {
      if (!ctx) return;
      const inizio = 3.4, battito = .46; let t = inizio;
      MELODIA.forEach(([m, d]) => { campana(m + 12, t, Math.max(.8, d * battito * 2), .13); t += d * battito; });
      const DO = [48, 64, 67], SOL = [43, 62, 65], FA = [41, 60, 69];
      [[1, DO], [4, SOL], [7, SOL], [10, DO], [13, DO], [16, FA], [20, DO], [22, SOL], [23, DO]]
        .forEach(([b, note]) => note.forEach((m) => campana(m, inizio + b * battito, 1.8, .06)));
    },
    attiva(v) {
      acceso = v;
      if (ctx) uscita.gain.setTargetAtTime(v ? .8 : 0, ctx.currentTime, .05);
    },
    pausa(v) { if (ctx) (v ? ctx.suspend() : ctx.resume()).catch(() => {}); },
  };
})();

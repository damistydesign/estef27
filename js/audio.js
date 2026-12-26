
window.Sonido = (() => {
  let ctx, out, ruidoBuf;
  let activo = false;
  let paso = 0;
  let cuando = 0;
  let actual = "intro";

  // ==========================================
  // CONFIGURACIÓN DE MP3
  // ==========================================

  const mp3 = {
    slipknot: new Audio("./audio/slipknot.mp3"),
    ysy: new Audio("./audio/ysy.mp3"),
    ntvg: new Audio("./audio/ntvg.mp3")
  };

  // Segundo exacto desde donde comienza cada canción
  const inicio = {
    slipknot: 60,
    ysy: 23,
    ntvg: 26
  };

  // Canción asignada a cada sección
  const pistaPorTema = {
    slipknot: "slipknot",
    ysy: "ysy",
    ntvg: "ntvg",
    final: "ysy"
  };

  // Volumen independiente de cada sección
  const volumenPorTema = {
    slipknot: 0.7,
    ysy: 0.7,
    ntvg: 0.7,
    final: 0.25
  };

  Object.values(mp3).forEach(a => {
    a.loop = true;
    a.volume = 0.7;
    a.preload = "auto";
  });

  // ==========================================
  // VARIABLES DE REPRODUCCIÓN
  // ==========================================

  let pistaActual = null;

  // ==========================================
  // SINTETIZADOR ORIGINAL
  // ==========================================

  const hz = m => 440 * 2 ** ((m - 69) / 12);

  function tono(m, t, dur, vol, tipo = "sine", corte = 3000) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();

    o.type = tipo;
    o.frequency.value = hz(m);
    f.frequency.value = corte;

    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + .02);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);

    o.connect(f).connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + .1);
  }

  const bombo = (t, v = .5) => tono(28, t, .35, v);

  function golpe(t, v, frec, dur = .12) {
    const s = ctx.createBufferSource();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();

    s.buffer = ruidoBuf;
    f.type = "highpass";
    f.frequency.value = frec;

    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(.001, t + dur);

    s.connect(f).connect(g).connect(out);
    s.start(t);
    s.stop(t + dur);
  }

  const acorde = (ns, t, d, v, tipo, c) =>
    ns.forEach((n, i) => tono(n, t + i * .03, d, v, tipo, c));

  const prog = [
    [57,60,64],
    [53,57,60],
    [48,52,55],
    [55,59,62]
  ];

  // ==========================================
  // TEMAS ORIGINALES
  // ==========================================

  const temas = {

    intro: [.5, (p,t) => {
      if (p % 8 === 0)
        acorde([33,45,52,57], t, 5, .07, "sawtooth", 500);
    }],

    // Slipknot ahora utiliza MP3
    slipknot: [.11, () => {}],

    // YSY ahora utiliza MP3
    ysy: [.107, () => {}],

    // NTVG ahora utiliza MP3
    ntvg: [.25, () => {}],

    recuerdo: [.32, (p,t) => {
      const a = prog[(p>>3)%4];

      tono(a[p%3] + (p%8>5?24:12), t, 1.4, .07, "triangle");

      if (p%8===0)
        acorde(a, t, 3, .03);
    }],

    fotos: [.3, (p,t) => {
      const a = prog[(p>>3)%4];

      tono(a[[0,1,2,1][p%4]]+12, t, 1.6, .08);

      if (p%8===0) {
        acorde(a, t, 3.5, .04, "sawtooth", 800);
        tono(a[0]-12, t, 3, .1);
      }
    }],

    // El final utiliza el MP3 de YSY
    final: [.75, () => {}]
  };

  // ==========================================
  // RELOJ DEL SINTETIZADOR
  // ==========================================

  function reloj() {
    if (!activo || !ctx || ctx.state !== "running") return;

    while (cuando < ctx.currentTime + .2) {
      const [d, f] = temas[actual];

      f(paso++, cuando);
      cuando += d;
    }
  }

  // ==========================================
  // INICIAR AUDIO
  // ==========================================

  function iniciar() {
    const AC = window.AudioContext || window.webkitAudioContext;

    if (!AC) return false;

    ctx = new AC();
    out = ctx.createGain();
    out.connect(ctx.destination);

    ruidoBuf = ctx.createBuffer(
      1,
      ctx.sampleRate,
      ctx.sampleRate
    );

    const d = ruidoBuf.getChannelData(0);

    for (let i = 0; i < d.length; i++) {
      d[i] = Math.random() * 2 - 1;
    }

    setInterval(reloj, 50);

    return true;
  }

  // ==========================================
  // REPRODUCIR MP3
  // ==========================================

  function reproducirMP3(nombre, seccion) {
    const audio = mp3[nombre];

    if (!audio) return;

    audio.volume = volumenPorTema[seccion];

    // Solo establecer el tiempo inicial si es otra canción
    if (pistaActual !== nombre) {
      audio.currentTime = inicio[nombre];
    }

    pistaActual = nombre;

    if (activo) {
      ctx.suspend();

      audio.play().catch(error => {
        console.warn("Error al reproducir MP3:", error);
      });
    }
  }

  // ==========================================
  // API PÚBLICA
  // ==========================================

  return {

    poner(si) {
      if (!ctx && !iniciar()) return false;

      activo = si;

      const pista = pistaPorTema[actual];

      if (pista) {

        if (si) {
          reproducirMP3(pista, actual);
        } else {
          mp3[pista].pause();
        }

      } else {

        if (si) {
          ctx.resume();
          out.gain.setTargetAtTime(.7, ctx.currentTime, .1);
        } else {
          out.gain.setTargetAtTime(0, ctx.currentTime, .1);
          ctx.suspend();
        }
      }

      cuando = ctx.currentTime + .05;

      return si;
    },

    // ========================================
    // CAMBIAR SECCIÓN
    // ========================================

    tema(n) {
      if (!temas[n] || n === actual) return;

      const anterior = pistaPorTema[actual];
      const siguiente = pistaPorTema[n];

      // Si cambiamos a otra canción MP3
      if (anterior && anterior !== siguiente) {
        mp3[anterior].pause();
        mp3[anterior].currentTime = 0;
      }

      // Si venimos del sintetizador
      if (!anterior && ctx) {
        out.gain.setTargetAtTime(0, ctx.currentTime, .1);
      }

      actual = n;
      paso = 0;

      // Si la sección utiliza un MP3
      if (siguiente) {

        reproducirMP3(siguiente, n);

        return;
      }

      // Si la sección utiliza música sintetizada
      pistaActual = null;

      if (!activo) return;

      ctx.resume();

      out.gain.setValueAtTime(.05, ctx.currentTime);
      out.gain.setTargetAtTime(.7, ctx.currentTime, .5);

      cuando = ctx.currentTime + .1;
    },

    // ========================================
    // ESTADO
    // ========================================

    get activo() {
      return activo;
    },

    // ========================================
    // EFECTOS DE SONIDO ORIGINALES
    // ========================================

    corte() {
      if (activo && !pistaPorTema[actual])
        golpe(ctx.currentTime, .2, 500, .6);
    },

    toque() {
      if (activo && !pistaPorTema[actual])
        tono(81, ctx.currentTime, .15, .1);
    },

    campana() {
      if (activo && !pistaPorTema[actual])
        acorde([72,76,79], ctx.currentTime, 4, .06);
    }

  };

})();

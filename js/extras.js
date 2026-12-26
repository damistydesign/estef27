(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Qué música corresponde a cada parte
  const temaDe = el => el.dataset.musica ||
    ["slipknot","ysy","ntvg","final"].find(c => el.classList.contains(c)) ||
    (el.classList.contains("tema") ? "ysy" : el.classList.contains("tiempo") || el.classList.contains("frase") ? "recuerdo" : "intro");
  const oido = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) Sonido.tema(temaDe(e.target)); }),
    { rootMargin: "-50% 0px -50% 0px" });
  $$("main > section:not(.musica), .artista").forEach(s => oido.observe(s));

  const ver = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("visto"); ver.unobserve(e.target);
    e.target.querySelectorAll("[data-contar]").forEach(n => {
      if (quieto) return;
      const fin = +n.dataset.contar, t0 = performance.now();
      (function subir(t) { const p = Math.min(1, Math.max(0, (t - t0) / 2500));
        n.textContent = Math.round(fin * (1 - (1 - p) ** 3)).toLocaleString("es-AR");
        if (p < 1) requestAnimationFrame(subir); })(t0);
    });
  }), { threshold: .05 });
  $$(".numeros, .firma").forEach(el => ver.observe(el));

  // Modo película: avanza solo y se pausa al tocar
  const boton = $("#pelicula");
  let rodando = false, y = 0, antes = 0;
  function poner(si) {
    rodando = si; y = scrollY; antes = 0;
    boton.textContent = si ? "❚❚ pausa" : "▶ película";
    boton.setAttribute("aria-pressed", si);
    document.body.classList.toggle("cine", si);
    if (si) requestAnimationFrame(cuadro);
  }
  function cuadro(t) {
    if (!rodando) return;
    const dt = antes ? Math.min(.05, (t - antes) / 1000) : 0; antes = t;
    const lento = document.body.classList.contains("intimo");
    y += dt * innerHeight * (lento ? .045 : .15);
    scrollTo({ top: y, behavior: "instant" });
    if (y >= document.documentElement.scrollHeight - innerHeight) return poner(false);
    requestAnimationFrame(cuadro);
  }
  boton.onclick = () => poner(!rodando);
  ["touchstart","wheel","keydown"].forEach(ev => addEventListener(ev, e => {
    if (rodando && e.target !== boton) poner(false);
  }, { passive: true }));
  $("#empezar").addEventListener("click", () => { if (!quieto) setTimeout(() => poner(true), 1400); });
})();

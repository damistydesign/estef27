(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const raiz = document.documentElement;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { artistas, enlaces } = window.CONTENIDO;
  raiz.classList.add("js");

  $("#artistas").innerHTML = artistas.map(a =>
    `<article class="artista escena ${a.clase}">${a.arte}<h3 data-inclina>${a.nombre}</h3><p>${a.nota}</p></article>`).join("");
  $("#enlaces").innerHTML = enlaces.map(([t, u]) =>
    `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join("");

  // Texto partido en letras y palabras
  $$("[data-letras]").forEach(el => {
    el.setAttribute("aria-label", el.textContent);
    el.innerHTML = [...el.textContent].map((c, i) =>
      `<span class="letra" aria-hidden="true" style="--i:${i}">${c === " " ? "&nbsp;" : c}</span>`).join("");
  });
  const partir = el => {
    el.innerHTML = el.textContent.trim().split(" ").map(p => `<span>${p}</span>`).join(" ");
    return [...el.children];
  };
  const frase = partir($("#frase"));
  frase.forEach(s => { if (/random|internet/.test(s.textContent)) s.className = "clave"; });
  const mensaje = $$("#mensaje p").flatMap(partir);

  // Mensaje final: palabra por palabra, con pausas en la puntuación
  let escribiendo = false;
  function escribir(i = 0) {
    if (i >= mensaje.length) return;
    mensaje[i].classList.add("on");
    const t = mensaje[i].textContent;
    setTimeout(() => escribir(i + 1), /\.$/.test(t) ? 1100 : /,$/.test(t) ? 600 : 240);
  }

  const ver = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("visto");
    if (e.target.id === "mensaje" && !escribiendo) { escribiendo = true; escribir(); Sonido.campana(); }
  }), { threshold: .15 });
  [...$$(".escena"), $("#mensaje")].forEach(el => ver.observe(el));

  // Cortes entre capítulos
  let actual;
  const capitulo = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || e.target === actual) return;
    const final = e.target.classList.contains("final");
    if (actual && !final && !quieto) {
      const c = $("#corte"); c.classList.remove("ya"); void c.offsetWidth; c.classList.add("ya");
      Sonido.corte();
    }
    actual = e.target;
    document.body.classList.toggle("intimo", final);
  }), { rootMargin: "-50% 0px -50% 0px" });
  $$("main > section").forEach(s => capitulo.observe(s));

  // Scroll: cada tramo recibe su progreso de 0 a 1
  const tramos = $$(".tramo"), meses = "ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV".split(" ");
  let pendiente = false;
  function pintar() {
    pendiente = false;
    const alto = innerHeight;
    tramos.forEach(t => {
      const r = t.getBoundingClientRect();
      const p = quieto ? 1 : Math.min(1, Math.max(0, -r.top / (r.height - alto || 1)));
      t.style.setProperty("--p", p.toFixed(3));
      if (t.classList.contains("tiempo")) {
        $("#mes").textContent = meses[Math.min(10, Math.floor(p * 17))];
      }
      if (t.classList.contains("frase")) {
        frase.forEach((s, i) => s.style.setProperty("--v",
          Math.min(1, Math.max(0, p * 1.35 * frase.length - i)).toFixed(2)));
        t.classList.toggle("completa", p > .8);
      }
    });
    const total = raiz.scrollHeight - alto;
    $("#avance").style.transform = `scaleX(${total ? scrollY / total : 0})`;
  }
  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };
  addEventListener("scroll", pedir, { passive: true });
  addEventListener("resize", pedir);
  pintar();

  // Puntero y dedo
  addEventListener("pointermove", e => {
    if (quieto) return;
    raiz.style.setProperty("--mx", (e.clientX / innerWidth - .5).toFixed(3));
    raiz.style.setProperty("--my", (e.clientY / innerHeight - .5).toFixed(3));
  }, { passive: true });

  // Sonido

  // Sonido
  const boton = $("#sonido");

  const sonar = si => {
    const on = Sonido.poner(si);

    boton.textContent = `sonido: ${on ? "sí" : "no"}`;
    boton.setAttribute("aria-pressed", on);

    return on;
  };

  // Estado visual inicial
  boton.textContent = "sonido: sí";
  boton.setAttribute("aria-pressed", "true");

  // Activar o desactivar manualmente
  boton.onclick = () => sonar(!Sonido.activo);

  // Activar música al comenzar la experiencia
  $("#empezar").onclick = () => {
    sonar(true);
    Sonido.corte();
    $("#protagonista").scrollIntoView();
  };

  // Efectos de interacción
  $$("[data-inclina], #enlaces a").forEach(el =>
    el.addEventListener("pointerdown", () => Sonido.toque())
  );


  // Polvo en profundidad
  const lienzo = $("#polvo"), c = lienzo.getContext("2d");
  if (quieto || !c) return;
  const puntos = Array.from({ length: innerWidth < 700 ? 60 : 130 }, () =>
    ({ x: Math.random(), y: Math.random(), z: Math.random() * .9 + .1 }));
  const medir = () => { lienzo.width = innerWidth; lienzo.height = innerHeight; };
  addEventListener("resize", medir); medir();
  (function dibujar(t) {
    c.clearRect(0, 0, lienzo.width, lienzo.height);
    c.fillStyle = "#eaeaea";
    puntos.forEach(p => {
      const y = ((p.y - (scrollY * p.z * .0004) - (t || 0) * p.z * .000012) % 1 + 1) % 1;
      c.globalAlpha = p.z * .5;
      c.fillRect(p.x * lienzo.width, y * lienzo.height, p.z * 2.5, p.z * 2.5);
    });
    requestAnimationFrame(dibujar);
  })();
})();

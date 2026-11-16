const el = document.querySelector("#vanta");

function loadScript(src) {
  if (document.querySelector(`script[data-src="${src}"]`)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.dataset.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(src));
    document.head.appendChild(script);
  });
}

function globeSize() {
  const width = window.innerWidth;
  if (width > 1200) return 1;
  if (width <= 720) return 0.55;
  return 0.68;
}

function mountGlobe() {
  if (!el || !window.VANTA?.GLOBE) return;

  const size = globeSize();
  window.__globeSize = size;

  if (window.__portfolioGlobe?.destroy) {
    window.__portfolioGlobe.destroy();
  }
  window.__portfolioGlobe = null;
  el.querySelectorAll("canvas").forEach((canvas) => canvas.remove());

  window.__portfolioGlobe = window.VANTA.GLOBE({
    el,
    mouseControls: true,
    touchControls: true,
    gyroControls: false,
    minHeight: 200,
    minWidth: 200,
    scale: 1,
    scaleMobile: 1,
    color: 0xffff00,
    color2: 0xffffff,
    size,
    backgroundColor: 0x2d0097,
    backgroundAlpha: 0,
  });
}

async function start() {
  if (!el || el.dataset.bound === "true") return;
  el.dataset.bound = "true";
  await loadScript("/vendor/three.r134.min.js");
  await loadScript("/vendor/vanta.globe.min.js");
  mountGlobe();

  window.addEventListener("resize", () => {
    if (globeSize() === window.__globeSize) return;
    mountGlobe();
  });
}

start();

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

function revealNav() {
  document.querySelector(".paths")?.classList.add("is-ready");
}

function revealBrand() {
  document.querySelector(".banner-brand")?.classList.add("is-ready");
  window.setTimeout(revealNav, 900);
}

function waitForGlobeFrame() {
  return new Promise((resolve) => {
    const started = performance.now();
    const tick = () => {
      const canvas = el.querySelector("canvas");
      const drawn = canvas && canvas.width > 0 && canvas.height > 0;
      if (drawn) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setTimeout(resolve, 180));
        });
        return;
      }
      if (performance.now() - started > 3500) {
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

async function start() {
  if (!el) {
    revealNav();
    return;
  }
  if (el.dataset.bound === "true") {
    revealBrand();
    return;
  }
  el.dataset.bound = "true";
  try {
    await loadScript("/vendor/three.r134.min.js");
    await loadScript("/vendor/vanta.globe.min.js");
    mountGlobe();
    await waitForGlobeFrame();
  } catch {
    // The name still needs to appear if the globe cannot start.
  }
  revealBrand();

  window.addEventListener("resize", () => {
    if (globeSize() === window.__globeSize) return;
    mountGlobe();
  });
}

start();

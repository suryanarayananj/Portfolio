const ids = ["home", "about", "projects", "contact"];

function links() {
  return [...document.querySelectorAll(".paths a[data-section]")];
}

function setActive(id) {
  for (const link of links()) {
    if (link.dataset.section === id) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

function syncHomeName() {
  const name = document.querySelector(".home-name");
  const brand = document.querySelector(".brand-name");
  if (!name) return;
  if (!brand) {
    name.hidden = nearestSection() === "home";
    return;
  }
  const bar = document.querySelector(".bar");
  const threshold = bar ? bar.getBoundingClientRect().top + 4 : 20;
  const pinned = brand.getBoundingClientRect().top <= threshold;
  name.hidden = !pinned;
  brand.classList.toggle("is-pinned", pinned);
}

function sectionFromHash() {
  const id = location.hash.replace("#", "");
  return ids.includes(id) ? id : "home";
}

function isMobileLayout() {
  return window.innerWidth <= 1200;
}

function nearestSection() {
  if (isMobileLayout() && mobileLock) return mobileLock;
  if (isMobileLayout()) {
    const contact = document.getElementById("contact");
    if (contact) {
      const top = contact.getBoundingClientRect().top;
      const remaining = maxScrollTop() - window.scrollY;
      if (remaining <= 180 || top <= window.innerHeight * 0.55) return "contact";
    }
  }

  const marker = window.innerHeight * 0.28;
  let current = "home";
  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el) continue;
    if (el.getBoundingClientRect().top <= marker) current = id;
  }
  return current;
}

function syncActive() {
  setActive(nearestSection());
  syncHomeName();
}

function sectionTop(id) {
  const el = document.getElementById(id);
  if (!el) return 0;
  const margin = Number.parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return el.getBoundingClientRect().top + window.scrollY - margin;
}

function maxScrollTop() {
  return Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
}

function scrollToSection(id, smooth = true) {
  if (!document.getElementById(id)) return;
  const nudge = {
    about: 3.2 * 16,
    projects: 2.6 * 16,
  };
  const top =
    id === "contact"
      ? maxScrollTop()
      : Math.max(sectionTop(id) + (nudge[id] || 0), 0);
  window.scrollTo({
    top,
    behavior: smooth ? "smooth" : "auto",
  });
}

let mobileLock = null;
let mobileLockTimer = 0;

function onNavClick(event) {
  const link = event.target.closest("a[data-section]");
  if (!link) return;
  const id = link.dataset.section;
  if (!ids.includes(id) || !document.getElementById(id)) return;
  event.preventDefault();
  history.pushState(null, "", `/#${id}`);
  if (isMobileLayout()) {
    mobileLock = id;
    setActive(id);
    window.clearTimeout(mobileLockTimer);
    mobileLockTimer = window.setTimeout(() => {
      mobileLock = null;
      syncActive();
    }, 800);
  }
  scrollToSection(id, true);
}

function boot() {
  if (document.documentElement.dataset.sectionsBound === "true") {
    syncActive();
    return;
  }
  document.documentElement.dataset.sectionsBound = "true";

  document.addEventListener("click", onNavClick);
  document.addEventListener("scroll", syncActive, { passive: true });
  window.addEventListener("resize", syncActive);
  window.addEventListener("hashchange", () => {
    const id = sectionFromHash();
    scrollToSection(id, true);
  });
  document.addEventListener("astro:page-load", () => {
    const id = sectionFromHash();
    if (id !== "home") scrollToSection(id, false);
    syncActive();
  });

  const id = sectionFromHash();
  if (id !== "home") scrollToSection(id, false);
  syncActive();
}

boot();

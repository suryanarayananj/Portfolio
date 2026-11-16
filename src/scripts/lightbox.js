function lightboxEl() {
  return document.getElementById("lightbox");
}

function lightboxImage() {
  return document.querySelector(".lightbox-image");
}

function openLightbox(src) {
  const box = lightboxEl();
  const image = lightboxImage();
  if (!box || !image || !src) return;
  image.src = src;
  box.hidden = false;
  document.body.classList.add("lightbox-open");
  box.querySelector(".lightbox-close")?.focus();
}

function closeLightbox() {
  const box = lightboxEl();
  const image = lightboxImage();
  if (!box) return;
  box.hidden = true;
  if (image) image.removeAttribute("src");
  document.body.classList.remove("lightbox-open");
}

function onClick(event) {
  const trigger = event.target.closest("[data-lightbox-src]");
  if (trigger) {
    event.preventDefault();
    openLightbox(trigger.dataset.lightboxSrc);
    return;
  }

  const box = lightboxEl();
  if (!box || box.hidden) return;
  if (event.target.closest(".lightbox-close") || event.target === box) {
    closeLightbox();
  }
}

function onKeydown(event) {
  if (event.key !== "Escape") return;
  const box = lightboxEl();
  if (!box || box.hidden) return;
  closeLightbox();
}

function boot() {
  if (document.documentElement.dataset.lightboxBound === "true") return;
  document.documentElement.dataset.lightboxBound = "true";
  document.addEventListener("click", onClick);
  document.addEventListener("keydown", onKeydown);
  document.addEventListener("astro:page-load", closeLightbox);
}

boot();

function remPx() {
  return Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
}

function progressToItem(timeline, item) {
  const rem = remPx();
  const railTop = 1.15 * rem;
  const railSpan = Math.max(timeline.offsetHeight - 2.3 * rem, 1);
  const dotY = item.offsetTop + 1.35 * rem;
  return Math.min(1, Math.max(0, (dotY - railTop) / railSpan));
}

function updateTimeline(timeline, items) {
  const marker = window.innerHeight * 0.62;
  let active = null;
  let activeIndex = -1;
  let best = Infinity;

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const top = item.getBoundingClientRect().top;
    const distance = Math.abs(top - marker * 0.55);
    if (top < window.innerHeight * 0.85 && distance < best) {
      best = distance;
      active = item;
      activeIndex = index;
    }
  }

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    item.classList.toggle("is-active", item === active);
    item.classList.toggle("is-past", activeIndex >= 0 && index < activeIndex);
  }

  const progress = active ? progressToItem(timeline, active) : 0;
  timeline.style.setProperty("--timeline-progress", progress.toFixed(3));
}

function bootTimeline() {
  const timeline = document.querySelector(".timeline");
  if (!timeline) return;

  const items = [...timeline.querySelectorAll(":scope > li")];

  if (timeline.dataset.bound !== "true") {
    timeline.dataset.bound = "true";

    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.classList.add("is-in");
        }
      },
      { threshold: 0.22, rootMargin: "0px 0px -6% 0px" },
    );

    for (const item of items) reveal.observe(item);

    const onScroll = () => updateTimeline(timeline, items);
    document.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("astro:page-load", onScroll);
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (const item of items) {
      item.classList.add("is-in");
      item.classList.remove("is-active", "is-past");
    }
    if (items[0]) items[0].classList.add("is-active");
    timeline.style.setProperty("--timeline-progress", "1");
    return;
  }

  updateTimeline(timeline, items);
}

bootTimeline();
document.addEventListener("astro:page-load", bootTimeline);

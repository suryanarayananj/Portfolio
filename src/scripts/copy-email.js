function copyWithField(value) {
  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.left = "0";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.focus();
  field.select();
  field.setSelectionRange(0, value.length);
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  field.remove();
  return copied;
}

async function copyText(value) {
  if (copyWithField(value)) return;
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(value);
    return;
  }
  throw new Error("copy failed");
}

const resetTimers = new WeakMap();

function boot() {
  if (document.documentElement.dataset.copyEmailBound === "true") return;
  document.documentElement.dataset.copyEmailBound = "true";

  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-copy-email]");
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    const email = button.getAttribute("data-copy-email");
    if (!email) return;

    try {
      await copyText(email);
      button.classList.add("is-copied");
      button.setAttribute("aria-label", "Email address copied");
      window.clearTimeout(resetTimers.get(button));
      resetTimers.set(
        button,
        window.setTimeout(() => {
          button.classList.remove("is-copied");
          button.setAttribute("aria-label", "Copy email address");
        }, 1600),
      );
    } catch {
      button.setAttribute("aria-label", "Could not copy email address");
    }
  });
}

boot();

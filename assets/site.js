// Muted loops play only while visible, and never when the visitor prefers reduced motion.
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const io = new IntersectionObserver(es => es.forEach(e => {
  const v = e.target;
  if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
}), { rootMargin: "120px" });
if (!still) document.querySelectorAll("video[data-src]").forEach(v => io.observe(v));

const dlg = document.querySelector("dialog");
if (dlg) {
  const v = dlg.querySelector("video"), note = dlg.querySelector("p");
  document.querySelectorAll("[data-film]").forEach(b => b.addEventListener("click", () => {
    v.poster = b.dataset.poster || ""; v.src = b.dataset.film; note.textContent = b.dataset.note;
    dlg.setAttribute("aria-label", b.dataset.title); dlg.showModal(); v.play().catch(() => {});
  }));
  dlg.addEventListener("close", () => { v.pause(); v.removeAttribute("src"); v.load(); });
  dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
}

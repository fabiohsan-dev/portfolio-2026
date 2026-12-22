import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
gsap.registerPlugin(ScrollTrigger, SplitText);
gsap.config({ nullTargetWarn: false });

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Muted loops play only while visible, and never when the visitor prefers reduced motion. */
const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
  if (isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
}), { rootMargin: "120px" });
if (!still) $$("video[data-src]").forEach(v => io.observe(v));

/* Films with sound */
const dlg = $("dialog"), film = $("video", dlg), note = $("p", dlg);
$$("[data-film]").forEach(b => b.addEventListener("click", () => {
  film.poster = b.dataset.poster; film.src = b.dataset.film; note.textContent = b.dataset.note;
  dlg.setAttribute("aria-label", b.dataset.title); dlg.showModal(); film.play().catch(() => {});
}));
dlg.addEventListener("close", () => { film.pause(); film.removeAttribute("src"); film.load(); });
dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });

/* 3D can: loaded on its own so the text never waits for it */
const cans = $$("canvas[data-label]");
const loadCan = async c => {
  try {
    const { mountCan } = await import("./can.js?v=3"), scrub = c.dataset.mode === "scrub";
    const can = await mountCan(c, { scrub, still });
    c.closest(".stage").classList.add("on");
    const flip = $("[data-unroll]", c.closest(".show") || document.createElement("i"));
    if (flip) {
      flip.hidden = !still; // shown once the can has closed
      flip.addEventListener("click", () => {
        const flat = flip.getAttribute("aria-pressed") !== "true";
        flip.setAttribute("aria-pressed", flat); flip.textContent = flat ? "Roll it back" : "See the full label";
        can.face(); gsap.to(can, { progress: flat ? 0 : 1, duration: still ? 0 : 1.9, ease: "power2.inOut", overwrite: true, onUpdate: still ? can.draw : null });
      });
    }
    if (still) return;
    if (scrub) {
      ScrollTrigger.create({ trigger: c.closest(".turn"), start: "top top", end: "bottom bottom", scrub: .6,
        animation: gsap.timeline().to(can, { progress: 1, duration: 1, ease: "none" }).to(can, { spin: Math.PI * 2, duration: 1, ease: "none" }) });
    } else {
      gsap.to(can, { progress: 1, duration: 2.6, delay: 1.3, ease: "power2.inOut", onComplete() { if (flip) flip.hidden = false; } });
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: s => can.push(gsap.utils.clamp(-.5, .5, s.getVelocity() / 9000)) });
    }
  } catch { c.closest(".stage").classList.add("flat"); }
};
if (cans.length) { const w = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { w.unobserve(e.target); loadCan(e.target); } }), { rootMargin: "600px" }); cans.forEach(c => w.observe(c)); }

if (!still) document.fonts.ready.then(() => {
  const rise = { yPercent: 105, duration: 1.05, ease: "power4.out", stagger: .09 };
  const split = (el, vars) => { const s = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "ln" }); return gsap.from(s.lines, { ...rise, ...vars, onComplete: () => s.revert() }); };
  $$("h1").forEach(h => split(h, { delay: .1 }));
  gsap.from(".hero .in", { opacity: 0, y: 18, duration: .9, delay: .45, ease: "power3.out" });
  $$(".whole").forEach(f => gsap.from(f, { clipPath: "inset(0 50% 0 50% round 12px)", duration: 1.6, ease: "power3.inOut", clearProps: "clipPath", scrollTrigger: { trigger: f, start: "top 78%" } }));
  $$("main h2").forEach(h => split(h, { scrollTrigger: { trigger: h, start: "top 88%" } }));

  // The film opens from an inset frame to the full width of the window
  $$(".film").forEach(f => gsap.fromTo(f, { "--inset": 1 }, { "--inset": 0, ease: "none", scrollTrigger: { trigger: f, start: "top 85%", end: "top 12%", scrub: true } }));

  const mm = gsap.matchMedia();
  mm.add("(min-width: 861px) and (min-height: 620px)", () => {
    // Project panels stack; the one behind steps back
    const panels = $$(".panel");
    panels.forEach((p, i) => { if (panels[i + 1]) gsap.fromTo(p, { scale: 1, filter: "brightness(1)" }, { scale: .93, filter: "brightness(.45)", ease: "none", scrollTrigger: { trigger: panels[i + 1], start: "top bottom", end: "top 90px", scrub: true } }); });
    // Columns of the motion wall drift at different speeds
    $$(".col").forEach((c, i) => gsap.fromTo(c, { y: [40, 150, 0][i] }, { y: [-40, -90, 0][i], ease: "none", scrollTrigger: { trigger: ".wall", start: "top bottom", end: "bottom top", scrub: .5 } }));
    if ($(".strip")) gsap.fromTo(".strip", { x: () => innerWidth * .06 }, { x: () => -(($(".strip")?.scrollWidth || 0) - innerWidth) - 40, ease: "none", scrollTrigger: { trigger: ".strip", start: "top bottom", end: "bottom top", scrub: .5, invalidateOnRefresh: true } });
  });
  // Statement lights up word by word
  $$(".say").forEach(p => { SplitText.create(p, { type: "words", ignore: ".chip", wordsClass: "wd" }); gsap.fromTo($$(".wd,.chip", p), { opacity: .16 }, { opacity: 1, stagger: .1, ease: "none", scrollTrigger: { trigger: p, start: "top 78%", end: "bottom 52%", scrub: .4 } }); });
  $$(".pics").forEach(g => gsap.from(g.children, { clipPath: "inset(100% 0 0 0 round 12px)", duration: 1.1, ease: "power4.out", stagger: .09, clearProps: "clipPath", scrollTrigger: { trigger: g, start: "top 82%" } }));
  if ($(".jobs")) gsap.from(".jobs li", { opacity: 0, y: 26, duration: .8, stagger: .08, ease: "power3.out", scrollTrigger: { trigger: ".jobs", start: "top 84%" } });
  ScrollTrigger.refresh();
});

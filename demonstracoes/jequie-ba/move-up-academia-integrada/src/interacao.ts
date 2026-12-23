import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
const menu = document.querySelector<HTMLDetailsElement>(".compact")!;
document.addEventListener("click", (event) => {
  if (!(event.target as Element).closest(".compact summary")) menu.open = false;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary")!.focus();
  }
});
menu.addEventListener("focusout", (event) => {
  if (!menu.contains(event.relatedTarget as Node)) menu.open = false;
});
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const one = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const all = <T extends HTMLElement = HTMLElement>(selector: string) =>
  Array.from(document.querySelectorAll<T>(selector));

const weekday = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Bahia",
  weekday: "short",
});
function today() {
  const day = weekday.format(new Date());
  all(".day small").forEach(
    (tag, i) =>
      (tag.hidden = i !== (day === "Sun" ? 2 : day === "Sat" ? 1 : 0)),
  );
}
today();
setInterval(today, 60000);

const subject = one<HTMLSelectElement>("#subject");
const send = one<HTMLAnchorElement>("#send");
function update() {
  send.href = subject.value;
  one("#preview").textContent = new URL(send.href).searchParams.get("text");
}
all<HTMLAnchorElement>("[data-topic]").forEach((link) => {
  const topic = link.dataset.topic!;
  let option = Array.from(subject.options).find((item) => item.text === topic);
  if (!option) {
    option = new Option(topic, link.href);
    subject.add(option);
  }
  const choice = option;
  link.href = "#subject";
  link.addEventListener("click", () => {
    subject.value = choice.value;
    update();
    subject.focus({ preventScroll: true });
  });
});
subject.addEventListener("change", update);
one("#compose").hidden = false;
update();

const copy = one<HTMLButtonElement>("#copy");
copy.hidden = !navigator.clipboard;
let reset: number;
copy.addEventListener("click", async () => {
  const label = one("#copy span");
  try {
    await navigator.clipboard.writeText(
      one("address").innerText.replace(/\n/g, ", "),
    );
    label.textContent = "Endereço copiado";
  } catch {
    const selection = window.getSelection();
    selection?.selectAllChildren(one("address"));
    label.textContent = "Selecione e copie o endereço";
  }
  clearTimeout(reset);
  reset = window.setTimeout(
    () => (label.textContent = "Copiar endereço"),
    3000,
  );
});

const panels = all(".scene");
const choices = all<HTMLButtonElement>(".thumbs button");
const stage = one(".stage");
let active = 0;
let change: gsap.core.Timeline | undefined;
function choose(n: number, initial = false) {
  const next = (n + panels.length) % panels.length;
  if (!initial && next === active) return;
  change?.progress(1);
  active = next;
  panels.forEach((panel, i) => {
    panel.inert = i !== active;
    panel.classList.toggle("current", i === active);
    choices[i].setAttribute("aria-pressed", String(i === active));
  });
  if (initial) return;
  const current = panels[next];
  one("#announcement").textContent =
    next +
    1 +
    " de " +
    panels.length +
    " — " +
    current.querySelector("h3")!.textContent;
  if (!reduce.matches) {
    change = gsap
      .timeline({
        defaults: { ease: "power2.out", clearProps: "transform,opacity" },
      })
      .from(current.querySelector("img"), {
        opacity: 0.42,
        scale: 1.045,
        duration: 0.48,
      })
      .from(
        current.querySelector(".copy"),
        { opacity: 0.35, y: 10, duration: 0.32 },
        0,
      );
  }
}
choose(0, true);
stage.classList.add("ready");
one(".controls").hidden = false;
choices.forEach((button, i) =>
  button.addEventListener("click", () => choose(i)),
);
all(".arrows button").forEach((button, i) =>
  button.addEventListener("click", () => choose(active + (i ? 1 : -1))),
);
one(".controls").addEventListener("keydown", (event) => {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  choose(
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? panels.length - 1
        : active + (event.key === "ArrowLeft" ? -1 : 1),
  );
  choices[active].focus({ preventScroll: true });
});
let origin: Touch | undefined;
stage.addEventListener(
  "touchstart",
  (event) => {
    origin = event.touches.length === 1 ? event.touches[0] : undefined;
  },
  { passive: true },
);
stage.addEventListener("touchcancel", () => (origin = undefined));
stage.addEventListener(
  "touchend",
  (event) => {
    if (!origin) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - origin.clientX;
    const dy = end.clientY - origin.clientY;
    origin = undefined;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5))
      choose(active - Math.sign(dx));
  },
  { passive: true },
);
reduce.addEventListener("change", () => change?.progress(1));
gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
  gsap.from(".hero .eyebrow, h1, .hero p, .actions", {
    y: 14,
    opacity: 0.4,
    duration: 0.5,
    stagger: 0.065,
    ease: "power2.out",
    clearProps: "transform,opacity",
  });
  all(".reveal").forEach((el) =>
    gsap.from(el, {
      scrollTrigger: { trigger: el, start: "clamp(top 95%)", once: true },
      y: 24,
      opacity: 0.55,
      duration: 0.55,
      clearProps: "transform,opacity",
    }),
  );
  gsap.from(".range i", {
    scaleX: 0,
    transformOrigin: "left",
    duration: 0.65,
    stagger: 0.08,
    scrollTrigger: { trigger: "#horarios", once: true },
  });
  gsap.fromTo(
    ".start img",
    { scale: 1.1, yPercent: -4 },
    {
      scale: 1.1,
      yPercent: 4,
      ease: "none",
      scrollTrigger: {
        trigger: ".start",
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    },
  );
  gsap.fromTo(
    ".routine img",
    { scale: 1.09, yPercent: -3 },
    {
      scale: 1.09,
      yPercent: 3,
      ease: "none",
      scrollTrigger: {
        trigger: ".routine",
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    },
  );
  const refresh = () => ScrollTrigger.refresh();
  const details = all("#duvidas details");
  details.forEach((el) => el.addEventListener("toggle", refresh));
  return () =>
    details.forEach((el) => el.removeEventListener("toggle", refresh));
});

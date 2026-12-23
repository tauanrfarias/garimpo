import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
const el = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const all = (s: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(s));
const menu = el("#menu");
const close = () => menu.setAttribute("aria-expanded", "false");
menu.onclick = () =>
  menu.setAttribute(
    "aria-expanded",
    String(menu.getAttribute("aria-expanded") !== "true"),
  );
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target as Node)) close();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    close();
    menu.focus();
  }
});
el("header").addEventListener("focusout", (e) => {
  if (!el("header").contains(e.relatedTarget as Node)) close();
});
const links = all("nav a");
function update() {
  el("header").classList.toggle("scrolled", scrollY > 35);
  let current = links
    .filter(
      (a) => el(a.getAttribute("href")!).getBoundingClientRect().top <= 130,
    )
    .pop();
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2)
    current = links.at(-1);
  links.forEach((a) =>
    a === current
      ? a.setAttribute("aria-current", "location")
      : a.removeAttribute("aria-current"),
  );
}
update();
addEventListener("scroll", update, { passive: true });
const cards = all("article"),
  gallery = el(".gallery");
let index = 0,
  x = 0,
  y = 0;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
function show(n: number) {
  index = (n + cards.length) % cards.length;
  cards.forEach((card, i) => (card.hidden = index !== i));
  if (!reduce.matches)
    gsap.fromTo(
      cards[index],
      { opacity: 0.35, x: 8 },
      {
        opacity: 1,
        x: 0,
        duration: 0.5,
        overwrite: true,
        clearProps: "transform,opacity",
      },
    );
}
gallery.classList.add("ready");
gallery.setAttribute("aria-live", "polite");
show(
  Math.max(
    0,
    cards.findIndex((c) => "#" + c.id === location.hash),
  ),
);
all(".rail a").forEach(
  (a, i) =>
    (a.onclick = () => {
      show(i);
    }),
);
addEventListener("hashchange", () => {
  const i = cards.findIndex((c) => "#" + c.id === location.hash);
  if (i >= 0) {
    show(i);
    cards[i].scrollIntoView();
  }
});
all(".controls button").forEach(
  (b, i) => (b.onclick = () => show(index + (i ? 1 : -1))),
);
gallery.onkeydown = (e) => {
  if (["ArrowRight", "ArrowLeft"].includes(e.key))
    show(index + (e.key === "ArrowRight" ? 1 : -1));
};
gallery.ontouchstart = (e) => {
  x = e.touches[0].clientX;
  y = e.touches[0].clientY;
};
gallery.ontouchend = (e) => {
  const d = x - e.changedTouches[0].clientX;
  if (Math.abs(d) > Math.max(45, Math.abs(y - e.changedTouches[0].clientY)))
    show(index + Math.sign(d));
};
el("#relato").onchange = () => {
  const link = el<HTMLAnchorElement>("#relato a");
  const url = new URL(link.href);
  url.searchParams.set(
    "text",
    "Olá, NIP! Gostaria de uma avaliação. " +
      Array.from(
        document.querySelectorAll<HTMLInputElement>("input:checked"),
        (i) => i.value,
      ).join(" • "),
  );
  link.href = url.href;
};
document.documentElement.classList.add("js");
gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
  gsap
    .timeline({ defaults: { ease: "power2.out", duration: 0.6 } })
    .from(".hero .kicker", { x: -12, opacity: 0.4 })
    .from(".hero h1", { y: 14 }, 0.08);
  all(".blocky h2").forEach((h) =>
    gsap.from(h, {
      y: 20,
      opacity: 0.85,
      duration: 0.7,
      scrollTrigger: { trigger: h, start: "top 94%", once: true },
    }),
  );
});

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
const header = document.querySelector("header")!;
const menu = document.querySelector<HTMLDetailsElement>(".menu")!;
const scroll = () => header.classList.toggle("scrolled", scrollY > 35);
scroll();
addEventListener("scroll", scroll, { passive: true });
document.addEventListener("click", (e) => {
  if (!(e.target as Element).closest(".menu summary")) menu.open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary")!.focus();
  }
});
const link = document.querySelector<HTMLAnchorElement>("#mensagem")!;
const fields = document.querySelector<HTMLElement>(".fields")!;
function update() {
  const [model, year, km, subject] = Array.from(
    fields.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      "input,select",
    ),
    (e) => e.value.trim(),
  );
  const dest = new URL(link.href);
  dest.searchParams.set(
    "text",
    [
      "Olá, F&R! Gostaria de consultar a oficina.",
      subject,
      "Mitsubishi " + model,
      year && "Ano " + year,
      km && km + " km",
    ]
      .filter(Boolean)
      .join("\n"),
  );
  link.href = dest.href;
}
fields.addEventListener("input", update);
update();
const copy = document.querySelector("button")!;
copy.hidden = false;
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(
      document.querySelector<HTMLElement>("#endereco")!.innerText,
    );
    copy.textContent = "Copiado!";
  } catch {
    copy.textContent = "Selecione o endereço para copiar";
  }
};
gsap.matchMedia().add("(prefers-reduced-motion:no-preference)", () => {
  gsap.from(".intro>*", {
    y: 15,
    opacity: 0,
    duration: 0.55,
    stagger: 0.07,
    clearProps: "all",
  });
  gsap.utils
    .toArray<HTMLElement>(".split h2")
    .forEach((el) =>
      gsap.from(el, {
        scrollTrigger: { trigger: el, start: "top 94%", once: true },
        y: 22,
        duration: 0.62,
        ease: "power3.out",
      }),
    );
  const animate = () => {
    if (menu.open)
      gsap.from(".menu a", {
        opacity: 0,
        y: -8,
        stagger: 0.05,
        duration: 0.28,
        overwrite: true,
        clearProps: "all",
      });
  };
  menu.addEventListener("toggle", animate);
  return () => menu.removeEventListener("toggle", animate);
});

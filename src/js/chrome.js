/* ==========================================================================
   紙面まわりの動き — 面ナビの追従と読了バー
   ========================================================================== */

export function initSpy() {
  const chips = new Map(
    [...document.querySelectorAll(".chip")].map((c) => [c.getAttribute("href").slice(1), c]));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      chips.forEach((c) => c.classList.remove("is-active"));
      const chip = chips.get(e.target.id);
      if (chip) {
        chip.classList.add("is-active");
        chip.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    }
  }, { rootMargin: "-35% 0px -60% 0px" });
  document.querySelectorAll("main section[id]").forEach((s) => io.observe(s));
}

export function initProgress() {
  const bar = document.getElementById("progress-bar");
  let ticking = false;
  const paint = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(paint); }
  }, { passive: true });
}

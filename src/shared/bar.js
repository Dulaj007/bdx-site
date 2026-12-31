// The bar at the top is light on light and dark on dark: it takes the ground of the part of the page that is under it.
export function watchBar(also = () => false) {
  const bar = document.querySelector(".bar");
  const parts = [...document.querySelectorAll("[data-ground]")];
  const line = bar.offsetHeight / 2;
  let was = null;
  const look = () => {
    const under = parts.some((part) => { const { top, bottom } = part.getBoundingClientRect(); return top <= line && bottom > line; });
    const dark = under || also();
    if (dark !== was) bar.classList.toggle("night", dark);
    was = dark;
  };
  addEventListener("scroll", look, { passive: true });
  look();
  return look;
}

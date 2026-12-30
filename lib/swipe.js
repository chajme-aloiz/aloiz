// Přejetí prstem doleva/doprava (měsíc v Kalendáři, Kronice i ve výběru dne, den a týden v Rozvrhu)
/**
 * @param {HTMLElement} box
 * @param {(n: 1 | -1) => void} move 1 = další, -1 = předchozí (v arabštině zrcadlově)
 */
export function onSwipe(box, move){
  let sx = 0, sy = 0, swiped = false, own = false; // own = řádek uvnitř si tah nechá (mazání potažením)
  box.addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; swiped = false; own = !!e.target.closest?.(".swipedelete"); });
  box.addEventListener("pointerup", e => { if (own) return; const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5){ swiped = true; move((dx < 0) !== (document.documentElement.dir === "rtl") ? 1 : -1); } });
  // Přejetí nesmí zároveň vybrat den; klik z klávesnice (detail 0) projde vždy
  box.addEventListener("click", e => { if (swiped && e.detail){ e.stopPropagation(); e.preventDefault(); } swiped = false; }, true);
}

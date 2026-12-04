import { useRef, type PointerEvent } from "react";
import { cardImage, type TarotCard } from "@/data/tarot";
import back from "@/assets/hero/hero-front-back.svg.asset.json";
import ornaments from "@/assets/hero/hero-ornaments.svg.asset.json";
import rear from "@/assets/hero/hero-rear-card.svg.asset.json";

export function HeroDeck({ card, open, onToggle }: { card: TarotCard | null; open: boolean; onToggle: () => void }) {
  const tilt = useRef<HTMLSpanElement>(null);
  const resetTilt = () => {
    tilt.current?.style.removeProperty("--tilt-x");
    tilt.current?.style.removeProperty("--tilt-y");
  };
  const move = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
    const y = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
    tilt.current?.style.setProperty("--tilt-x", `${4 - y * 8}deg`);
    tilt.current?.style.setProperty("--tilt-y", `${x * 8 - 4}deg`);
  };
  return (
    <div className="hero-art hero-deck">
      <div className="hero-deck-stage">
        <img className="hero-deck-ornaments" src={ornaments.url} alt="" aria-hidden="true" />
        <img className="hero-deck-rear" src={rear.url} alt="" aria-hidden="true" />
        <button type="button" className="hero-deck-card" disabled={!card} data-face={open ? "front" : "back"}
          aria-label={open && card ? `${card.name} — обърни обратно` : "Обърни картата в алманаха"}
          aria-pressed={open} aria-describedby="hero-deck-caption" onClick={onToggle}
          onPointerMove={move} onPointerLeave={resetTilt} onPointerCancel={resetTilt} onBlur={resetTilt}>
          <span className="hero-deck-tilt" ref={tilt}>
            <span className="hero-deck-flip">
              <span className="hero-deck-face hero-deck-back" aria-hidden={open}>
                <img src={back.url} alt="" draggable={false} />
              </span>
              <span className="hero-deck-face hero-deck-front" aria-hidden={!open}>
                {card && <img src={cardImage(card, 500)} alt={`${card.name} — Райдър–Уейт–Смит`} loading="eager" draggable={false} />}
              </span>
            </span>
          </span>
        </button>
        <p id="hero-deck-caption" className="hero-deck-caption" aria-live="polite">{open && card ? card.name : "Обърни картата"}</p>
      </div>
    </div>
  );
}
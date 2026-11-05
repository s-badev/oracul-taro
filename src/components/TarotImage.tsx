import { useState } from "react";
import { cardImage, type TarotCard } from "@/data/tarot";
import { Fleuron } from "./ornaments";

export function TarotImage({ card, reversed = false, width = 500, className = "" }: { card: TarotCard; reversed?: boolean | undefined; width?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`relative aspect-[7/12] w-full overflow-hidden border border-border bg-page ${className}`}>
      {failed ? (
        <div className="frame flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
          <span className="font-display text-4xl text-primary">{card.roman}</span>
          <Fleuron className="h-5 w-5 text-gold-soft" />
          <span className="font-display text-xl text-foreground">{card.name}</span>
        </div>
      ) : (
        <img
          src={cardImage(card, width)}
          alt={`${card.roman} ${card.name} — Райдър–Уейт–Смит`}
          loading="lazy"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${reversed ? "rotate-180" : ""}`}
        />
      )}
    </div>
  );
}

export function CardBack({ className = "" }: { className?: string }) {
  return (
    <div className={`card-back flex aspect-[7/12] w-full items-center justify-center ${className}`}>
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-gold-soft bg-primary">
        <Fleuron className="h-7 w-7 text-gold-soft" />
      </div>
    </div>
  );
}

export function FlipCard({ card, flipped, reversed, onFlip, label }: { card: TarotCard; flipped: boolean; reversed?: boolean | undefined; onFlip?: (() => void) | undefined; label?: string }) {
  return (
    <button
      type="button"
      onClick={onFlip}
      disabled={flipped || !onFlip}
      aria-label={flipped ? `${card.name}${reversed ? " (обърната)" : ""}` : label ?? "Обърни картата"}
      className="perspective block w-full cursor-pointer disabled:cursor-default"
    >
      <div className={`preserve-3d relative ${flipped ? "rotate-y-180" : ""}`}>
        <div className="backface-hidden">
          <CardBack />
        </div>
        <div className="backface-hidden rotate-y-180 absolute inset-0">
          <TarotImage card={card} reversed={reversed} width={400} />
        </div>
      </div>
    </button>
  );
}

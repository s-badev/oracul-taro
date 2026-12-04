import { useState } from "react";
import { cardImage, type TarotCard } from "@/data/tarot";
import { Fleuron } from "./ornaments";
import { Button } from "@/components/ui/button";
import backAsset from "@/assets/card-back.svg.asset.json";

export function TarotImage({ card, reversed = false, width = 500, className = "", loading = "lazy" }: { card: TarotCard; reversed?: boolean | undefined; width?: number; className?: string; loading?: "lazy" | "eager" }) {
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
          loading={loading}
          onError={() => setFailed(true)}
          className={`h-full w-full object-contain ${reversed ? "rotate-180" : ""}`}
        />
      )}
    </div>
  );
}

export function CardBack({ className = "" }: { className?: string }) {
  return (
    <img src={backAsset.url} alt="" aria-hidden="true" className={`card-back block aspect-[7/12] w-full object-fill ${className}`} />
  );
}

export function FlipCard({ card, flipped, reversed, onFlip, label }: { card: TarotCard; flipped: boolean; reversed?: boolean | undefined; onFlip?: (() => void) | undefined; label?: string }) {
  return (
    <Button variant="plain" size="plain"
      type="button"
      onClick={onFlip}
      disabled={flipped || !onFlip}
      aria-label={flipped ? `${card.name}${reversed ? " (обърната)" : ""}` : label ?? "Обърни картата"}
      className="perspective block w-full rounded-md p-0 disabled:opacity-100 disabled:cursor-default"
    >
      <div className={`preserve-3d relative ${flipped ? "rotate-y-180" : ""}`}>
        <div className="backface-hidden">
          <CardBack />
        </div>
        <div className="backface-hidden rotate-y-180 absolute inset-0">
          <TarotImage card={card} reversed={reversed} width={400} loading="eager" />
        </div>
      </div>
    </Button>
  );
}

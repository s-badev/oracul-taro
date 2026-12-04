import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cardImage, type TarotCard } from "@/data/tarot";
import { TAROT_SYMBOLS } from "@/data/tarot-symbols";

export function TarotSymbols({ card }: { card: TarotCard }) {
  const symbols = TAROT_SYMBOLS[card.slug];
  const [selectedId, setSelectedId] = useState("");
  if (!symbols?.length) return null;
  const selected = symbols.find(s => s.id === selectedId) ?? symbols[0];
  if (!selected) return null;
  return <section className="mt-12 border-t border-border pt-7" aria-labelledby="symbols-title">
    <h2 id="symbols-title" className="mb-6 text-4xl">Символи в картата</h2>
    <div className="symbol-layout">
      <div className="symbol-art">
        <img src={cardImage(card)} alt={`${card.name} — изправена карта Райдър–Уейт–Смит`} loading="lazy" />
        {symbols.map(s => <Button key={s.id} variant="plain" size="plain" className="symbol-point" style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }} aria-label={s.label} aria-pressed={s.id === selected.id} aria-controls="symbol-explanation" onClick={() => setSelectedId(s.id)}><span className="symbol-dot" /></Button>)}
      </div>
      <div className="min-w-0">
        <div role="group" aria-label="Символи" className="mb-7 flex flex-wrap gap-2">{symbols.map(s => <Button variant="plain" size="plain" className="chip" key={s.id} data-active={s.id === selected.id} aria-pressed={s.id === selected.id} aria-controls="symbol-explanation" onClick={() => setSelectedId(s.id)}>{s.label}</Button>)}</div>
        <div id="symbol-explanation" aria-live="polite">
          <h3 className="mb-5 text-3xl">{selected.label}</h3>
          <p className="label-caps mb-2">Видим детайл</p><p>{selected.detail}</p>
          <p className="label-caps mb-2 mt-5">Традиционно тълкуване</p><p className="text-muted-foreground">{selected.interpretation}</p>
        </div>
      </div>
    </div>
  </section>;
}

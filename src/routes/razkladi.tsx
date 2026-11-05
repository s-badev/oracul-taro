import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { SPREADS, type SpreadId } from "@/data/misc";
import { TAROT } from "@/data/tarot";
import { FlipCard } from "@/components/TarotImage";
import { PageHead } from "@/components/ornaments";
import { useJournal, uid } from "@/lib/journal";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/razkladi")({
  validateSearch: (s: Record<string, unknown>): { s?: SpreadId } => {
    const v = s['s'];
    return v === "one" || v === "three" || v === "celtic" ? { s: v } : {};
  },
  head: () => ({ meta: meta("Разклади — Една карта, три карти, Келтски кръст · Оракул", "Разбъркай и изтегли карти Таро за размисъл. Запази разклада в личния си дневник.") }),
  component: Spreads,
});

type Drawn = { slug: string; reversed: boolean };

function draw(n: number): Drawn[] {
  const deck = [...TAROT].sort(() => Math.random() - 0.5);
  return deck.slice(0, n).map((c) => ({ slug: c.slug, reversed: Math.random() < 0.25 }));
}

function Spreads() {
  const search = Route.useSearch();
  const [sid, setSid] = useState<SpreadId>(search.s ?? "three");
  const [question, setQuestion] = useState("");
  const [drawn, setDrawn] = useState<Drawn[] | null>(null);
  const [flipped, setFlipped] = useState<number>(0);
  const [saved, setSaved] = useState(false);
  const { addEntry } = useJournal();
  const spread = SPREADS.find((s) => s.id === sid)!;

  const shuffle = () => { setDrawn(draw(spread.positions.length)); setFlipped(0); setSaved(false); };
  const reset = () => { setDrawn(null); setFlipped(0); setSaved(false); };
  const save = () => {
    if (!drawn) return;
    addEntry({ id: uid(), type: "reading", date: new Date().toISOString(), spread: spread.name, question: question || undefined, cards: drawn.map((d, i) => ({ ...d, position: spread.positions[i] ?? "" })) });
    setSaved(true);
  };

  const cols = sid === "one" ? "grid-cols-1 max-w-[200px]" : sid === "three" ? "grid-cols-3 max-w-2xl" : "grid-cols-2 sm:grid-cols-5 max-w-4xl";

  return (
    <div>
      <PageHead kicker="Разклади" title="Разбъркай колодата" sub="Задай въпроса си спокойно. Картите не решават — те отварят врата към размисъл." />
      <div className="grid border-y border-border md:grid-cols-3">
        {SPREADS.map((s) => (
          <button key={s.id} onClick={() => { setSid(s.id); reset(); }} aria-pressed={sid === s.id} className={`border-b border-border p-5 text-left md:border-b-0 md:border-r md:last:border-r-0 ${sid === s.id ? "bg-secondary" : "hover:bg-secondary/60"}`}>
            <span className="font-display text-4xl text-gold-soft">{s.num}</span>
            <h3 className={`text-2xl ${sid === s.id ? "text-primary" : "text-foreground"}`}>{s.name}</h3>
            <p className="text-sm text-muted-foreground">{s.positions.length} {s.positions.length === 1 ? "карта" : "карти"}</p>
          </button>
        ))}
      </div>

      <div className="mx-auto mt-8 max-w-xl text-center">
        <label className="label-caps" htmlFor="q">Твоят въпрос (по желание)</label>
        <input id="q" className="field mt-2 text-center italic" placeholder="Какво имам нужда да видя сега?" value={question} onChange={(e) => setQuestion(e.target.value)} />
        <button onClick={shuffle} className="btn-ink mt-5">{drawn ? "Разбъркай отново" : "Разбъркай и изтегли"}</button>
      </div>

      {drawn && (
        <section className="mt-12">
          <div className={`mx-auto grid gap-5 ${cols}`}>
            {drawn.map((d, i) => {
              const card = TAROT.find((c) => c.slug === d.slug)!;
              const isOpen = i < flipped;
              return (
                <div key={d.slug + i} className="text-center">
                  <p className="font-ui mb-2 text-[0.68rem] uppercase tracking-[0.14em] text-gold">{i + 1}. {spread.positions[i]}</p>
                  <FlipCard card={card} flipped={isOpen} reversed={d.reversed} onFlip={i === flipped ? () => setFlipped(i + 1) : undefined} label={`Обърни карта ${i + 1}: ${spread.positions[i]}`} />
                  {isOpen && <p className="font-display mt-2 text-lg leading-tight">{card.name}{d.reversed && <span className="block text-sm italic text-muted-foreground">обърната</span>}</p>}
                </div>
              );
            })}
          </div>
          {flipped < drawn.length && (
            <p className="mt-6 text-center">
              <button className="btn-line" onClick={() => setFlipped((f) => f + 1)}>Обърни следващата</button>
              <button className="link-ink ml-4" onClick={() => setFlipped(drawn.length)}>Обърни всички</button>
            </p>
          )}

          {flipped === drawn.length && (
            <div className="fade-up mx-auto mt-12 max-w-3xl">
              {question && <p className="mb-6 text-center italic text-muted-foreground">„{question}“</p>}
              <ol className="divide-y divide-border border-y border-border">
                {drawn.map((d, i) => {
                  const card = TAROT.find((c) => c.slug === d.slug)!;
                  return (
                    <li key={i} className="grid gap-2 py-5 md:grid-cols-[180px_1fr]">
                      <div>
                        <p className="label-caps">{spread.positions[i]}</p>
                        <Link to="/taro/$slug" params={{ slug: card.slug }} className="font-display text-2xl text-foreground hover:text-primary">{card.roman} {card.name}</Link>
                        {d.reversed && <p className="text-sm italic text-muted-foreground">обърната</p>}
                      </div>
                      <p className="leading-relaxed">{d.reversed ? card.reversed : card.upright}</p>
                    </li>
                  );
                })}
              </ol>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <button onClick={save} disabled={saved} className="btn-ink">{saved ? "✓ Запазено" : "Запази в дневника"}</button>
                <button onClick={shuffle} className="btn-line">Ново теглене</button>
                {saved && <Link to="/dnevnik" className="link-ink self-center">Отвори дневника →</Link>}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

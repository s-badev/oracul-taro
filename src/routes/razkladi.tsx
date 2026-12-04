import { Button } from "@/components/ui/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SPREADS, type SpreadId } from "@/data/misc";
import { SPREAD_TEMPLATES } from "@/data/spread-templates";
import { TAROT } from "@/data/tarot";
import { FlipCard } from "@/components/TarotImage";
import { PageHead } from "@/components/ornaments";
import { useJournal, uid } from "@/lib/journal";
import { Shuffle, Save, RotateCcw, Check, ArrowRight } from "lucide-react";
import { SpreadSymbol } from "@/components/SpreadSymbol";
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
  const [templateId, setTemplateId] = useState("");
  const [question, setQuestion] = useState("");
  const [drawn, setDrawn] = useState<Drawn[] | null>(null);
  const [flipped, setFlipped] = useState<number>(0);
  const [saved, setSaved] = useState(false);
  const { addEntry } = useJournal();
  const spread = SPREADS.find((s) => s.id === sid) ?? SPREADS[1];
  useEffect(() => { if (search.s) { setSid(search.s); setDrawn(null); setFlipped(0); setSaved(false); } }, [search.s]);

  const template = sid === "three" ? SPREAD_TEMPLATES.find(t => t.id === templateId) : undefined;
  const positions = template?.positions ?? spread.positions;

  const shuffle = () => { setDrawn(draw(spread.positions.length)); setFlipped(0); setSaved(false); };
  const reset = () => { setDrawn(null); setFlipped(0); setSaved(false); };
  const save = () => {
    if (!drawn || flipped !== drawn.length || saved) return;
    addEntry({ id: uid(), type: "reading", date: new Date().toISOString(), spread: template ? `${spread.name} · ${template.name}` : spread.name, ...(template ? { templateId: template.id } : {}), question: question || undefined, cards: drawn.map((d, i) => ({ ...d, position: positions[i] ?? "" })) });
    setSaved(true);
  };

  const cols = sid === "one" ? "grid-cols-1 max-w-[200px]" : sid === "three" ? "grid-cols-3 max-w-2xl" : "grid-cols-2 sm:grid-cols-5 max-w-5xl";

  return (
    <div>
      <PageHead kicker="Разклади" title="Разбъркай колодата" sub="Задай въпроса си спокойно. Картите не решават — те отварят врата към размисъл." />
      <div className="grid gap-3 md:grid-cols-3">
        {SPREADS.map((s) => (
          <Button variant="plain" size="plain" key={s.id} onClick={() => { setSid(s.id); reset(); }} aria-pressed={sid === s.id} className={`frame block p-5 text-left ${sid === s.id ? "border-gold bg-secondary" : "hover:bg-secondary/60"}`}>
            <span className="mb-3 block text-gold"><SpreadSymbol id={s.id} /></span>
            <h3 className={`text-2xl ${sid === s.id ? "text-primary" : "text-foreground"}`}>{s.name}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{s.positions.length} {s.positions.length === 1 ? "карта" : "карти"}</p><p className="mt-2 text-xs text-muted-foreground">{s.desc}</p>
          </Button>
        ))}
      </div>

      {sid === "three" && <section className="mt-6" aria-label="Ситуация"><p className="label-caps mb-3">Ситуация (по желание)</p><div className="flex flex-wrap gap-2"><Button variant="plain" size="plain" className="chip" data-active={!templateId} aria-pressed={!templateId} onClick={() => { setTemplateId(""); reset(); }}>Обичайният разклад</Button>{SPREAD_TEMPLATES.map(t => <Button key={t.id} variant="plain" size="plain" className="chip" data-active={templateId === t.id} aria-pressed={templateId === t.id} onClick={() => { setTemplateId(t.id); reset(); }}>{t.name}</Button>)}</div><ol className="mt-4 grid gap-2 text-sm text-muted-foreground md:grid-cols-3">{positions.map((p,i) => <li key={p}>{i+1}. {p}</li>)}</ol></section>}

      <div className="mx-auto mt-8 max-w-xl text-center">
        <label className="label-caps" htmlFor="q">Твоят въпрос (по желание)</label>
        <input id="q" className="field mt-2 text-center italic" placeholder="Какво имам нужда да видя сега?" value={question} onChange={(e) => setQuestion(e.target.value)} />
        <Button variant="plain" size="plain" onClick={shuffle} className="btn-ink mt-5"><Shuffle />{drawn ? "Разбъркай отново" : "Разбъркай и изтегли"}</Button>
      </div>

      {drawn && (
        <section className="mt-12">
          <div className="mx-auto mb-6 max-w-5xl"><p role="status" className="mb-2 text-sm text-gold">Обърнати {flipped} от {drawn.length}</p><progress value={flipped} max={drawn.length} aria-label="Напредък на разклада" /></div>
          <div className={`reading-grid mx-auto grid gap-5 ${cols}`}>
            {drawn.map((d, i) => {
              const card = TAROT.find((c) => c.slug === d.slug);
               if (!card) return null;
              const isOpen = i < flipped;
              return (
                <div key={d.slug + i} className="text-center">
                  <p className="reading-position font-ui mb-2 text-xs text-gold">{i + 1}. {positions[i]}</p>
                  <FlipCard card={card} flipped={isOpen} reversed={d.reversed} onFlip={i === flipped ? () => setFlipped(i + 1) : undefined} label={`Обърни карта ${i + 1}: ${positions[i]}`} />
                  {isOpen && <p className="card-name font-display mt-2 text-lg leading-tight">{card.name}{d.reversed && <span className="block text-sm italic text-muted-foreground">обърната</span>}</p>}
                  {isOpen && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{d.reversed ? card.reversed : card.upright}</p>}
                </div>
              );
            })}
          </div>
          {flipped < drawn.length && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
              <Button variant="plain" size="plain" className="btn-line" onClick={() => setFlipped((f) => f + 1)}>Обърни следващата</Button>
              <Button variant="plain" size="plain" className="link-ink min-h-11" onClick={() => setFlipped(drawn.length)}>Обърни всички</Button>
            </div>
          )}

          {flipped === drawn.length && (
            <div className="fade-up mx-auto mt-12 max-w-3xl">
              {question && <p className="mb-6 text-center italic text-muted-foreground">„{question}“</p>}
              <ol className="divide-y divide-border border-y border-border">
                {drawn.map((d, i) => {
                  const card = TAROT.find((c) => c.slug === d.slug);
               if (!card) return null;
                  return (
                    <li key={i} className="grid gap-2 py-5 md:grid-cols-[180px_minmax(0,1fr)]">
                      <div>
                        <p className="label-caps">{positions[i]}</p>
                        <Link to="/taro/$slug" params={{ slug: card.slug }} className="font-display text-2xl text-foreground hover:text-primary">{card.roman} {card.name}</Link>
                        {d.reversed && <p className="text-sm italic text-muted-foreground">обърната</p>}
                      </div>
                      <p className="leading-relaxed">{d.reversed ? card.reversed : card.upright}</p>
                    </li>
                  );
                })}
              </ol>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button variant="plain" size="plain" onClick={save} disabled={saved} className="btn-ink">{saved ? <Check /> : <Save />}{saved ? "Запазено" : "Запази в дневника"}</Button>
                <Button variant="plain" size="plain" onClick={shuffle} className="btn-line"><RotateCcw />Ново теглене</Button>
                {saved && <Link to="/dnevnik" className="link-ink self-center">Отвори дневника →</Link>}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

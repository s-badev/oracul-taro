import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Shuffle, RotateCcw, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardBack, FlipCard } from "@/components/TarotImage";
import { PageHead } from "@/components/ornaments";
import { TAROT } from "@/data/tarot";
import { useJournal, uid } from "@/lib/journal";
import { draw, type Drawn } from "@/lib/tarot-draw";
import {
  composeReading,
  positionsFor,
  spreadFor,
  POSITION_HINTS,
  ROW_LABELS,
  type ReadingSize,
} from "@/lib/tarot-reading";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/gledane")({
  head: () => ({
    meta: meta(
      "Гледай ми на Таро — три, шест или седем карти · Оракул",
      "Изтегли три, шест или седем карти Таро и прочети значението на гледането. Гледането се запазва в твоя алманах.",
    ),
  }),
  component: Reading,
});

const SIZES: ReadingSize[] = [3, 6, 7];

/** Drop of each card of the horseshoe from the top of the row, in px (desktop only). */
const HORSESHOE_DROPS = [0, 46, 92, 120, 92, 46, 0];

const STEPS = [
  {
    title: "Разбъркай",
    text: "Поеми си дъх и натисни бутона. Колодата от 22-те Старши аркани се разбърква и се теглят три, шест или седем карти.",
  },
  {
    title: "Обърни",
    text: "Картите се обръщат една по една. Всяка има значение, а обърната карта казва нещо друго.",
  },
  {
    title: "Прочети значението",
    text: "Накрая виждаш какво казват картите заедно: стихии, обърнати карти, кристал и въпрос за размисъл.",
  },
];

function Reading() {
  const [size, setSize] = useState<ReadingSize>(3);
  const [drawn, setDrawn] = useState<Drawn[] | null>(null);
  const [flipped, setFlipped] = useState(0);
  const [readingId, setReadingId] = useState("");
  const [resets, setResets] = useState(0);
  const { saveReading } = useJournal();
  const drawButton = useRef<HTMLButtonElement>(null);
  const meaningTitle = useRef<HTMLHeadingElement>(null);
  const positions = positionsFor(size);

  const shuffle = () => {
    setDrawn(draw(size));
    setFlipped(0);
    setReadingId(uid());
  };
  const reset = () => {
    setDrawn(null);
    setFlipped(0);
    setReadingId("");
    setResets((n) => n + 1);
  };
  const revealCards = (count: number) => {
    if (!drawn) return;
    setFlipped(count);
    if (count !== drawn.length || !readingId) return;
    saveReading({
      id: readingId,
      type: "reading",
      date: new Date().toISOString(),
      spread: spreadFor(size),
      cards: drawn.map((d, i) => ({ ...d, position: positions[i] ?? "" })),
    });
  };

  const done = !!drawn && flipped === drawn.length;
  const meaning = done ? composeReading(drawn) : null;

  // The flip controls disappear once the last card is open; keep keyboard focus on the page.
  useEffect(() => {
    if (done) meaningTitle.current?.focus();
  }, [done]);
  // „Ново гледане“ disappears with the reading; hand focus back to the draw button.
  useEffect(() => {
    if (resets) drawButton.current?.focus();
  }, [resets]);

  const rows = size === 6 ? [0, 3] : [0];
  const horseshoe = size === 7;

  const slot = (i: number) => {
    const position = `${i + 1}. ${positions[i]}`;
    const d = drawn?.[i];
    const card = d ? TAROT.find((c) => c.slug === d.slug) : undefined;
    const isOpen = !!d && i < flipped;
    const face =
      d && card ? (
        <FlipCard
          card={card}
          flipped={isOpen}
          reversed={d.reversed}
          onFlip={i === flipped ? () => revealCards(i + 1) : undefined}
          label={`Обърни карта ${position}`}
        />
      ) : (
        <div className="reading-slot">
          <CardBack />
        </div>
      );
    // The horseshoe keeps label, card and hint on shared rows; the card texts go to the list below.
    if (horseshoe)
      return (
        <div
          key={i}
          className="horseshoe-slot text-center"
          style={{ "--drop": `${HORSESHOE_DROPS[i]}px` } as CSSProperties}
        >
          <p className="horseshoe-position font-ui text-xs text-gold">{position}</p>
          <div className="horseshoe-card">{face}</div>
          <p className="reading-hint text-xs italic text-muted-foreground">
            {POSITION_HINTS[positions[i]!]}
          </p>
        </div>
      );
    return (
      <div key={i} className="text-center">
        <p className="reading-position font-ui mb-2 text-xs text-gold">{position}</p>
        {face}
        <p className="reading-hint mt-2 text-xs italic text-muted-foreground">
          {POSITION_HINTS[positions[i]!]}
        </p>
        {isOpen && card && (
          <>
            <p className="card-name font-display mt-2 text-lg leading-tight">
              {card.name}
              {d.reversed && (
                <span className="block text-sm italic text-muted-foreground">обърната</span>
              )}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {d.reversed ? card.reversed : card.upright}
            </p>
          </>
        )}
      </div>
    );
  };

  return (
    <div>
      <PageHead
        kicker="Гледане"
        title="Гледай ми на Таро"
        sub="Картите са повод за размисъл, не прогноза."
      />

      {!drawn && (
        <div className="reading-sizes" role="group" aria-label="Брой карти">
          {SIZES.map((n) => (
            <Button
              key={n}
              variant="plain"
              size="plain"
              className="reading-size"
              aria-pressed={size === n}
              onClick={() => setSize(n)}
            >
              {n} карти
            </Button>
          ))}
        </div>
      )}

      <section className="mt-8" aria-label={drawn ? "Изтеглени карти" : "Местата на картите"}>
        {drawn && (
          <div className="mx-auto mb-6 max-w-2xl">
            <p role="status" className="mb-2 text-sm text-gold">
              Обърнати {flipped} от {drawn.length}
            </p>
            <progress value={flipped} max={drawn.length} aria-label="Напредък на гледането" />
          </div>
        )}
        {horseshoe && <div className="horseshoe">{positions.map((_, i) => slot(i))}</div>}
        {!horseshoe &&
          rows.map((start, r) => (
            <div key={start} className={r > 0 ? "mt-10" : undefined}>
              {size === 6 && (
                <p className="label-caps mx-auto mb-4 max-w-2xl text-center">{ROW_LABELS[r]}</p>
              )}
              <div className="reading-grid mx-auto grid max-w-2xl grid-cols-3 gap-5">
                {[start, start + 1, start + 2].map(slot)}
              </div>
            </div>
          ))}

        {!drawn && (
          <div className="mt-8 text-center">
            <Button
              ref={drawButton}
              variant="plain"
              size="plain"
              onClick={shuffle}
              className="btn-ink"
            >
              <Shuffle />
              Разбъркай и изтегли
            </Button>
          </div>
        )}

        {drawn && flipped < drawn.length && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <Button
              variant="plain"
              size="plain"
              className="btn-line"
              onClick={() => revealCards(flipped + 1)}
            >
              Обърни следващата
            </Button>
            <Button
              variant="plain"
              size="plain"
              className="link-ink min-h-11"
              onClick={() => revealCards(drawn.length)}
            >
              Обърни всички
            </Button>
          </div>
        )}

        {horseshoe && drawn && flipped > 0 && (
          <ol className="horseshoe-texts mx-auto mt-10 grid max-w-4xl gap-4 md:grid-cols-2">
            {drawn.slice(0, flipped).map((d, i) => {
              const card = TAROT.find((c) => c.slug === d.slug);
              if (!card) return null;
              return (
                <li key={i} className="frame fade-up p-5">
                  <h3 className="text-xl leading-snug">
                    <span className="font-ui text-sm text-gold">
                      {i + 1}. {positions[i]} —{" "}
                    </span>
                    {card.name}
                    {d.reversed && (
                      <span className="ml-2 text-sm italic text-muted-foreground">обърната</span>
                    )}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {d.reversed ? card.reversed : card.upright}
                  </p>
                </li>
              );
            })}
          </ol>
        )}

        {meaning && (
          <section
            className="reading-meaning fade-up mx-auto mt-14 max-w-4xl"
            aria-labelledby="meaning-title"
          >
            <h2
              id="meaning-title"
              ref={meaningTitle}
              tabIndex={-1}
              className="text-center text-4xl outline-none md:text-5xl"
            >
              Значението на гледането
            </h2>
            {meaning.paragraphs.map((p, i) => (
              <p key={i} className="mx-auto mt-5 max-w-3xl text-center leading-relaxed">
                {p.label && <b className="font-semibold text-gold">{p.label} </b>}
                {p.sentences.map((s, j) => (
                  <span key={j}>
                    {j > 0 && " "}
                    {s.before}
                    <b className="font-semibold text-foreground">{s.name}</b>
                    {s.after}
                  </span>
                ))}
              </p>
            ))}
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <article className="frame p-5">
                <p className="label-caps">{meaning.elementsLabel}</p>
                <h3 className="mt-2 text-2xl">{meaning.elements.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {meaning.elements.text}
                </p>
              </article>
              <article className="frame p-5">
                <p className="label-caps">Обърнати</p>
                <h3 className="mt-2 text-2xl">{meaning.reversed.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {meaning.reversed.text}
                </p>
              </article>
              {meaning.crystal && (
                <article className="frame p-5">
                  <p className="label-caps">Кристал за този момент</p>
                  <h3 className="mt-2 text-2xl">
                    <Link
                      to="/kristali/$slug"
                      params={{ slug: meaning.crystal.slug }}
                      className="text-foreground hover:text-primary"
                    >
                      {meaning.crystal.name}
                    </Link>
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {meaning.crystal.text}
                  </p>
                </article>
              )}
            </div>
            <div className="frame mt-4 p-5 text-center">
              <p className="label-caps">Въпрос за размисъл</p>
              <p className="font-display mt-2 text-2xl italic leading-snug">{meaning.question}</p>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild variant="plain" size="plain" className="btn-ink">
                <Link to="/dnevnik">
                  Отвори моя алманах
                  <ArrowRight />
                </Link>
              </Button>
              <Button variant="plain" size="plain" onClick={reset} className="btn-line">
                <RotateCcw />
                Ново гледане
              </Button>
            </div>
          </section>
        )}
      </section>

      {!drawn && (
        <section className="mt-16" aria-labelledby="steps-title">
          <h2 id="steps-title" className="text-center text-4xl">
            Как протича
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="frame p-5">
                <span
                  className="font-display block text-5xl leading-none text-gold"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <h3 className="mt-3 text-2xl">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <p className="mt-14 text-center text-xs text-muted-foreground">
        Таро е повод за размисъл, а не прогноза.
      </p>
    </div>
  );
}

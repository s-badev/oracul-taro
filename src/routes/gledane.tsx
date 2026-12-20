import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Shuffle, RotateCcw, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FlipCard } from "@/components/TarotImage";
import { PageHead } from "@/components/ornaments";
import { TAROT } from "@/data/tarot";
import { useJournal, uid } from "@/lib/journal";
import { draw, type Drawn } from "@/lib/tarot-draw";
import { composeReading, READING_POSITIONS, READING_SPREAD } from "@/lib/tarot-reading";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/gledane")({
  head: () => ({
    meta: meta(
      "Гледай ми на Таро — Минало, Сега, Посока · Оракул",
      "Изтегли три карти Таро за минало, сега и посока и прочети значението на гледането. Гледането се запазва в твоя алманах.",
    ),
  }),
  component: Reading,
});

function Reading() {
  const [question, setQuestion] = useState("");
  const [drawn, setDrawn] = useState<Drawn[] | null>(null);
  const [flipped, setFlipped] = useState(0);
  const [readingId, setReadingId] = useState("");
  const { saveReading } = useJournal();
  const drawButton = useRef<HTMLButtonElement>(null);
  const meaningTitle = useRef<HTMLHeadingElement>(null);

  const shuffle = () => {
    setDrawn(draw(READING_POSITIONS.length));
    setFlipped(0);
    setReadingId(uid());
  };
  const reset = () => {
    setDrawn(null);
    setFlipped(0);
    setReadingId("");
    drawButton.current?.focus();
  };
  const revealCards = (count: number) => {
    if (!drawn) return;
    setFlipped(count);
    if (count !== drawn.length || !readingId) return;
    saveReading({
      id: readingId,
      type: "reading",
      date: new Date().toISOString(),
      spread: READING_SPREAD,
      question: question || undefined,
      cards: drawn.map((d, i) => ({ ...d, position: READING_POSITIONS[i] ?? "" })),
    });
  };

  const done = !!drawn && flipped === drawn.length;
  const meaning = done ? composeReading(drawn) : null;

  // The flip controls disappear once the last card is open; keep keyboard focus on the page.
  useEffect(() => {
    if (done) meaningTitle.current?.focus();
  }, [done]);

  return (
    <div>
      <PageHead
        kicker="Гледане"
        title="Гледай ми на Таро"
        sub="Задай въпроса си спокойно. Картите са повод за размисъл, не прогноза."
      />

      <div className="mx-auto mt-8 max-w-xl text-center">
        <label className="label-caps" htmlFor="q">
          Твоят въпрос (по желание)
        </label>
        <input
          id="q"
          className="field mt-2 text-center italic"
          placeholder="Какво имам нужда да видя сега?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <Button
          ref={drawButton}
          variant="plain"
          size="plain"
          onClick={shuffle}
          className="btn-ink mt-5"
        >
          <Shuffle />
          {drawn ? "Разбъркай отново" : "Разбъркай и изтегли"}
        </Button>
      </div>

      {drawn && (
        <section className="mt-12" aria-label="Изтеглени карти">
          <div className="mx-auto mb-6 max-w-2xl">
            <p role="status" className="mb-2 text-sm text-gold">
              Обърнати {flipped} от {drawn.length}
            </p>
            <progress value={flipped} max={drawn.length} aria-label="Напредък на гледането" />
          </div>
          <div className="reading-grid mx-auto grid max-w-2xl grid-cols-3 gap-5">
            {drawn.map((d, i) => {
              const card = TAROT.find((c) => c.slug === d.slug);
              if (!card) return null;
              const isOpen = i < flipped;
              const position = `${i + 1}. ${READING_POSITIONS[i]}`;
              return (
                <div key={d.slug + i} className="text-center">
                  <p className="reading-position font-ui mb-2 text-xs text-gold">{position}</p>
                  <FlipCard
                    card={card}
                    flipped={isOpen}
                    reversed={d.reversed}
                    onFlip={i === flipped ? () => revealCards(i + 1) : undefined}
                    label={`Обърни карта ${position}`}
                  />
                  {isOpen && (
                    <p className="card-name font-display mt-2 text-lg leading-tight">
                      {card.name}
                      {d.reversed && (
                        <span className="block text-sm italic text-muted-foreground">обърната</span>
                      )}
                    </p>
                  )}
                  {isOpen && (
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {d.reversed ? card.reversed : card.upright}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          {flipped < drawn.length && (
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
              {question && (
                <p className="mt-3 text-center italic text-muted-foreground">„{question}“</p>
              )}
              <p className="mx-auto mt-5 max-w-3xl leading-relaxed">
                {meaning.sentences.map((s, i) => (
                  <span key={i}>
                    {i > 0 && " "}
                    {s.before}
                    <b className="font-semibold text-foreground">{s.name}</b>
                    {s.after}
                  </span>
                ))}
              </p>
              <div className="mt-8 grid gap-4 md:grid-cols-3">
                <article className="frame p-5">
                  <p className="label-caps">Стихии</p>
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
      )}

      <p className="mt-14 text-center text-xs text-muted-foreground">
        Таро е повод за размисъл, а не прогноза.
      </p>
    </div>
  );
}

import { Button } from "@/components/ui/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { QUIZ, INTENTION_RESULT } from "@/data/misc";
import { crystalBySlug, INTENTIONS, type Intention } from "@/data/crystals";
import { tarotBySlug } from "@/data/tarot";
import { CrystalPhoto } from "@/components/CrystalPhoto";
import { TarotImage } from "@/components/TarotImage";
import { PageHead } from "@/components/ornaments";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/test")({
  head: () => ({ meta: meta("Тест: Кой камък ти пасва днес? · Оракул", "Шест кратки въпроса, които ти подсказват камък, карта и утвърждение за деня.") }),
  component: Quiz,
});

function Quiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Intention[][]>([]);
  const done = step >= QUIZ.length;

  const choose = (score: Intention[]) => { setAnswers((a) => [...a, score]); setStep((s) => s + 1); };
  const restart = () => { setStep(0); setAnswers([]); };

  let result: Intention = "спокойствие";
  if (done) {
    const tally = Object.fromEntries(INTENTIONS.map((i) => [i, 0])) as Record<Intention, number>;
    answers.flat().forEach((i) => tally[i]++);
    result = INTENTIONS.reduce((a, b) => (tally[b] > tally[a] ? b : a));
  }
  const r = INTENTION_RESULT[result];
  const stone = crystalBySlug(r.stone);
  const card = tarotBySlug(r.card);
  const question = QUIZ[step];
  if (!stone || !card || (!done && !question)) return null;

  return (
    <div>
      <PageHead kicker="Тест" title="Кой камък ти пасва днес?" />
      {!done ? (
        <section key={step} className="fade-up mx-auto max-w-xl text-center">
          <p className="label-caps">Въпрос {step + 1} от {QUIZ.length}</p>
          <progress className="mt-3" value={step + 1} max={QUIZ.length} aria-label="Напредък на теста" />
          <h2 className="mt-8 text-4xl text-foreground">{question?.q}</h2>
          <div className="mt-8 grid gap-3">
            {question?.options.map((o) => (
              <Button variant="plain" size="plain" key={o.label} onClick={() => choose(o.score)} className="frame px-5 py-4 text-left text-lg transition-colors hover:bg-secondary hover:text-primary">{o.label}</Button>
            ))}
          </div>
          {step > 0 && <Button variant="plain" size="plain" onClick={() => { setStep((s) => s - 1); setAnswers((a) => a.slice(0, -1)); }} className="link-ink mt-6">← Назад</Button>}
        </section>
      ) : (
        <section className="fade-up mx-auto max-w-3xl">
          <p className="label-caps text-center">Твоят камък днес</p>
          <div className="mt-6 grid items-center gap-8 md:grid-cols-[1fr_160px]">
            <div className="text-center md:text-left">
              <CrystalPhoto crystal={stone} className="mx-auto h-40 w-40 md:mx-0" />
              <h2 className="mt-3 text-5xl text-foreground">{stone.name}</h2>
              <p className="mt-3 leading-relaxed">{r.why}</p>
              <p className="font-display mt-4 text-2xl italic">„{stone.affirmation}“</p>
            </div>
            <Link to="/taro/$slug" params={{ slug: card.slug }} className="mx-auto block w-40 text-center">
              <TarotImage card={card} width={300} />
              <p className="label-caps mt-2">Карта-спътник</p>
              <p className="font-display text-xl">{card.name}</p>
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link to="/kristali/$slug" params={{ slug: stone.slug }} className="btn-ink">Към камъка</Link>
            <Button variant="plain" size="plain" onClick={restart} className="btn-line">Отначало</Button>
          </div>
        </section>
      )}
    </div>
  );
}

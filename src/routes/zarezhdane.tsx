import { Button } from "@/components/ui/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CHARGE_STEPS, INTENTION_RESULT } from "@/data/misc";
import { INTENTIONS, crystalBySlug, type Intention } from "@/data/crystals";
import { CrystalPhoto } from "@/components/CrystalPhoto";
import { PageHead, Rule } from "@/components/ornaments";
import { meta, SITE_NAME } from "@/lib/site";

export const Route = createFileRoute("/zarezhdane")({
  head: () => ({ meta: meta("Как да заредиш камък · Оракул", "Шест спокойни стъпки за почистване, зареждане и програмиране на кристал с намерение.") }),
  component: Charge,
});

function Charge() {
  const [it, setIt] = useState<Intention | null>(null);
  const [copied, setCopied] = useState(false);
  const res = it ? INTENTION_RESULT[it] : null;
  const stone = res ? crystalBySlug(res.stone) : null;

  const text = stone && it
    ? `${SITE_NAME} · Програмиране на камък\nНамерение: ${it}\nКамък: ${stone.name}\nУтвърждение: „${stone.affirmation}“\n\n${CHARGE_STEPS.map((s) => `${s.r}. ${s.t}`).join("\n")}${stone.waterSafe ? "" : "\n\n⚠ Не потапяй във вода"}`
    : "";

  const copy = async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); };
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: "Програмирай камъка си", text }); } catch { /* cancelled */ } }
    else copy();
  };

  return (
    <div>
      <PageHead kicker="Ритуал" title="Как да заредиш камък" sub="Не е магия, а внимание. Шест бавни стъпки, които превръщат камъка в напомняне." />
      <ol className="mx-auto max-w-3xl">
        {CHARGE_STEPS.map((s) => (
          <li key={s.r} className="grid grid-cols-[56px_minmax(0,1fr)] gap-4 border-b border-border py-6 sm:grid-cols-[80px_minmax(0,1fr)] md:grid-cols-[120px_minmax(0,1fr)]">
            <span className="font-display text-5xl leading-none text-primary md:text-7xl">{s.r}</span>
            <div>
              <h2 className="text-3xl text-foreground">{s.t}</h2>
              <p className="mt-1 leading-relaxed text-muted-foreground">{s.d}</p>
            </div>
          </li>
        ))}
      </ol>

      <Rule />

      <section className="mx-auto max-w-3xl border-y border-border py-8">
        <h2 className="text-center text-4xl text-foreground">Програмирай камъка си</h2>
        <p className="mt-2 text-center italic text-muted-foreground">Избери намерение.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {INTENTIONS.map((i) => <Button variant="plain" size="plain" key={i} className="chip" data-active={it === i} onClick={() => setIt(i)}>{i}</Button>)}
        </div>
        {stone && it && (
          <div className="fade-up mt-8 grid items-center gap-6 md:grid-cols-[160px_1fr]">
            <CrystalPhoto crystal={stone} className="mx-auto h-36 w-36" />
            <div>
              <p className="label-caps">Препоръчан камък</p>
              <Link to="/kristali/$slug" params={{ slug: stone.slug }} className="font-display text-3xl text-foreground hover:text-primary">{stone.name}</Link>
              <p className="font-display mt-2 text-xl italic">„{stone.affirmation}“</p>
              {!stone.waterSafe && <p className="font-ui mt-2 text-xs font-medium uppercase tracking-wider text-primary">⚠ Не потапяй във вода</p>}
              <ul className="mt-4 space-y-1 text-sm">
                {CHARGE_STEPS.map((s) => <li key={s.r}>☐ <span className="font-display text-primary">{s.r}</span> {s.t}</li>)}
              </ul>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button variant="plain" size="plain" onClick={copy} className="btn-ink">{copied ? "✓ Копирано" : "Копирай"}</Button>
                <Button variant="plain" size="plain" onClick={share} className="btn-line">Сподели</Button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

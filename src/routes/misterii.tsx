import { ArticleCover } from "@/components/ArticleCover";
import { Button } from "@/components/ui/button";
import { createFileRoute, Link, Outlet, useMatches } from "@tanstack/react-router";
import { useState } from "react";
import { ARTICLES, CATEGORIES, type Category } from "@/data/articles";
import { PageHead } from "@/components/ornaments";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/misterii")({
  head: () => ({ meta: meta("Мистерии и религии · Оракул", "Есета за религии, символи, мистерии и легенди — с уважение, факти и ясна граница между знание и твърдение.") }),
  component: Layout,
});

function Layout() {
  const isChild = useMatches().some((m) => m.routeId === "/misterii/$slug");
  return isChild ? <Outlet /> : <List />;
}

function List() {
  const [cat, setCat] = useState<Category | null>(null);
  const list = ARTICLES.filter((a) => !cat || a.category === cat);
  return (
    <div>
      <PageHead kicker="Четива" title="Мистерии и религии" sub="За вярата на другите — с уважение. За легендите — с любопитство и трезв поглед." />
      <div className="mb-10 flex flex-wrap justify-center gap-2">
        <Button variant="plain" size="plain" className="chip" data-active={!cat} aria-pressed={!cat} onClick={() => setCat(null)}>Всички</Button>
        {CATEGORIES.map((c) => <Button variant="plain" size="plain" key={c} className="chip" data-active={cat === c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</Button>)}
      </div>
      <ul className="grid gap-4 md:grid-cols-3">
        {list.map((a, i) => (
          <li key={a.slug}>
            <Link to="/misterii/$slug" params={{ slug: a.slug }} className="frame group block h-full overflow-hidden">
              <ArticleCover article={a} />
              <div className="p-6">
                <p className="label-caps">{a.category} · {a.minutes} мин</p>
                <h2 className="mt-2 text-3xl text-foreground group-hover:text-primary md:text-4xl">{a.title}</h2>
                <p className="mt-2 italic text-muted-foreground">{a.lead}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

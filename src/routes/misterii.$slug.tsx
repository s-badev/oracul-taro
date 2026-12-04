import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { articleBySlug } from "@/data/articles";
import { ArticleCover, ArticleCoverCredit } from "@/components/ArticleCover";
import { Rule } from "@/components/ornaments";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/misterii/$slug")({
  loader: ({ params }) => {
    const article = articleBySlug(params.slug);
    if (!article) throw notFound();
    return { article };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [...meta(`${loaderData.article.title} · Оракул`, loaderData.article.lead).filter((m) => !("property" in m && m.property === "og:type")), { property: "og:type", content: "article" }, ...(loaderData.article.cover?.image?.startsWith("https://") ? [{ property: "og:image", content: loaderData.article.cover.image }, { name: "twitter:image", content: loaderData.article.cover.image }] : [])]
      : [{ title: "Статията не е намерена · Оракул" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => <p className="text-center italic">Няма такава статия. <Link to="/misterii" className="link-ink">Към Мистерии</Link></p>,
  component: ArticlePage,
});

function ArticlePage() {
  const { article: a } = Route.useLoaderData();
  return (
    <article className="fade-up mx-auto max-w-3xl">
      <Link to="/misterii" className="link-ink">← Всички четива</Link>
      <header className="mt-8 text-center">
        <p className="label-caps">{a.category} · {a.minutes} мин четене</p>
        <h1 className="mt-4 text-4xl leading-tight text-foreground md:text-6xl">{a.title}</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg italic text-muted-foreground">{a.lead}</p>
      </header>
      <figure className="mt-7"><ArticleCover article={a} large /><figcaption><ArticleCoverCredit article={a} /></figcaption></figure>
      <Rule />
      <div className="space-y-5 text-[1.05rem] leading-[1.85]">
        {a.body.map((p, i) => <p key={i} className={i === 0 ? "drop-cap" : ""}>{p}</p>)}
      </div>
      {a.known && a.claimed && (
        <section className="frame mt-12 grid md:grid-cols-2">
          <div className="border-b border-border p-6 md:border-b-0 md:border-r">
            <h2 className="text-3xl text-foreground">Какво се знае</h2>
            <ul className="mt-4 space-y-3">{a.known.map((k) => <li key={k} className="border-l-2 border-gold pl-3">{k}</li>)}</ul>
          </div>
          <div className="p-6">
            <h2 className="text-3xl text-foreground">Какво се твърди</h2>
            <ul className="mt-4 space-y-3">{a.claimed.map((k) => <li key={k} className="border-l-2 border-primary pl-3 italic text-muted-foreground">{k}</li>)}</ul>
            <p className="font-ui mt-5 text-xs text-muted-foreground">Тези твърдения са теории и легенди, а не установени факти.</p>
          </div>
        </section>
      )}
      {a.sources && <section className="mt-10 border-t border-border pt-5">
        <h2 className="text-3xl">Източници</h2>
        <ul className="mt-4 space-y-3">{a.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="link-ink underline underline-offset-4">{source.label}</a></li>)}</ul>
      </section>}
    </article>
  );
}

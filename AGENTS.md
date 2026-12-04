<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- All site content (tarot, crystals, quiz, chakras, articles) lives in `src/data/*.ts`; site name in `src/lib/site.ts` — so content can be extended without touching pages.
- Local-only: journal and theme persist in localStorage; no backend by user request.
- Daily picks are seeded from the local calendar date (`src/lib/daily.ts`) and computed client-side to avoid hydration mismatch.
- Keep theme storage interpretation in `src/lib/theme.ts` and retain the existing storage values so saved preferences remain compatible.
- Reuse the uploaded reference artwork through asset pointers and shared spread symbols; global CSS owns visual tokens so every page follows both themes.
- Journal reflection prompts travel through optional validated search parameters and save as existing note entries to preserve the journal format.
- Chakra portrait crop and marker geometry live in a shared data manifest; render the source through an asset pointer so all selectors use one coordinate system.
- Article sources are optional structured content alongside each article, preserving legacy articles while rendering supplied citations in profiles.

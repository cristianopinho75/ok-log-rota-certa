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

- Form emails use a server-only Hostinger SMTP transport with a fixed corporate recipient and visitor reply-to; the separate managed email registry remains available but is not used by these forms.
- Form submissions are validated on both sides and archived privately before SMTP delivery; report success only after SMTP acceptance and preserve inputs after failures.
- Archive access is service-only through a server helper called after origin, validation, and abuse checks; never expose submission reads to visitors or ordinary signed-in accounts, because copies contain personal contact data.
- Archive delivery status updates are best-effort after SMTP, so a saved copy remains pending if an update fails rather than prompting a duplicate email retry.
- Public form actions retain CSRF/origin checks, a honeypot, and best-effort per-instance throttling; never log SMTP errors because they can contain credentials or submission content.
- Keep `/lovable/*` email routes outside application redirects and CSRF checks because these routes authenticate their own callers.
- Load unprefixed email environment settings into the server process only and keep exact entities aliases for React Email compatibility without exposing secrets to client code.

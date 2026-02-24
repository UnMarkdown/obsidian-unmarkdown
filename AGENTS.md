# Unmarkdown for Obsidian - Agent Instructions

## What this is
An Obsidian community plugin that connects to the Unmarkdown API via OAuth 2.1 + PKCE. It lets users copy notes formatted for 6 destinations (Google Docs, Word, Slack, OneNote, Email, Plain Text) and publish notes to the web.

## Architecture
- **Language:** TypeScript, bundled with esbuild to CJS
- **Runtime:** Obsidian's plugin API (no Node.js APIs, must work on mobile)
- **Auth:** OAuth 2.1 + PKCE with `uat_` access tokens (1hr) and `urt_` refresh tokens (30d)
- **API calls:** `requestUrl()` from the obsidian module (bypasses CORS)
- **Frontmatter:** `processFrontMatter()` for atomic reads/writes of `unmarkdown_id` and `unmarkdown_url`

## Key files
- `src/main.ts` - Plugin entry point, coordinates all modules
- `src/api.ts` - API client (all endpoint methods, auto-refresh)
- `src/auth.ts` - OAuth flow (authorize, token exchange, refresh)
- `src/types.ts` - All TypeScript interfaces and constants
- `src/commands.ts` - Command palette registrations
- `src/menus.ts` - Context menu registrations
- `src/settings.ts` - Settings tab UI
- `src/modals/publish-modal.ts` - Publish dialog
- `src/views/published-panel.ts` - Sidebar panel
- `src/utils/pkce.ts` - PKCE generation (Web Crypto)
- `src/utils/clipboard.ts` - Clipboard write (HTML + plain text)
- `src/utils/frontmatter.ts` - Frontmatter read/write helpers
- `src/utils/preprocess.ts` - Obsidian syntax preprocessing

## Rules
- No `console.log` (only `console.error` for actual errors)
- No `innerHTML` or `outerHTML` (use `createEl()`, `createDiv()`)
- No hardcoded CSS (use Obsidian CSS variables)
- No default hotkeys on commands
- Use `requestUrl()` not `fetch`
- Use `processFrontMatter()` for all frontmatter ops
- Must work on mobile (`isDesktopOnly: false`)
- Sentence case for all UI text

## Build and test
```bash
npm run build   # TypeScript check + esbuild production bundle
npm run lint    # ESLint with obsidianmd plugin
npm test        # Vitest (PKCE, preprocessing, API client tests)
```

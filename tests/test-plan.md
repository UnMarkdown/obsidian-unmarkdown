# Manual Test Plan

## Copy for Destination

**TC-01: Copy for Google Docs via file context menu**
- Preconditions: A `.md` file exists in vault. Account connected via OAuth.
- Steps:
  1. Right-click a `.md` file in the file explorer
  2. Click "Copy with Unmarkdown" > "Copy for Google Docs"
- Expected: Notice "Converting for Google Docs..." appears, then "Copied for Google Docs!" after 1-3s. Paste into Google Docs shows formatted content.
- Platforms: Both

**TC-02: Copy for Slack via file context menu**
- Preconditions: A `.md` file with headers, bold, lists, code blocks. Account connected.
- Steps:
  1. Right-click the file
  2. Click "Copy with Unmarkdown" > "Copy for Slack"
- Expected: Notice shows success. Paste into Slack shows mrkdwn formatting.
- Platforms: Both

**TC-03: Copy for Word via editor context menu (selection)**
- Preconditions: A `.md` file open in editor. Select a paragraph.
- Steps:
  1. Select 2-3 paragraphs of text
  2. Right-click in editor
  3. Click "Copy with Unmarkdown" > "Copy for Word"
- Expected: Only the selected text is converted and copied.
- Platforms: Both

**TC-04: Copy for Email via editor context menu (full document)**
- Preconditions: A `.md` file open in editor. No text selected.
- Steps:
  1. Right-click in editor (no selection)
  2. Click "Copy with Unmarkdown" > "Copy for Email"
- Expected: Entire document is converted.
- Platforms: Both

**TC-05: Copy via command palette**
- Preconditions: A `.md` file open in editor.
- Steps:
  1. Open command palette (Cmd+P / Ctrl+P)
  2. Type "Unmarkdown"
  3. Select "Copy for Google Docs"
- Expected: Same behavior as context menu.
- Platforms: Both

**TC-06: Copy via ribbon icon**
- Preconditions: A `.md` file open. Ribbon icon visible.
- Steps:
  1. Click the Unmarkdown ribbon icon in left sidebar
  2. Select "Copy for Google Docs" from dropdown menu
- Expected: Active file is converted and copied.
- Platforms: Desktop only

**TC-07: Unauthenticated state blocks operations**
- Preconditions: Account NOT connected.
- Steps:
  1. Right-click a `.md` file > "Copy with Unmarkdown" > "Copy for Google Docs"
- Expected: Notice: "Connect your Unmarkdown account first."
- Platforms: Both

**TC-08: Non-markdown file excluded from context menu**
- Preconditions: A `.png` or `.pdf` file in vault.
- Steps:
  1. Right-click the non-markdown file
- Expected: "Copy with Unmarkdown" does NOT appear.
- Platforms: Both

**TC-09: Empty file handling**
- Preconditions: An empty `.md` file.
- Steps:
  1. Right-click > "Copy with Unmarkdown" > "Copy for Google Docs"
- Expected: Notice: "Nothing to convert. The file is empty."
- Platforms: Both

**TC-10: Large file handling**
- Preconditions: A `.md` file >100KB.
- Steps:
  1. Right-click > "Copy with Unmarkdown" > "Copy for Google Docs"
- Expected: Notice: "File too large. Maximum size is 100KB."
- Platforms: Both

**TC-11: Network offline**
- Preconditions: Disconnect from internet.
- Steps:
  1. Try any copy operation
- Expected: Notice: "Could not connect to Unmarkdown. Check your internet connection."
- Platforms: Both

## Publish

**TC-12: First-time publish**
- Preconditions: Account connected. A `.md` file with no `unmarkdown_id` in frontmatter.
- Steps:
  1. Open command palette > "Unmarkdown: Publish this note"
  2. Publish modal opens with title pre-filled
  3. Click "Publish"
- Expected: Frontmatter updated with `unmarkdown_id` and `unmarkdown_url`. URL copied to clipboard.
- Platforms: Both

**TC-13: Re-publish (existing document)**
- Preconditions: A `.md` file with `unmarkdown_id` in frontmatter.
- Steps:
  1. Open command palette > "Unmarkdown: Publish this note"
- Expected: No modal. Content updated. Notice: "Updated and published!"
- Platforms: Both

**TC-14: Publish via file context menu**
- Same as TC-12/TC-13 but triggered from file right-click.
- Platforms: Both

**TC-15: Unpublish note**
- Preconditions: A published note (has `unmarkdown_url`).
- Steps:
  1. Open command palette > "Unmarkdown: Unpublish this note"
- Expected: `unmarkdown_url` removed from frontmatter. `unmarkdown_id` remains.
- Platforms: Both

**TC-16: Open published page**
- Preconditions: A published note.
- Steps:
  1. Open command palette > "Unmarkdown: Open published page"
- Expected: Browser opens the published URL.
- Platforms: Both

**TC-17: Publish command hidden when not connected**
- Preconditions: Account not connected.
- Steps:
  1. Open command palette > type "Unmarkdown: Publish"
- Expected: Command does NOT appear.
- Platforms: Both

**TC-18: Publish command hidden on non-markdown file**
- Preconditions: A `.png` file is active.
- Steps:
  1. Open command palette > type "Unmarkdown: Publish"
- Expected: Command does NOT appear.
- Platforms: Both

**TC-19: Slug conflict**
- Preconditions: Publish two notes with the same slug.
- Expected: Notice: "URL slug already taken." Publish modal re-opens.
- Platforms: Both

## Sidebar Panel

**TC-20: Panel shows published notes**
- Preconditions: 3 notes published, 1 draft (has `unmarkdown_id` only).
- Steps:
  1. Open command palette > "Unmarkdown: Open published notes panel"
- Expected: Panel shows 4 notes with correct statuses.
- Platforms: Both

**TC-21: Panel click opens note**
- Click a note's filename in the panel.
- Expected: Note opens in editor.

**TC-22: Panel click opens published URL**
- Click URL link next to a published note.
- Expected: Browser opens published page.

**TC-23: Panel updates on frontmatter change**
- Publish a new note while panel is open.
- Expected: Panel automatically updates.

**TC-24: Panel shows "not connected" state**
- Preconditions: Account not connected.
- Expected: "Not connected" message with "Connect account" button.

## Pro Features

**TC-25: Template selection shows Pro templates** (Pro account)
**TC-26: Free user sees locked Pro templates** (Free account)
**TC-27: Batch publish folder** (Pro account)
**TC-28: Batch publish with mixed states** (Pro account)

## Settings

**TC-29: OAuth connect flow**
**TC-30: OAuth deny flow**
**TC-31: OAuth disconnect flow**
**TC-31b: Settings persist across restarts**
**TC-31c: Token refresh on expired access token**
**TC-31d: Re-auth prompt on expired refresh token**

## Edge Cases

**TC-32: Obsidian-specific syntax handling** (wikilinks, callouts, embeds, comments)
**TC-33: YAML frontmatter preserved** on publish
**TC-34: File renamed after publish** (frontmatter preserved)
**TC-35: Concurrent operations** (rapid-fire copies)
**TC-36: Plugin disable and re-enable** (settings preserved)

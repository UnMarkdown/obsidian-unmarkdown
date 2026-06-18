/**
 * Sidebar panel showing all published notes in the vault.
 * Scans metadataCache for notes with unmarkdown_id/unmarkdown_url.
 */

import { ItemView, TFile, type WorkspaceLeaf } from "obsidian";
import type UnmarkdownPlugin from "../main";
import { startOAuthFlow } from "../auth";

export const VIEW_TYPE_PUBLISHED = "unmarkdown-published-notes";

interface PublishedNote {
  file: TFile;
  id: string;
  url: string | null;
}

export class PublishedPanel extends ItemView {
  plugin: UnmarkdownPlugin;

  constructor(leaf: WorkspaceLeaf, plugin: UnmarkdownPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return VIEW_TYPE_PUBLISHED;
  }

  getDisplayText(): string {
    return "Published notes";
  }

  getIcon(): string {
    return "globe";
  }

  onOpen(): Promise<void> {
    this.render();
    // Refresh when metadata changes
    this.registerEvent(
      this.app.metadataCache.on("changed", () => {
        this.render();
      })
    );
    return Promise.resolve();
  }

  onClose(): Promise<void> {
    this.contentEl.empty();
    return Promise.resolve();
  }

  render(): void {
    const { contentEl } = this;
    contentEl.empty();

    if (!this.plugin.isAuthenticated()) {
      this.renderNotConnected(contentEl);
      return;
    }

    // Header
    const header = contentEl.createDiv({ cls: "nav-header" });
    const headerRow = header.createDiv({
      cls: "nav-buttons-container",
    });
    headerRow.createSpan({ text: "Published notes", cls: "nav-header-title" });
    const refreshBtn = headerRow.createEl("button", {
      cls: "clickable-icon nav-action-button",
      attr: { "aria-label": "Refresh" },
    });
    refreshBtn.createSpan({ text: "Refresh" });
    refreshBtn.addEventListener("click", () => this.render());

    // Account status
    const tier = this.plugin.settings.cachedTier || "free";
    const usage = this.plugin.settings.cachedUsage;
    const limit = this.plugin.settings.cachedLimit;
    const tierLabel = tier === "pro" ? "Pro" : "Free";
    if (limit > 0) {
      contentEl.createDiv({
        cls: "nav-folder-title",
        text: `${tierLabel} (${usage.toLocaleString()}/${limit.toLocaleString()} API calls)`,
      });
    }

    // Scan vault for published notes
    const notes = this.getPublishedNotes();

    if (notes.length === 0) {
      contentEl.createDiv({
        cls: "pane-empty",
        text: "No published notes yet. Use the command palette or right-click a note to publish.",
      });
      return;
    }

    // Render note list
    const list = contentEl.createDiv({ cls: "nav-folder-children" });
    for (const note of notes) {
      this.renderNoteItem(list, note);
    }
  }

  private renderNotConnected(containerEl: HTMLElement): void {
    const wrapper = containerEl.createDiv({ cls: "pane-empty" });
    wrapper.createDiv({ text: "Not connected" });
    wrapper.createDiv({
      text: "Connect your Unmarkdown account to see published notes.",
      cls: "setting-item-description",
    });

    const btn = wrapper.createEl("button", {
      text: "Connect account",
      cls: "mod-cta unmarkdown-connect-btn",
    });
    btn.addEventListener("click", () => {
      void startOAuthFlow(this.plugin);
    });
  }

  private renderNoteItem(containerEl: HTMLElement, note: PublishedNote): void {
    const item = containerEl.createDiv({ cls: "nav-file" });
    const titleRow = item.createDiv({ cls: "nav-file-title" });

    // Status dot
    titleRow.createSpan({
      cls: `unmarkdown-status-dot ${note.url ? "is-published" : "is-draft"}`,
    });

    // File name (clickable, opens in editor)
    const nameEl = titleRow.createSpan({
      text: note.file.basename,
      cls: "nav-file-title-content unmarkdown-clickable",
    });
    nameEl.addEventListener("click", () => {
      void this.app.workspace.openLinkText(note.file.path, "", false);
    });

    // Status label
    titleRow.createSpan({
      text: note.url ? " Published" : " Draft",
      cls: "nav-file-tag",
    });

    // URL row
    if (note.url) {
      const urlRow = item.createDiv({ cls: "nav-file-title" });
      const urlEl = urlRow.createEl("a", {
        text: note.url.replace("https://", ""),
        href: note.url,
        cls: "external-link unmarkdown-url",
      });
      urlEl.addEventListener("click", (e) => {
        e.preventDefault();
        window.open(note.url!);
      });
    }

    // Action buttons
    const actions = item.createDiv({ cls: "nav-file-title unmarkdown-actions" });

    if (note.url) {
      const updateBtn = actions.createEl("button", {
        text: "Update",
        cls: "clickable-icon unmarkdown-action-btn",
      });
      updateBtn.addEventListener("click", () => {
        void this.plugin.updatePublishedFile(note.file).then(() => {
          this.render();
        });
      });

      const unpubBtn = actions.createEl("button", {
        text: "Unpublish",
        cls: "clickable-icon unmarkdown-action-btn",
      });
      unpubBtn.addEventListener("click", () => {
        void this.plugin.unpublishFile(note.file).then(() => {
          this.render();
        });
      });
    }
  }

  private getPublishedNotes(): PublishedNote[] {
    const notes: PublishedNote[] = [];
    const files = this.app.vault.getMarkdownFiles();

    for (const file of files) {
      const cache = this.app.metadataCache.getFileCache(file);
      const fm = cache?.frontmatter;
      if (!fm) continue;

      const id: unknown = (fm as Record<string, unknown>)["unmarkdown_id"];
      if (typeof id !== "string") continue;

      const url: unknown = (fm as Record<string, unknown>)["unmarkdown_url"];
      notes.push({
        file,
        id,
        url: typeof url === "string" ? url : null,
      });
    }

    return notes.sort((a, b) => a.file.basename.localeCompare(b.file.basename));
  }
}

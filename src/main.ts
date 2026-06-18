/**
 * Unmarkdown plugin for Obsidian.
 * Copy notes as formatted Google Docs, Word, Slack, OneNote, Email, or Plain Text.
 * Publish notes to the web with 62 templates.
 */

import {
  Menu,
  Modal,
  Notice,
  Platform,
  Plugin,
  TFile,
  TFolder,
} from "obsidian";
import { UnmarkdownAPI } from "./api";
import { handleOAuthCallback } from "./auth";
import { registerCommands } from "./commands";
import { registerFileMenu, registerEditorMenu } from "./menus";
import { PublishModal, type PublishModalResult } from "./modals/publish-modal";
import { UnmarkdownSettingTab } from "./settings";
import {
  APIError,
  DEFAULT_SETTINGS,
  DESTINATION_LABELS,
  DESTINATIONS,
  type TemplateResponse,
  type UnmarkdownSettings,
} from "./types";
import { writeToClipboard, writeTextToClipboard } from "./utils/clipboard";
import {
  getUnmarkdownId,
  getUnmarkdownUrl,
  removeUnmarkdownUrl,
  setUnmarkdownFields,
} from "./utils/frontmatter";
import { preprocessObsidianMarkdown } from "./utils/preprocess";
import {
  PublishedPanel,
  VIEW_TYPE_PUBLISHED,
} from "./views/published-panel";

const USAGE_REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

/** Obsidian internal settings API (not part of the public type definitions). */
interface AppWithSettings {
  setting?: {
    open(): void;
    openTabById(id: string): void;
    activeTab?: { display?(): void };
  };
}

export default class UnmarkdownPlugin extends Plugin {
  settings: UnmarkdownSettings = DEFAULT_SETTINGS;
  api!: UnmarkdownAPI;
  private ribbonIconEl: HTMLElement | null = null;
  private statusBarEl: HTMLElement | null = null;
  private usageIntervalId: number | null = null;
  private cachedTemplates: TemplateResponse[] = [];

  onload(): void {
    void this.loadSettings().then(() => {
      this.api = new UnmarkdownAPI(this);

      // Register protocol handler for OAuth callback
      this.registerObsidianProtocolHandler(
        "unmarkdown-auth",
        (params) => {
          void handleOAuthCallback(this, params).then(() => {
            this.updateStatusBar();
            // Refresh settings tab if open
            const setting = (
              this.app as unknown as AppWithSettings
            ).setting;
            setting?.activeTab?.display?.();
          });
        }
      );

      // Register sidebar view
      this.registerView(VIEW_TYPE_PUBLISHED, (leaf) => {
        return new PublishedPanel(leaf, this);
      });

      // Register commands
      registerCommands(this);

      // Register context menus
      registerFileMenu(this);
      registerEditorMenu(this);

      // Add ribbon icon
      this.updateRibbonIcon();

      // Add status bar (desktop only)
      if (Platform.isDesktop) {
        this.statusBarEl = this.addStatusBarItem();
        this.updateStatusBar();
      }

      // Add settings tab
      this.addSettingTab(new UnmarkdownSettingTab(this.app, this));

      // Refresh account info on load if connected
      if (this.isAuthenticated()) {
        void this.refreshAccountInfo();
      }

      // Periodic usage refresh
      this.usageIntervalId = window.setInterval(() => {
        if (this.isAuthenticated()) {
          void this.refreshAccountInfo();
        }
      }, USAGE_REFRESH_INTERVAL);
      this.register(() => {
        if (this.usageIntervalId !== null) {
          window.clearInterval(this.usageIntervalId);
        }
      });
    });
  }

  onunload(): void {
    // Views are automatically cleaned up by Obsidian
  }

  // ---------------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------------

  async loadSettings(): Promise<void> {
    this.settings = Object.assign(
      {},
      DEFAULT_SETTINGS,
      (await this.loadData()) as Partial<UnmarkdownSettings>
    );
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  // ---------------------------------------------------------------------------
  // Auth helpers
  // ---------------------------------------------------------------------------

  isAuthenticated(): boolean {
    return !!this.settings.accessToken;
  }

  promptConnect(): void {
    new Notice(
      "Connect your Unmarkdown account first. Open settings > Unmarkdown."
    );
  }

  async refreshAccountInfo(): Promise<void> {
    try {
      const usage = await this.api.getUsage();
      this.settings.cachedUsage = usage.used;
      this.settings.cachedLimit = usage.limit;
      this.settings.cachedTier = usage.tier;
      if (usage.email) {
        this.settings.cachedEmail = usage.email;
      }
      this.settings.lastUsageFetch = Date.now();
      await this.saveSettings();
      this.updateStatusBar();
    } catch {
      // Silently fail on usage refresh
    }
  }

  // ---------------------------------------------------------------------------
  // Ribbon icon
  // ---------------------------------------------------------------------------

  updateRibbonIcon(): void {
    if (this.ribbonIconEl) {
      this.ribbonIconEl.remove();
      this.ribbonIconEl = null;
    }

    if (!this.settings.showRibbonIcon) return;

    this.ribbonIconEl = this.addRibbonIcon(
      "clipboard-copy",
      "Unmarkdown: quick convert",
      (evt) => {
        if (!this.isAuthenticated()) {
          this.promptConnect();
          return;
        }

        const menu = new Menu();
        for (const dest of DESTINATIONS) {
          menu.addItem((item) => {
            item
              .setTitle(dest.name)
              .setIcon(dest.icon)
              .onClick(() => {
                const file = this.app.workspace.getActiveFile();
                if (file && file.extension === "md") {
                  void this.copyFileForDestination(file, dest.id);
                } else {
                  new Notice("Open a Markdown file first.");
                }
              });
          });
        }
        menu.showAtMouseEvent(evt);
      }
    );
  }

  // ---------------------------------------------------------------------------
  // Status bar
  // ---------------------------------------------------------------------------

  updateStatusBar(): void {
    if (!this.statusBarEl) return;

    if (!this.settings.showStatusBar) {
      this.statusBarEl.setText("");
      return;
    }

    if (!this.isAuthenticated()) {
      this.statusBarEl.setText("Unmarkdown: not connected");
      this.statusBarEl.addClass("unmarkdown-status-clickable");
      this.statusBarEl.onclick = () => {
        const setting = (this.app as unknown as AppWithSettings).setting;
        setting?.open();
        setting?.openTabById(this.manifest.id);
      };
      return;
    }

    const tier = this.settings.cachedTier === "pro" ? "Pro" : "Free";
    const usage = this.settings.cachedUsage;
    const limit = this.settings.cachedLimit;
    if (limit > 0) {
      this.statusBarEl.setText(
        `Unmarkdown: ${tier} (${usage.toLocaleString()}/${limit.toLocaleString()})`
      );
    } else {
      this.statusBarEl.setText(`Unmarkdown: ${tier}`);
    }
    this.statusBarEl.removeClass("unmarkdown-status-clickable");
    this.statusBarEl.onclick = null;
  }

  // ---------------------------------------------------------------------------
  // Sidebar panel
  // ---------------------------------------------------------------------------

  async activatePublishedPanel(): Promise<void> {
    const existing =
      this.app.workspace.getLeavesOfType(VIEW_TYPE_PUBLISHED);
    if (existing.length > 0) {
      await this.app.workspace.revealLeaf(existing[0]!);
      return;
    }

    const leaf = this.app.workspace.getRightLeaf(false);
    if (leaf) {
      await leaf.setViewState({
        type: VIEW_TYPE_PUBLISHED,
        active: true,
      });
      await this.app.workspace.revealLeaf(leaf);
    }
  }

  // ---------------------------------------------------------------------------
  // Convert + Copy
  // ---------------------------------------------------------------------------

  async copyFileForDestination(
    file: TFile,
    destination: string
  ): Promise<void> {
    const content = await this.app.vault.read(file);
    await this.convertAndCopy(content, destination);
  }

  async convertAndCopy(
    rawMarkdown: string,
    destination: string
  ): Promise<void> {
    const markdown = preprocessObsidianMarkdown(rawMarkdown);

    if (!markdown.trim()) {
      new Notice("Nothing to convert. The file is empty.");
      return;
    }

    if (markdown.length > 100_000) {
      new Notice("File too large. Maximum size is 100kb.");
      return;
    }

    const label = DESTINATION_LABELS[destination] || destination;

    if (this.settings.notificationLevel === "always") {
      new Notice(`Converting for ${label}...`);
    }

    try {
      const result = await this.api.convert(
        markdown,
        destination,
        this.settings.defaultTemplate,
        "light"
      );

      if (destination === "slack" || destination === "plain-text") {
        await writeTextToClipboard(result.plain_text);
      } else {
        await writeToClipboard(result.html, markdown);
      }

      if (this.settings.notificationLevel === "always") {
        new Notice(`Copied for ${label}!`);
      }
    } catch (err) {
      this.handleApiError(err, "Conversion");
    }
  }

  // ---------------------------------------------------------------------------
  // Publish
  // ---------------------------------------------------------------------------

  async publishFile(file: TFile): Promise<void> {
    const existingId = getUnmarkdownId(this.app, file);
    const templates = await this.loadTemplates();
    const isPro = this.settings.cachedTier === "pro";

    // Pre-fill modal with current document settings if re-publishing
    let currentTemplate = this.settings.defaultTemplate;
    let currentTheme: "light" | "dark" = "light";
    let currentPageWidth: "standard" | "wide" | "full" = "standard";
    let currentSlug = slugify(file.basename);
    let currentVisibility = this.settings.defaultVisibility;

    let docExists = false;
    if (existingId) {
      try {
        const doc = await this.api.getDocument(existingId);
        currentTemplate = doc.template_id || currentTemplate;
        currentTheme = doc.theme_mode === "dark" ? "dark" : "light";
        currentPageWidth = (doc.page_width as "standard" | "wide" | "full") || "standard";
        currentSlug = doc.slug || currentSlug;
        currentVisibility = (doc.visibility as "link" | "public") || currentVisibility;
        docExists = true;
      } catch {
        // Document was deleted on Unmarkdown, clear stale frontmatter
        await this.app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => {
          delete fm["unmarkdown_id"];
          delete fm["unmarkdown_url"];
        });
      }
    }

    new PublishModal(
      this.app,
      {
        title: file.basename,
        slug: currentSlug,
        visibility: currentVisibility,
        templateId: currentTemplate,
        themeMode: currentTheme,
        pageWidth: currentPageWidth,
      },
      templates,
      isPro,
      (result: PublishModalResult) => {
        if (docExists && existingId) {
          void this.updateAndPublish(file, existingId, result);
        } else {
          void this.createAndPublish(file, result);
        }
      }
    ).open();
  }

  private async createAndPublish(
    file: TFile,
    modal: PublishModalResult
  ): Promise<void> {
    try {
      const content = await this.app.vault.read(file);
      const markdown = preprocessObsidianMarkdown(content);

      const doc = await this.api.createDocument({
        title: modal.title,
        content: markdown,
        template_id: modal.templateId,
        theme_mode: modal.themeMode,
      });

      const pub = await this.api.publishDocument(doc.id, {
        slug: modal.slug || undefined,
        visibility: modal.visibility,
        hide_badge: modal.hideBadge,
        page_width: modal.pageWidth,
      });

      await setUnmarkdownFields(this.app, file, doc.id, pub.published_url);
      await writeTextToClipboard(pub.published_url);
      new Notice("Published! URL copied to clipboard.");
    } catch (err) {
      if (err instanceof APIError && err.status === 409) {
        new Notice("URL slug already taken. Choose a different one.");
        await this.publishFile(file);
        return;
      }
      this.handleApiError(err, "Publish");
    }
  }

  private async updateAndPublish(
    file: TFile,
    docId: string,
    modal: PublishModalResult
  ): Promise<void> {
    try {
      const content = await this.app.vault.read(file);
      const markdown = preprocessObsidianMarkdown(content);

      await this.api.updateDocument(docId, {
        content: markdown,
        template_id: modal.templateId,
        theme_mode: modal.themeMode,
      });

      const pub = await this.api.publishDocument(docId, {
        slug: modal.slug || undefined,
        visibility: modal.visibility,
        hide_badge: modal.hideBadge,
        page_width: modal.pageWidth,
      });

      await setUnmarkdownFields(this.app, file, docId, pub.published_url);
      await writeTextToClipboard(pub.published_url);
      new Notice("Updated and published! URL copied to clipboard.");
    } catch (err) {
      // Document was deleted on Unmarkdown, re-create it
      if (err instanceof APIError && (err.status === 404 || err.status === 400)) {
        new Notice("Document not found on Unmarkdown. Creating a new one.");
        await this.app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => {
          delete fm["unmarkdown_id"];
          delete fm["unmarkdown_url"];
        });
        await this.createAndPublish(file, modal);
        return;
      }
      this.handleApiError(err, "Update");
    }
  }

  async updatePublishedFile(file: TFile): Promise<void> {
    const id = getUnmarkdownId(this.app, file);
    if (!id) {
      new Notice("This note has not been published yet.");
      return;
    }

    try {
      const content = await this.app.vault.read(file);
      const markdown = preprocessObsidianMarkdown(content);

      await this.api.updateDocument(id, { content: markdown });

      // If published, also re-publish
      const url = getUnmarkdownUrl(this.app, file);
      if (url) {
        await this.api.publishDocument(id);
      }

      new Notice("Published page updated!");
    } catch (err) {
      this.handleApiError(err, "Update");
    }
  }

  async unpublishFile(file: TFile): Promise<void> {
    const id = getUnmarkdownId(this.app, file);
    if (!id) return;

    try {
      await this.api.unpublishDocument(id);
      await removeUnmarkdownUrl(this.app, file);
      new Notice("Unpublished. The URL is no longer accessible.");
    } catch (err) {
      this.handleApiError(err, "Unpublish");
    }
  }

  // ---------------------------------------------------------------------------
  // Batch publish (Pro)
  // ---------------------------------------------------------------------------

  async batchPublishFolder(folder: TFolder): Promise<void> {
    const files = folder.children.filter(
      (c): c is TFile => c instanceof TFile && c.extension === "md"
    );

    if (files.length === 0) {
      new Notice("No Markdown files in this folder.");
      return;
    }

    // Confirmation
    const confirmed = await new Promise<boolean>((resolve) => {
      const modal = new ConfirmModal(
        this.app,
        `Publish ${files.length} notes?`,
        `This will create or update documents on Unmarkdown for all ${files.length} markdown files in "${folder.name}/".`,
        resolve
      );
      modal.open();
    });

    if (!confirmed) return;

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i]!;
      new Notice(`Publishing... ${i + 1}/${files.length}`);

      try {
        const existingId = getUnmarkdownId(this.app, file);
        const content = await this.app.vault.read(file);
        const markdown = preprocessObsidianMarkdown(content);

        if (existingId) {
          // Update and republish
          await this.api.updateDocument(existingId, { content: markdown });
          const pub = await this.api.publishDocument(existingId);
          await setUnmarkdownFields(
            this.app,
            file,
            existingId,
            pub.published_url
          );
        } else {
          // Create and publish
          const doc = await this.api.createDocument({
            title: file.basename,
            content: markdown,
            template_id: this.settings.defaultTemplate,
          });
          const pub = await this.api.publishDocument(doc.id, {
            visibility: this.settings.defaultVisibility,
          });
          await setUnmarkdownFields(
            this.app,
            file,
            doc.id,
            pub.published_url
          );
        }
        successCount++;
      } catch (err) {
        failCount++;
        console.error(
          `Failed to publish ${file.path}:`,
          err instanceof Error ? err.message : err
        );
      }
    }

    if (failCount === 0) {
      new Notice(`Published ${successCount} notes.`);
    } else {
      new Notice(
        `Published ${successCount} notes. ${failCount} failed (see console for details).`
      );
    }
  }

  // ---------------------------------------------------------------------------
  // Templates cache
  // ---------------------------------------------------------------------------

  private async loadTemplates(): Promise<TemplateResponse[]> {
    if (this.cachedTemplates.length > 0) return this.cachedTemplates;

    try {
      this.cachedTemplates = await this.api.listTemplates();
      return this.cachedTemplates;
    } catch {
      return [];
    }
  }

  // ---------------------------------------------------------------------------
  // Error handling
  // ---------------------------------------------------------------------------

  private handleApiError(err: unknown, operation: string): void {
    if (err instanceof APIError) {
      switch (err.status) {
        case 401:
          new Notice(
            "Session expired. Reconnect in settings > Unmarkdown."
          );
          break;
        case 403:
          if (err.message.includes("quota")) {
            new Notice(
              "Document limit reached. Upgrade to Pro for unlimited documents."
            );
          } else {
            new Notice("This feature requires Unmarkdown Pro.");
          }
          break;
        case 429:
          new Notice("Rate limit reached. Try again in a moment.");
          break;
        default:
          if (this.settings.notificationLevel !== "never") {
            new Notice(`${operation} failed: ${err.message}`);
          }
      }
    } else {
      if (this.settings.notificationLevel !== "never") {
        new Notice(
          "Could not connect to Unmarkdown. Check your internet connection."
        );
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100);
}

class ConfirmModal extends Modal {
  private title: string;
  private message: string;
  private resolve: (value: boolean) => void;

  constructor(
    app: import("obsidian").App,
    title: string,
    message: string,
    resolve: (value: boolean) => void
  ) {
    super(app);
    this.title = title;
    this.message = message;
    this.resolve = resolve;
  }

  onOpen(): void {
    this.contentEl.createEl("h3", { text: this.title });
    this.contentEl.createEl("p", { text: this.message });
    const btns = this.contentEl.createDiv({ cls: "modal-button-container" });
    btns.createEl("button", { text: "Cancel" }).addEventListener(
      "click",
      () => {
        this.close();
        this.resolve(false);
      }
    );
    btns
      .createEl("button", { text: "Publish", cls: "mod-cta" })
      .addEventListener("click", () => {
        this.close();
        this.resolve(true);
      });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

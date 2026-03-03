/**
 * Publish modal for setting title, slug, visibility, template, theme, and page width.
 */

import { Modal, Setting, type App } from "obsidian";
import type { TemplateResponse } from "../types";

export interface PublishModalResult {
  title: string;
  slug: string;
  visibility: "link" | "public";
  templateId: string;
  themeMode: "light" | "dark";
  pageWidth: "standard" | "wide" | "full";
  hideBadge: boolean;
}

export class PublishModal extends Modal {
  private result: PublishModalResult;
  private onSubmit: (result: PublishModalResult) => void;
  private templates: TemplateResponse[];
  private isPro: boolean;

  constructor(
    app: App,
    defaults: {
      title: string;
      slug: string;
      visibility: "link" | "public";
      templateId: string;
      themeMode: "light" | "dark";
      pageWidth: "standard" | "wide" | "full";
    },
    templates: TemplateResponse[],
    isPro: boolean,
    onSubmit: (result: PublishModalResult) => void
  ) {
    super(app);
    this.result = {
      title: defaults.title,
      slug: defaults.slug,
      visibility: defaults.visibility,
      templateId: defaults.templateId,
      themeMode: defaults.themeMode,
      pageWidth: defaults.pageWidth,
      hideBadge: false,
    };
    this.templates = templates;
    this.isPro = isPro;
    this.onSubmit = onSubmit;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();

    contentEl.createEl("h2", { text: "Publish note" });

    new Setting(contentEl).setName("Title").addText((text) => {
      text.setValue(this.result.title).onChange((value) => {
        this.result.title = value;
      });
    });

    new Setting(contentEl).setName("URL slug").addText((text) => {
      text
        .setPlaceholder("Auto-generated")
        .setValue(this.result.slug)
        .onChange((value) => {
          this.result.slug = value;
        });
    });

    new Setting(contentEl).setName("Visibility").addDropdown((dropdown) => {
      dropdown.addOption("link", "Anyone with link");
      if (this.isPro) {
        dropdown.addOption("public", "Public");
      }
      dropdown.setValue(this.result.visibility);
      dropdown.onChange((value) => {
        this.result.visibility = value as "link" | "public";
      });
    });

    // Template dropdown with category grouping
    new Setting(contentEl).setName("Template").addDropdown((dropdown) => {
      if (this.templates.length === 0) {
        dropdown.addOption("swiss", "Swiss (default)");
      } else {
        // Group templates by category
        const grouped = new Map<string, TemplateResponse[]>();
        for (const t of this.templates) {
          const cat = t.category || "Other";
          if (!grouped.has(cat)) grouped.set(cat, []);
          grouped.get(cat)!.push(t);
        }

        // Build optgroups
        const selectEl = dropdown.selectEl;
        selectEl.empty();
        for (const [category, temps] of grouped) {
          const label = category.charAt(0).toUpperCase() + category.slice(1);
          const optgroup = selectEl.createEl("optgroup", {
            attr: { label },
          });
          for (const t of temps) {
            const label =
              this.isPro || !t.is_pro ? t.name : `${t.name} (Pro)`;
            const option = optgroup.createEl("option", {
              text: label,
              attr: { value: t.id },
            });
            if (!this.isPro && t.is_pro) {
              option.disabled = true;
            }
          }
        }
      }
      dropdown.setValue(this.result.templateId);
      dropdown.onChange((value) => {
        this.result.templateId = value;
      });
    });

    // Theme mode
    new Setting(contentEl).setName("Theme").addDropdown((dropdown) => {
      dropdown.addOption("light", "Light");
      dropdown.addOption("dark", "Dark");
      dropdown.setValue(this.result.themeMode);
      dropdown.onChange((value) => {
        this.result.themeMode = value as "light" | "dark";
      });
    });

    // Page width
    new Setting(contentEl).setName("Page width").addDropdown((dropdown) => {
      dropdown.addOption("standard", "Standard");
      dropdown.addOption("wide", "Wide");
      dropdown.addOption("full", "Full");
      dropdown.setValue(this.result.pageWidth);
      dropdown.onChange((value) => {
        this.result.pageWidth = value as "standard" | "wide" | "full";
      });
    });

    if (this.isPro) {
      new Setting(contentEl)
        .setName("Hide Unmarkdown badge")
        .addToggle((toggle) => {
          toggle.setValue(this.result.hideBadge).onChange((value) => {
            this.result.hideBadge = value;
          });
        });
    }

    // Browse templates link
    new Setting(contentEl).addButton((btn) => {
      btn.setButtonText("Browse templates").onClick(() => {
        window.open("https://unmarkdown.com/templates");
      });
    });

    // Action buttons
    const buttonContainer = contentEl.createDiv({
      cls: "modal-button-container",
    });

    buttonContainer.createEl("button", { text: "Cancel" }).addEventListener(
      "click",
      () => {
        this.close();
      }
    );

    const publishBtn = buttonContainer.createEl("button", {
      text: "Publish",
      cls: "mod-cta",
    });
    publishBtn.addEventListener("click", () => {
      this.close();
      this.onSubmit(this.result);
    });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

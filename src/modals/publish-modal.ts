/**
 * Publish modal for setting title, slug, visibility, and template.
 */

import { Modal, Setting, type App } from "obsidian";
import type { TemplateResponse } from "../types";

export interface PublishModalResult {
  title: string;
  slug: string;
  visibility: "link" | "public";
  templateId: string;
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
        .setPlaceholder("auto-generated")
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

    new Setting(contentEl).setName("Template").addDropdown((dropdown) => {
      if (this.templates.length === 0) {
        dropdown.addOption("swiss", "Swiss (default)");
      } else {
        for (const t of this.templates) {
          const label = this.isPro || !t.is_pro ? t.name : `${t.name} (Pro)`;
          dropdown.addOption(t.id, label);
          if (!this.isPro && t.is_pro) {
            // Disable pro options for free users
            const optionEl = dropdown.selectEl.querySelector(
              `option[value="${t.id}"]`
            ) as HTMLOptionElement | null;
            if (optionEl) {
              optionEl.disabled = true;
            }
          }
        }
      }
      dropdown.setValue(this.result.templateId);
      dropdown.onChange((value) => {
        this.result.templateId = value;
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

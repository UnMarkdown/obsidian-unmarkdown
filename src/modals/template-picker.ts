/**
 * Fuzzy suggest modal for template selection (Pro feature).
 */

import { FuzzySuggestModal, type App } from "obsidian";
import type { TemplateResponse } from "../types";

export class TemplatePicker extends FuzzySuggestModal<TemplateResponse> {
  private templates: TemplateResponse[];
  private onChoose: (template: TemplateResponse) => void;
  private isPro: boolean;

  constructor(
    app: App,
    templates: TemplateResponse[],
    isPro: boolean,
    onChoose: (template: TemplateResponse) => void
  ) {
    super(app);
    this.templates = templates;
    this.isPro = isPro;
    this.onChoose = onChoose;
    this.setPlaceholder("Choose a template...");
  }

  getItems(): TemplateResponse[] {
    return this.templates;
  }

  getItemText(item: TemplateResponse): string {
    if (!this.isPro && item.is_pro) {
      return `${item.name} (Pro) - ${item.category}`;
    }
    return `${item.name} - ${item.category}`;
  }

  onChooseItem(item: TemplateResponse): void {
    this.onChoose(item);
  }
}

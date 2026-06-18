/**
 * Plugin settings tab with OAuth connect/disconnect, defaults, and advanced options.
 */

import { PluginSettingTab, Setting, type App } from "obsidian";
import type UnmarkdownPlugin from "./main";
import { startOAuthFlow, disconnectAccount } from "./auth";
import { DESTINATIONS } from "./types";

export class UnmarkdownSettingTab extends PluginSettingTab {
  plugin: UnmarkdownPlugin;

  constructor(app: App, plugin: UnmarkdownPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    // Account section (no heading per Obsidian guidelines)
    this.renderAccountSection(containerEl);

    // Defaults section
    new Setting(containerEl).setName("Defaults").setHeading();
    this.renderDefaultsSection(containerEl);

    // Advanced section
    new Setting(containerEl).setName("Advanced").setHeading();
    this.renderAdvancedSection(containerEl);
  }

  private renderAccountSection(containerEl: HTMLElement): void {
    const isConnected = this.plugin.isAuthenticated();

    if (isConnected) {
      const email = this.plugin.settings.cachedEmail || "Unknown";
      const tier = this.plugin.settings.cachedTier || "free";
      const tierLabel = tier === "pro" ? "Pro" : "Free";

      new Setting(containerEl)
        .setName("Account")
        .setDesc(`Connected as ${email} (${tierLabel})`);

      const usage = this.plugin.settings.cachedUsage;
      const limit = this.plugin.settings.cachedLimit;
      if (limit > 0) {
        new Setting(containerEl)
          .setName("Usage")
          .setDesc(`${usage.toLocaleString()}/${limit.toLocaleString()} API calls this month`);
      }

      new Setting(containerEl).addButton((btn) =>
        btn
          .setButtonText("Disconnect")
          .setDestructive()
          .onClick(async () => {
            await disconnectAccount(this.plugin);
            this.display();
          })
      );
    } else {
      new Setting(containerEl)
        .setName("Account")
        .setDesc("Not connected");

      new Setting(containerEl)
        .setDesc("Connect your Unmarkdown account to start converting and publishing notes.")
        .addButton((btn) =>
          btn
            .setButtonText("Connect account")
            .setCta()
            .onClick(async () => {
              await startOAuthFlow(this.plugin);
            })
        );
    }
  }

  private renderDefaultsSection(containerEl: HTMLElement): void {
    new Setting(containerEl)
      .setName("Default destination")
      .setDesc("Used by the ribbon icon quick action and default copy command.")
      .addDropdown((dropdown) => {
        for (const dest of DESTINATIONS) {
          dropdown.addOption(dest.id, dest.name.replace("Copy for ", "").replace("Copy as ", ""));
        }
        dropdown.setValue(this.plugin.settings.defaultDestination);
        dropdown.onChange(async (value) => {
          this.plugin.settings.defaultDestination = value;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName("Default template")
      .setDesc("Template used when publishing notes.")
      .addText((text) => {
        text
          .setPlaceholder("Swiss")
          .setValue(this.plugin.settings.defaultTemplate)
          .onChange(async (value) => {
            this.plugin.settings.defaultTemplate = value || "swiss";
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("Default visibility")
      .setDesc("Visibility for newly published notes.")
      .addDropdown((dropdown) => {
        dropdown.addOption("link", "Anyone with link");
        dropdown.addOption("public", "Public");
        dropdown.setValue(this.plugin.settings.defaultVisibility);
        dropdown.onChange(async (value) => {
          this.plugin.settings.defaultVisibility = value as "link" | "public";
          await this.plugin.saveSettings();
        });
      });
  }

  private renderAdvancedSection(containerEl: HTMLElement): void {
    new Setting(containerEl)
      .setName("Show ribbon icon")
      .setDesc("Show the Unmarkdown icon in the left sidebar ribbon.")
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.showRibbonIcon);
        toggle.onChange(async (value) => {
          this.plugin.settings.showRibbonIcon = value;
          await this.plugin.saveSettings();
          this.plugin.updateRibbonIcon();
        });
      });

    new Setting(containerEl)
      .setName("Show status bar")
      .setDesc("Show connection status and usage in the status bar (desktop only).")
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.showStatusBar);
        toggle.onChange(async (value) => {
          this.plugin.settings.showStatusBar = value;
          await this.plugin.saveSettings();
          this.plugin.updateStatusBar();
        });
      });

    new Setting(containerEl)
      .setName("Notifications")
      .setDesc("When to show conversion notifications.")
      .addDropdown((dropdown) => {
        dropdown.addOption("always", "Always");
        dropdown.addOption("errors", "Errors only");
        dropdown.addOption("never", "Never");
        dropdown.setValue(this.plugin.settings.notificationLevel);
        dropdown.onChange(async (value) => {
          this.plugin.settings.notificationLevel = value as
            | "always"
            | "errors"
            | "never";
          await this.plugin.saveSettings();
        });
      });
  }
}

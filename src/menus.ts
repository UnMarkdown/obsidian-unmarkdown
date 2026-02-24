/**
 * Context menu registrations for file-menu and editor-menu.
 */

import { Menu, Notice, TFile, TFolder, type MarkdownFileInfo } from "obsidian";
import type UnmarkdownPlugin from "./main";
import { DESTINATIONS } from "./types";

/**
 * Register the file-menu context menu (file explorer right-click).
 */
export function registerFileMenu(plugin: UnmarkdownPlugin): void {
  plugin.registerEvent(
    plugin.app.workspace.on("file-menu", (menu, file) => {
      if (file instanceof TFile && file.extension === "md") {
        addCopySubmenu(menu, plugin, async (dest) => {
          await plugin.copyFileForDestination(file, dest);
        });

        menu.addItem((item) => {
          item
            .setTitle("Publish to Unmarkdown")
            .setIcon("globe")
            .onClick(async () => {
              if (!plugin.isAuthenticated()) {
                new Notice(
                  "Connect your Unmarkdown account first. Open Settings > Unmarkdown."
                );
                return;
              }
              await plugin.publishFile(file);
            });
        });
      }

      if (file instanceof TFolder) {
        menu.addItem((item) => {
          item
            .setTitle("Publish folder to Unmarkdown")
            .setIcon("globe")
            .onClick(async () => {
              if (!plugin.isAuthenticated()) {
                new Notice(
                  "Connect your Unmarkdown account first. Open Settings > Unmarkdown."
                );
                return;
              }
              if (plugin.settings.cachedTier !== "pro") {
                new Notice(
                  "Batch publish requires Unmarkdown Pro."
                );
                return;
              }
              await plugin.batchPublishFolder(file);
            });
        });
      }
    })
  );
}

/**
 * Register the editor-menu context menu (right-click in editor).
 */
export function registerEditorMenu(plugin: UnmarkdownPlugin): void {
  plugin.registerEvent(
    plugin.app.workspace.on("editor-menu", (menu, editor, info) => {
      addCopySubmenu(menu, plugin, async (dest) => {
        const markdown = editor.getSelection() || editor.getValue();
        await plugin.convertAndCopy(markdown, dest);
      });

      menu.addItem((item) => {
        item
          .setTitle("Publish to Unmarkdown")
          .setIcon("globe")
          .onClick(async () => {
            if (!plugin.isAuthenticated()) {
              new Notice(
                "Connect your Unmarkdown account first. Open Settings > Unmarkdown."
              );
              return;
            }
            const file = getFileFromInfo(plugin, info);
            if (file) {
              await plugin.publishFile(file);
            }
          });
      });
    })
  );
}

function addCopySubmenu(
  menu: Menu,
  plugin: UnmarkdownPlugin,
  handler: (destination: string) => Promise<void>
): void {
  menu.addItem((item) => {
    item.setTitle("Copy with Unmarkdown").setIcon("clipboard-copy");
    const submenu = (item as unknown as { setSubmenu: () => Menu }).setSubmenu();

    for (const dest of DESTINATIONS) {
      submenu.addItem((sub) => {
        sub
          .setTitle(dest.name)
          .setIcon(dest.icon)
          .onClick(async () => {
            if (!plugin.isAuthenticated()) {
              new Notice(
                "Connect your Unmarkdown account first. Open Settings > Unmarkdown."
              );
              return;
            }
            await handler(dest.id);
          });
      });
    }
  });
}

function getFileFromInfo(
  plugin: UnmarkdownPlugin,
  info: MarkdownFileInfo
): TFile | null {
  if ("file" in info && info.file instanceof TFile) {
    return info.file;
  }
  const activeFile = plugin.app.workspace.getActiveFile();
  return activeFile && activeFile.extension === "md" ? activeFile : null;
}

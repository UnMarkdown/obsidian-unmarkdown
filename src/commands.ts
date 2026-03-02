/**
 * Command palette command registrations.
 */

import type UnmarkdownPlugin from "./main";
import { DESTINATIONS } from "./types";
import { getUnmarkdownId, getUnmarkdownUrl } from "./utils/frontmatter";

/**
 * Register all command palette commands.
 */
export function registerCommands(plugin: UnmarkdownPlugin): void {
  // Copy for each destination
  for (const dest of DESTINATIONS) {
    plugin.addCommand({
      id: `copy-for-${dest.id}`,
      name: dest.name,
      editorCallback: (editor) => {
        if (!plugin.isAuthenticated()) {
          plugin.promptConnect();
          return;
        }
        const markdown = editor.getSelection() || editor.getValue();
        void plugin.convertAndCopy(markdown, dest.id);
      },
    });
  }

  // Copy with default destination
  plugin.addCommand({
    id: "copy-default",
    name: `Copy for default destination`,
    editorCallback: (editor) => {
      if (!plugin.isAuthenticated()) {
        plugin.promptConnect();
        return;
      }
      const markdown = editor.getSelection() || editor.getValue();
      void plugin.convertAndCopy(
        markdown,
        plugin.settings.defaultDestination
      );
    },
  });

  // Publish this note
  plugin.addCommand({
    id: "publish-note",
    name: "Publish this note",
    checkCallback: (checking) => {
      const file = plugin.app.workspace.getActiveFile();
      if (!file || file.extension !== "md" || !plugin.isAuthenticated()) {
        return false;
      }
      if (!checking) {
        void plugin.publishFile(file);
      }
      return true;
    },
  });

  // Update published note
  plugin.addCommand({
    id: "update-published-note",
    name: "Update published note",
    checkCallback: (checking) => {
      const file = plugin.app.workspace.getActiveFile();
      if (!file || file.extension !== "md" || !plugin.isAuthenticated()) {
        return false;
      }
      const id = getUnmarkdownId(plugin.app, file);
      if (!id) return false;
      if (!checking) {
        void plugin.updatePublishedFile(file);
      }
      return true;
    },
  });

  // Unpublish this note
  plugin.addCommand({
    id: "unpublish-note",
    name: "Unpublish this note",
    checkCallback: (checking) => {
      const file = plugin.app.workspace.getActiveFile();
      if (!file || file.extension !== "md" || !plugin.isAuthenticated()) {
        return false;
      }
      const url = getUnmarkdownUrl(plugin.app, file);
      if (!url) return false;
      if (!checking) {
        void plugin.unpublishFile(file);
      }
      return true;
    },
  });

  // Open published page
  plugin.addCommand({
    id: "open-published-page",
    name: "Open published page",
    checkCallback: (checking) => {
      const file = plugin.app.workspace.getActiveFile();
      if (!file || file.extension !== "md") return false;
      const url = getUnmarkdownUrl(plugin.app, file);
      if (!url) return false;
      if (!checking) {
        window.open(url);
      }
      return true;
    },
  });

  // Open published notes panel
  plugin.addCommand({
    id: "open-published-panel",
    name: "Open published notes panel",
    callback: () => {
      void plugin.activatePublishedPanel();
    },
  });

  // Batch publish folder (Pro)
  plugin.addCommand({
    id: "batch-publish-folder",
    name: "Publish all notes in this folder",
    checkCallback: (checking) => {
      if (!plugin.isAuthenticated()) return false;
      if (plugin.settings.cachedTier !== "pro") return false;
      const file = plugin.app.workspace.getActiveFile();
      if (!file) return false;
      if (!checking) {
        const folder = file.parent;
        if (folder) {
          void plugin.batchPublishFolder(folder);
        }
      }
      return true;
    },
  });
}

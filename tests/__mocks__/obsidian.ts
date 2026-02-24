// Mock for the obsidian module (not available outside the Obsidian app runtime)
export const requestUrl = vi.fn();
export const Notice = vi.fn();
export const Plugin = class {};
export const PluginSettingTab = class {};
export const Modal = class {};
export const FuzzySuggestModal = class {};
export const ItemView = class {};
export const TFile = class {};
export const TFolder = class {};
export const Menu = class {};
export const Setting = class {
  setName() { return this; }
  setDesc() { return this; }
  setHeading() { return this; }
  addText() { return this; }
  addDropdown() { return this; }
  addToggle() { return this; }
  addButton() { return this; }
};
export const Platform = { isDesktop: true };

import { vi } from "vitest";

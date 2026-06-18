/**
 * Frontmatter utilities for reading/writing unmarkdown_id and unmarkdown_url.
 * Uses Obsidian's processFrontMatter() for atomic writes.
 */

import type { App, TFile } from "obsidian";

/**
 * Read the unmarkdown_id from a file's frontmatter.
 * Returns null if not set.
 */
export function getUnmarkdownId(app: App, file: TFile): string | null {
  const cache = app.metadataCache.getFileCache(file);
  const fm = cache?.frontmatter;
  if (!fm) return null;
  const id: unknown = (fm as Record<string, unknown>)["unmarkdown_id"];
  return typeof id === "string" ? id : null;
}

/**
 * Read the unmarkdown_url from a file's frontmatter.
 * Returns null if not set.
 */
export function getUnmarkdownUrl(app: App, file: TFile): string | null {
  const cache = app.metadataCache.getFileCache(file);
  const fm = cache?.frontmatter;
  if (!fm) return null;
  const url: unknown = (fm as Record<string, unknown>)["unmarkdown_url"];
  return typeof url === "string" ? url : null;
}

/**
 * Write unmarkdown_id to a file's frontmatter.
 */
export async function setUnmarkdownId(
  app: App,
  file: TFile,
  id: string
): Promise<void> {
  await app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => {
    fm["unmarkdown_id"] = id;
  });
}

/**
 * Write unmarkdown_url to a file's frontmatter.
 */
export async function setUnmarkdownUrl(
  app: App,
  file: TFile,
  url: string
): Promise<void> {
  await app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => {
    fm["unmarkdown_url"] = url;
  });
}

/**
 * Remove unmarkdown_url from a file's frontmatter (keep unmarkdown_id).
 */
export async function removeUnmarkdownUrl(
  app: App,
  file: TFile
): Promise<void> {
  await app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => {
    delete fm["unmarkdown_url"];
  });
}

/**
 * Set both unmarkdown_id and unmarkdown_url atomically.
 */
export async function setUnmarkdownFields(
  app: App,
  file: TFile,
  id: string,
  url: string
): Promise<void> {
  await app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => {
    fm["unmarkdown_id"] = id;
    fm["unmarkdown_url"] = url;
  });
}

/**
 * Clipboard utilities for writing HTML + plain text.
 */

/**
 * Write HTML and plain text to the clipboard.
 * Uses ClipboardItem API for rich content (text/html + text/plain).
 * Falls back to writeText if ClipboardItem is not available.
 */
export async function writeToClipboard(
  html: string,
  plainText: string
): Promise<void> {
  if (
    typeof ClipboardItem !== "undefined" &&
    typeof navigator?.clipboard?.write === "function"
  ) {
    const item = new ClipboardItem({
      "text/html": new Blob([html], { type: "text/html" }),
      "text/plain": new Blob([plainText], { type: "text/plain" }),
    });
    await navigator.clipboard.write([item]);
  } else if (typeof navigator?.clipboard?.writeText === "function") {
    await navigator.clipboard.writeText(plainText);
  } else {
    throw new Error("Clipboard API not available");
  }
}

/**
 * Write plain text only to the clipboard.
 */
export async function writeTextToClipboard(text: string): Promise<void> {
  if (typeof navigator?.clipboard?.writeText === "function") {
    await navigator.clipboard.writeText(text);
  } else {
    throw new Error("Clipboard API not available");
  }
}

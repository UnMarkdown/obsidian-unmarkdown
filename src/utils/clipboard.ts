/**
 * Clipboard utilities for writing HTML + plain text.
 *
 * Uses the modern Clipboard API with ClipboardItem for rich text copying.
 * Wraps HTML in a white background container so dark mode email clients
 * don't show dark-on-dark text.
 */

/**
 * Write HTML and plain text to the clipboard.
 */
export async function writeToClipboard(
  html: string,
  plainText: string
): Promise<void> {
  // Wrap in a white background container for dark mode email clients
  const wrappedHtml = `<div style="background-color:#ffffff !important;color:#000000;padding:0;margin:0;">${html}</div>`;

  const htmlBlob = new Blob([wrappedHtml], { type: "text/html" });
  const textBlob = new Blob([plainText], { type: "text/plain" });

  await navigator.clipboard.write([
    new ClipboardItem({
      "text/html": htmlBlob,
      "text/plain": textBlob,
    }),
  ]);
}

/**
 * Write plain text only to the clipboard.
 */
export async function writeTextToClipboard(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}

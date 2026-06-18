/**
 * Clipboard utilities for writing HTML + plain text.
 *
 * navigator.clipboard.write() with ClipboardItem does not reliably write
 * text/html in Obsidian's Electron renderer process. Using contentEditable
 * + execCommand instead, with Obsidian's preferred DOM APIs throughout.
 */

/**
 * Write HTML and plain text to the clipboard.
 * The text/plain fallback is derived from the element's text content.
 */
export async function writeToClipboard(
  html: string,
  _plainText: string
): Promise<void> {
  const wrappedHtml = `<div style="background-color:#ffffff !important;color:#000000;padding:0;margin:0;">${html}</div>`;

  // Parse via DOMParser to avoid direct innerHTML assignment
  const parser = new DOMParser();
  const parsed = parser.parseFromString(wrappedHtml, "text/html");

  // Off-screen editable container using Obsidian's preferred DOM helpers
  const container = activeDocument.body.createDiv();
  container.contentEditable = "true";
  container.setCssStyles({
    position: "fixed",
    left: "-9999px",
    top: "0",
    opacity: "0",
    pointerEvents: "none",
  });

  // Import child nodes (not the body element itself — appending a <body> to a
  // <div> is invalid and silently dropped by browsers)
  for (const child of Array.from(parsed.body.childNodes)) {
    container.appendChild(activeDocument.importNode(child, true));
  }

  try {
    // Focus is required — without it execCommand copies from the active editor
    container.focus();
    const range = activeDocument.createRange();
    range.selectNodeContents(container);
    const sel = activeWindow.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    activeDocument.execCommand("copy");
    sel?.removeAllRanges();
  } finally {
    container.remove();
  }
}

/**
 * Write plain text only to the clipboard.
 */
export async function writeTextToClipboard(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}

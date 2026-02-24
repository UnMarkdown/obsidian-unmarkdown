/**
 * Clipboard utilities for writing HTML + plain text.
 *
 * Uses a temporary contentEditable div to copy rendered DOM content.
 * Wraps HTML in a white background container so dark mode email clients
 * don't show dark-on-dark text.
 */

/**
 * Write HTML and plain text to the clipboard.
 */
export async function writeToClipboard(
  html: string,
  _plainText: string
): Promise<void> {
  // Wrap in a white background container for dark mode email clients
  const wrappedHtml = `<div style="background-color:#ffffff !important;color:#000000;padding:0;margin:0;">${html}</div>`;

  const tempDiv = document.createElement("div");
  tempDiv.setAttribute("contenteditable", "true");
  tempDiv.style.position = "fixed";
  tempDiv.style.left = "-9999px";
  tempDiv.style.top = "-9999px";
  tempDiv.style.opacity = "0";
  tempDiv.innerHTML = wrappedHtml;
  document.body.appendChild(tempDiv);

  tempDiv.focus();
  const range = document.createRange();
  range.selectNodeContents(tempDiv);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);

  document.execCommand("copy");

  selection?.removeAllRanges();
  document.body.removeChild(tempDiv);
}

/**
 * Write plain text only to the clipboard.
 */
export async function writeTextToClipboard(text: string): Promise<void> {
  if (typeof navigator?.clipboard?.writeText === "function") {
    await navigator.clipboard.writeText(text);
  } else {
    const textarea = document.createElement("textarea");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }
}

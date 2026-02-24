/**
 * Pre-process Obsidian-specific markdown syntax before sending to the API.
 * Handles wikilinks, embeds, callouts, and comments.
 */

/**
 * Strip YAML frontmatter from markdown content.
 */
function stripFrontmatter(content: string): string {
  if (!content.startsWith("---")) return content;
  const endIndex = content.indexOf("\n---", 3);
  if (endIndex === -1) return content;
  return content.slice(endIndex + 4).trimStart();
}

/**
 * Convert [[wikilinks]] to plain text.
 * [[Page Name]] -> Page Name
 * [[Page Name|Display Text]] -> Display Text
 */
function convertWikilinks(content: string): string {
  return content.replace(/\[\[([^\]]+)\]\]/g, (_match, inner: string) => {
    const parts = inner.split("|");
    return parts.length > 1 ? parts[1]! : parts[0]!;
  });
}

/**
 * Remove ![[embeds]].
 * ![[filename.png]] -> (removed)
 * ![[note]] -> (removed)
 */
function removeEmbeds(content: string): string {
  return content.replace(/!\[\[([^\]]+)\]\]/g, "");
}

/**
 * Remove %%comments%%.
 * Can be multiline.
 */
function removeComments(content: string): string {
  return content.replace(/%%[\s\S]*?%%/g, "");
}

/**
 * Convert Obsidian callouts to standard blockquotes.
 * > [!note] Title -> > **Note:** Title
 * > Content -> > Content
 */
function convertCallouts(content: string): string {
  return content.replace(
    /^(>\s*)\[!(\w+)\]\s*(.*?)$/gm,
    (_match, prefix: string, type: string, title: string) => {
      const label = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
      if (title.trim()) {
        return `${prefix}**${label}:** ${title}`;
      }
      return `${prefix}**${label}**`;
    }
  );
}

/**
 * Apply all Obsidian-specific preprocessing to markdown content.
 */
export function preprocessObsidianMarkdown(content: string): string {
  let processed = stripFrontmatter(content);
  processed = removeComments(processed);
  processed = removeEmbeds(processed);
  processed = convertCallouts(processed);
  processed = convertWikilinks(processed);
  // Clean up excess blank lines from removals
  processed = processed.replace(/\n{3,}/g, "\n\n");
  return processed.trim();
}

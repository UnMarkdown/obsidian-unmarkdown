import { describe, it, expect } from "vitest";
import { preprocessObsidianMarkdown } from "../src/utils/preprocess";

describe("preprocessObsidianMarkdown", () => {
  it("strips YAML frontmatter", () => {
    const input = `---
title: Test
tags: [a, b]
---
# Hello World`;
    const result = preprocessObsidianMarkdown(input);
    expect(result).toBe("# Hello World");
    expect(result).not.toContain("title:");
  });

  it("converts [[wikilinks]] to plain text", () => {
    expect(preprocessObsidianMarkdown("See [[My Page]]")).toBe(
      "See My Page"
    );
  });

  it("converts [[wikilinks|Display Text]] to display text", () => {
    expect(preprocessObsidianMarkdown("See [[My Page|custom text]]")).toBe(
      "See custom text"
    );
  });

  it("removes ![[embeds]]", () => {
    expect(preprocessObsidianMarkdown("Before ![[image.png]] after")).toBe(
      "Before  after"
    );
  });

  it("removes %%comments%%", () => {
    expect(
      preprocessObsidianMarkdown("Before %%this is a comment%% after")
    ).toBe("Before  after");
  });

  it("removes multiline %%comments%%", () => {
    const input = `Before
%%
This is a
multiline comment
%%
After`;
    const result = preprocessObsidianMarkdown(input);
    expect(result).toContain("Before");
    expect(result).toContain("After");
    expect(result).not.toContain("multiline comment");
  });

  it("converts callouts to blockquotes", () => {
    const input = "> [!note] Important info";
    const result = preprocessObsidianMarkdown(input);
    expect(result).toBe("> **Note:** Important info");
  });

  it("converts callouts without title", () => {
    const input = "> [!warning]";
    const result = preprocessObsidianMarkdown(input);
    expect(result).toBe("> **Warning**");
  });

  it("handles empty content", () => {
    expect(preprocessObsidianMarkdown("")).toBe("");
  });

  it("handles content with only frontmatter", () => {
    const input = `---
title: Test
---`;
    const result = preprocessObsidianMarkdown(input);
    expect(result).toBe("");
  });

  it("handles content without frontmatter", () => {
    const input = "# Hello World\n\nSome content";
    expect(preprocessObsidianMarkdown(input)).toBe(input);
  });

  it("handles multiple wikilinks in one line", () => {
    const input = "See [[Page A]] and [[Page B|B page]]";
    expect(preprocessObsidianMarkdown(input)).toBe(
      "See Page A and B page"
    );
  });

  it("cleans up excess blank lines", () => {
    const input = "Before\n\n\n\n\nAfter";
    const result = preprocessObsidianMarkdown(input);
    expect(result).toBe("Before\n\nAfter");
  });

  it("preserves standard markdown", () => {
    const input = "# Title\n\n**bold** and *italic*\n\n- list item\n- another";
    const result = preprocessObsidianMarkdown(input);
    expect(result).toBe(input);
  });
});

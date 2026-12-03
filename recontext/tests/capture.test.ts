import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applySlashCompletion,
  highlightParts,
  linkify,
  parseCapture,
  rankSlugs,
  slashQueryAt,
  slugify,
  uniqueSlug,
} from "../lib/capture.ts";

describe("parseCapture", () => {
  it("splits a leading slug from the body", () => {
    assert.deepEqual(parseCapture("/website fix the footer links"), { slug: "website", body: "fix the footer links" });
  });

  it("lowercases the slug and keeps body newlines", () => {
    assert.deepEqual(parseCapture("  /ReConText first\r\nsecond  "), { slug: "recontext", body: "first\nsecond" });
  });

  it("accepts a slug with no body", () => {
    assert.deepEqual(parseCapture("/website"), { slug: "website", body: "" });
  });

  it("returns no slug for plain text or a bare slash", () => {
    assert.deepEqual(parseCapture("just an idea"), { slug: null, body: "just an idea" });
    assert.deepEqual(parseCapture("/ not a slug"), { slug: null, body: "/ not a slug" });
  });

  it("does not treat a path inside text as a slug", () => {
    assert.deepEqual(parseCapture("see /usr/bin"), { slug: null, body: "see /usr/bin" });
    assert.deepEqual(parseCapture("/usr/bin is odd"), { slug: null, body: "/usr/bin is odd" });
  });

  it("keeps dots, dashes and underscores in slugs", () => {
    assert.equal(parseCapture("/qtremors.github.io new header").slug, "qtremors.github.io");
    assert.equal(parseCapture("/tremors-music_2 x").slug, "tremors-music_2");
  });
});

describe("slugify", () => {
  it("normalises names", () => {
    assert.equal(slugify("My Cool Repo"), "my-cool-repo");
    assert.equal(slugify("  --Weird__Name!!  "), "weird__name");
    assert.equal(slugify("qtremors.github.io"), "qtremors.github.io");
  });

  it("returns empty for names with no usable characters", () => {
    assert.equal(slugify("!!!"), "");
  });
});

describe("uniqueSlug", () => {
  it("prefers the plain name, then owner-name, then a counter", () => {
    assert.equal(uniqueSlug("docs", "qtremors", new Set()), "docs");
    assert.equal(uniqueSlug("docs", "qtremors", new Set(["docs"])), "qtremors-docs");
    assert.equal(uniqueSlug("docs", "qtremors", new Set(["docs", "qtremors-docs"])), "qtremors-docs-2");
  });

  it("never returns a reserved slug", () => {
    assert.equal(uniqueSlug("inbox", "me", new Set()), "me-inbox");
    assert.equal(uniqueSlug("Settings", "me", new Set()), "me-settings");
  });
});

describe("slashQueryAt", () => {
  it("returns the partial token before the caret", () => {
    assert.equal(slashQueryAt("/arc", 4), "arc");
    assert.equal(slashQueryAt("/Arc rest", 3), "ar");
    assert.equal(slashQueryAt("/", 1), "");
  });

  it("returns null outside the leading token", () => {
    assert.equal(slashQueryAt("/arc rest", 6), null);
    assert.equal(slashQueryAt("plain", 3), null);
    assert.equal(slashQueryAt("/arc", 0), null);
  });
});

describe("applySlashCompletion", () => {
  it("replaces the token and keeps the rest of the text", () => {
    assert.deepEqual(applySlashCompletion("/ar fix it", "archer"), { text: "/archer fix it", caret: 8 });
    assert.deepEqual(applySlashCompletion("/ar", "archer"), { text: "/archer ", caret: 8 });
  });
});

describe("rankSlugs", () => {
  const projects = [
    { slug: "archer", name: "archer" },
    { slug: "arc-studio", name: "arc-studio" },
    { slug: "recontext", name: "ReConText" },
    { slug: "chasm", name: "chasm" },
  ];

  it("orders exact, prefix, substring and subsequence matches", () => {
    assert.deepEqual(rankSlugs(projects, "arc").map((p) => p.slug), ["archer", "arc-studio"]);
    assert.deepEqual(rankSlugs(projects, "context").map((p) => p.slug), ["recontext"]);
    assert.deepEqual(rankSlugs(projects, "csm").map((p) => p.slug), ["chasm"]);
  });

  it("returns the first items for an empty query", () => {
    assert.equal(rankSlugs(projects, "", 2).length, 2);
  });
});

describe("linkify", () => {
  it("splits links and text", () => {
    assert.deepEqual(linkify("see https://example.com/a, then"), [
      { kind: "text", value: "see " },
      { kind: "link", value: "https://example.com/a", href: "https://example.com/a" },
      { kind: "text", value: ", then" },
    ]);
  });

  it("keeps balanced parentheses and drops an unbalanced one", () => {
    const wiki = "https://en.wikipedia.org/wiki/Rust_(language)";
    assert.equal(linkify(`(${wiki})`)[1].value, wiki);
    assert.equal(linkify("(https://example.com)")[1].value, "https://example.com");
  });

  it("returns plain text when there is no link", () => {
    assert.deepEqual(linkify("no links"), [{ kind: "text", value: "no links" }]);
  });
});

describe("highlightParts", () => {
  it("marks every case-insensitive match of each word", () => {
    assert.deepEqual(highlightParts("Fix the Footer link footer", "footer"), [
      { text: "Fix the ", match: false },
      { text: "Footer", match: true },
      { text: " link ", match: false },
      { text: "footer", match: true },
    ]);
  });

  it("prefers the longer word when words overlap", () => {
    assert.deepEqual(highlightParts("footnote", "foot footnote"), [{ text: "footnote", match: true }]);
  });

  it("ignores one-letter words and treats regex characters literally", () => {
    assert.deepEqual(highlightParts("a (b) c", "a"), [{ text: "a (b) c", match: false }]);
    assert.deepEqual(highlightParts("use a.b now", "a.b"), [
      { text: "use ", match: false },
      { text: "a.b", match: true },
      { text: " now", match: false },
    ]);
  });
});

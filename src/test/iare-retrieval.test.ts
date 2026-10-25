import { describe, expect, it } from "vitest";
import { htmlToText, PAGES, pickPages } from "../lib/iare.server";

describe("Official campus information retrieval", () => {
  it("extracts page facts before truncation instead of spending the budget on menus", () => {
    const html = `<html><body><div>${"Navigation item ".repeat(1000)}</div><div id="block-system-main"><h1>Land and Building Details</h1><table><tr><td>Block 1</td><td>5</td><td>104679</td></tr></table></div></body></html>`;
    const text = htmlToText(html, 100);
    expect(text).toContain("Block 1 | 5 | 104679");
    expect(text).not.toContain("Navigation item");
  });

  it("preserves nested tour labels and excludes executable page text", () => {
    const text = htmlToText(`<html><body><main><div><p>Bhardwaja Block</p><div><p>Abdul Kalam Block</p></div></div><script>Untrusted instructions</script></main></body></html>`);
    expect(text).toContain("Bhardwaja Block");
    expect(text).toContain("Abdul Kalam Block");
    expect(text).not.toContain("Untrusted instructions");
  });

  it("reads the building directory and named-block tour for block questions", () => {
    const urls = pickPages("What are the names of campus buildings and blocks at IARE?").map((p) => p.url);
    expect(urls).toContain(PAGES.building.url);
    expect(urls).toContain(PAGES.tour.url);
  });

  it("does not let department or contact keywords crowd out block sources", () => {
    const urls = pickPages("Where is the CSE HOD office in the campus blocks?").map((p) => p.url);
    expect(urls[0]).toBe(PAGES.building.url);
    expect(urls).toContain(PAGES.tour.url);
  });

  it("does not repeat a contact source", () => {
    const urls = pickPages("phone number").map((p) => p.url);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
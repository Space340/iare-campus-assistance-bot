import { describe, expect, it } from "vitest";
import { htmlToText, PAGES, pickPages } from "../lib/iare.server";

describe("Official campus information retrieval", () => {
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
import { expect, it } from "vitest";
import { parseCsv } from "../src/csv";

it("parseCsv reads quoted fields, commas, quotes and line breaks inside quotes", () => {
  const text = 'a,b,c\r\n1,"x, y","say ""hi"""\n2,"two\nlines",\n\n';
  expect(parseCsv(text)).toEqual([
    { a: "1", b: "x, y", c: 'say "hi"' },
    { a: "2", b: "two\nlines", c: "" },
  ]);
});

it("parseCsv names the ragged row", () => {
  expect(() => parseCsv("a,b\n1,2\n3\n")).toThrow("CSV row 2 has 1 fields, expected 2");
});

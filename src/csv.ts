// A small CSV parser, already built for you. You don't need to change this file.
// It handles quoted fields, commas, quotes ("") and line breaks inside quotes, and \r\n endings.

/**
 * Parses CSV text with a header row into one object per data row, keyed by the header names.
 * Blank lines are skipped. A row with the wrong number of fields throws
 * `CSV row N has X fields, expected Y` (N counts data rows from 1).
 */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let i = 0;
  const endRow = () => {
    row.push(field);
    if (!(row.length === 1 && row[0] === "")) rows.push(row);
    row = [];
    field = "";
  };
  while (i < text.length) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 2;
        continue;
      }
      if (ch === '"') quoted = false;
      else field += ch;
      i++;
      continue;
    }
    if (ch === '"' && field === "") quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") endRow();
    else if (ch !== "\r") field += ch;
    i++;
  }
  if (quoted) throw new Error("CSV has a quoted field that never closes");
  endRow();

  const [header, ...data] = rows;
  if (!header) return [];
  return data.map((fields, index) => {
    if (fields.length !== header.length)
      throw new Error(
        `CSV row ${index + 1} has ${fields.length} fields, expected ${header.length}`,
      );
    return Object.fromEntries(header.map((name, k) => [name.trim(), fields[k] ?? ""]));
  });
}

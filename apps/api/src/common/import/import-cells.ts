// Cells of an uploaded spreadsheet as `tabular-file.ts` reads them. No dependency, so `domain/`
// code checking the rows may import it (AGENTS › Invariant 13).

/** A cell as read: its text, or a formula (reported by the caller, never computed). */
export interface ImportCell {
  text: string;
  formula: boolean;
}

/** A row of the sheet: its number in the sheet (1 holds the headers) and its cells, column A first. */
export interface ImportRow {
  row: number;
  cells: readonly ImportCell[];
}

/** Whether a row holds anything: text, or a formula (reported, never read). */
export function hasImportContent(cells: readonly ImportCell[]): boolean {
  return cells.some((cell) => cell.formula || cell.text.trim() !== '');
}

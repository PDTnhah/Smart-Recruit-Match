import { type Cell, ValueType, type Workbook as ExcelWorkbook, Workbook } from 'exceljs';
import { fromBuffer } from 'file-type';
import { Readable } from 'node:stream';
import { inflateRawSync } from 'node:zlib';
import { hasImportContent, type ImportCell, type ImportRow } from './import-cells.js';

export { hasImportContent, type ImportCell, type ImportRow } from './import-cells.js';

// Reading the rows of an uploaded spreadsheet, `.xlsx` or `.csv`, as text with exceljs: shared by
// the question import (US-4.13, CONTEXT D62) and the student roster import (US-1.14, CONTEXT D74).
// Only text leaves this file: a formula is flagged, never computed, and a CSV is read with every
// value kept as the string it is.

/** Why a file is refused as a whole before any row is checked. */
export type TabularFileError = 'UNSUPPORTED_TYPE' | 'UNREADABLE';

export class TabularFileReadError extends Error {
  constructor(readonly reason: TabularFileError) {
    super(`import file refused: ${reason}`);
  }
}

export interface TabularReadOptions {
  /** Sheet the rows are read from; the first sheet when a workbook has none of this name. */
  sheet: string;
  /** Rows below the header read at most, plus one: enough for the caller to refuse "too many". */
  maxDataRows: number;
}

/** An `.xlsx` unpacking to more than this is refused before exceljs reads it (zip bomb). */
const MAX_UNPACKED_BYTES = 20 * 1024 * 1024;

/** Columns read from a sheet: room for a few extra past every template's last one. */
const MAX_COLUMNS = 64;

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export const CSV_MIME = 'text/csv; charset=utf-8';

/**
 * The rows of the sheet that hold something, with their numbers. The type comes from the bytes,
 * never the name: an `.xlsx` workbook, or else UTF-8 text read as CSV (with or without BOM; `;` as
 * the separator when the header line has `;` and no `,`, as Excel writes CSV under a Vietnamese
 * locale). A file refused as a whole throws TabularFileReadError.
 */
export async function readTabularFile(buffer: Buffer, options: TabularReadOptions): Promise<ImportRow[]> {
  const detected = await fromBuffer(buffer);
  if (detected?.ext === 'xlsx') return readXlsx(buffer, options);
  if (detected !== undefined || !isUtf8Text(buffer)) throw new TabularFileReadError('UNSUPPORTED_TYPE');
  return readCsv(buffer, options);
}

async function readXlsx(buffer: Buffer, options: TabularReadOptions): Promise<ImportRow[]> {
  if (!zipUnpacksWithin(buffer, MAX_UNPACKED_BYTES)) throw new TabularFileReadError('UNREADABLE');
  const workbook = new Workbook();
  try {
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  } catch {
    throw new TabularFileReadError('UNREADABLE');
  }
  return rowsOf(workbook, options, (cell) => xlsxCell(cell));
}

async function readCsv(buffer: Buffer, options: TabularReadOptions): Promise<ImportRow[]> {
  const text = buffer.toString('utf8').replace(/^\uFEFF/, '');
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
  const workbook = new Workbook();
  try {
    await workbook.csv.read(Readable.from(Buffer.from(text, 'utf8')), {
      // Every value as the string it is: no number or date guessed.
      map: (value: unknown) => value,
      parserOptions: { delimiter },
    });
  } catch {
    throw new TabularFileReadError('UNREADABLE');
  }
  // A CSV holds no formula, but a value starting with `=` becomes one when the file is opened in a
  // spreadsheet again: refused like a formula (AC-4).
  return rowsOf(workbook, options, (cell) => {
    const value = typeof cell.value === 'string' ? cell.value : '';
    return value.trimStart().startsWith('=') ? { text: '', formula: true } : { text: value, formula: false };
  });
}

/**
 * Every row of the sheet holding something, wherever it is: a row far below the others is still
 * read. The first such row is the header, wherever it sits; reading stops one data row past the
 * limit, which is enough for the caller to refuse the file as too long.
 */
function rowsOf(workbook: ExcelWorkbook, options: TabularReadOptions, read: (cell: Cell) => ImportCell): ImportRow[] {
  const sheet = workbook.getWorksheet(options.sheet) ?? workbook.worksheets[0];
  if (!sheet) throw new TabularFileReadError('UNREADABLE');
  const lastColumn = Math.min(sheet.columnCount, MAX_COLUMNS);
  const rows: ImportRow[] = [];
  let dataRows = 0;
  sheet.eachRow((row, number) => {
    if (dataRows > options.maxDataRows) return;
    const cells = Array.from({ length: lastColumn }, (_, c) => read(row.getCell(c + 1)));
    if (!hasImportContent(cells)) return;
    rows.push({ row: number, cells });
    if (rows.length > 1) dataRows += 1;
  });
  return rows;
}

function xlsxCell(cell: Cell): ImportCell {
  if (cell.type === ValueType.Formula || cell.type === ValueType.Error) return { text: '', formula: true };
  const value = cell.value;
  if (value === null || value === undefined) return { text: '', formula: false };
  if (value instanceof Date) return { text: value.toISOString(), formula: false };
  if (typeof value === 'object') {
    if ('formula' in value || 'sharedFormula' in value || 'error' in value) return { text: '', formula: true };
    if ('richText' in value) return { text: textOf(value), formula: false };
    // A hyperlink: its text is a string or rich text.
    if ('text' in value) return { text: textOf(value.text), formula: false };
    return { text: '', formula: false };
  }
  return { text: String(value), formula: false };
}

/** The text of a string or of rich text (`{ richText: [{ text }] }`); empty for anything else. */
function textOf(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'richText' in value && Array.isArray(value.richText)) {
    return (value.richText as unknown[])
      .map((run) => (typeof run === 'object' && run !== null && 'text' in run ? textOf(run.text) : ''))
      .join('');
  }
  return '';
}

/** UTF-8 that decodes and holds no NUL: what a CSV is. */
function isUtf8Text(buffer: Buffer): boolean {
  if (buffer.includes(0)) return false;
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    return true;
  } catch {
    return false;
  }
}

/**
 * Whether a zip's entries unpack to at most `limit` bytes, counted by inflating each one up to
 * what is left of the limit: the sizes a zip declares cannot be trusted, and exceljs inflates an
 * entry whole before it compares them. False when the zip cannot be read, uses zip64 (a workbook
 * of a few hundred questions never needs it), a method other than stored and deflate, or points
 * several entries at the same bytes.
 */
export function zipUnpacksWithin(buffer: Buffer, limit: number): boolean {
  const END = 0x06054b50;
  const ENTRY = 0x02014b50;
  const LOCAL = 0x04034b50;
  const lowest = Math.max(0, buffer.length - 22 - 0xffff);
  for (let at = buffer.length - 22; at >= lowest; at -= 1) {
    if (buffer.readUInt32LE(at) !== END) continue;
    const entries = buffer.readUInt16LE(at + 10);
    let offset = buffer.readUInt32LE(at + 16);
    if (entries === 0xffff || offset === 0xffffffff) return false;
    let packed = 0;
    let unpacked = 0;
    for (let n = 0; n < entries; n += 1) {
      if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== ENTRY) return false;
      const method = buffer.readUInt16LE(offset + 10);
      const size = buffer.readUInt32LE(offset + 20);
      const local = buffer.readUInt32LE(offset + 42);
      if (local + 30 > buffer.length || buffer.readUInt32LE(local) !== LOCAL) return false;
      const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
      // Entries sharing their bytes would be inflated again and again.
      packed += size;
      if (start + size > buffer.length || packed > buffer.length) return false;
      if (method === 0) unpacked += size;
      else if (method === 8) {
        try {
          const data = buffer.subarray(start, start + size);
          unpacked += inflateRawSync(data, { maxOutputLength: limit - unpacked + 1 }).length;
        } catch {
          // A broken stream, or more than what is left of the limit (ERR_BUFFER_TOO_LARGE).
          return false;
        }
      } else return false;
      if (unpacked > limit) return false;
      offset += 46 + buffer.readUInt16LE(offset + 28) + buffer.readUInt16LE(offset + 30) + buffer.readUInt16LE(offset + 32);
    }
    return true;
  }
  return false;
}

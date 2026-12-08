import {
  type CellCoverage,
  MANUAL_QUESTION_IMPORT_MAX_ROWS,
  OPTION_LETTERS,
  QUESTION_IMPORT_COLUMNS,
  QUESTION_IMPORT_DIFFICULTY_LABELS,
  QUESTION_IMPORT_HEADERS,
  QUESTION_IMPORT_TYPE_LABELS,
  type QuestionImportFileError,
  type QuestionImportFormat,
  RUBRIC_MAX_CRITERIA,
  RUBRIC_MAX_POINTS,
} from '@srm/shared';
import { Workbook } from 'exceljs';
import {
  CSV_MIME,
  type ImportRow,
  readTabularFile,
  TabularFileReadError,
  XLSX_MIME,
} from '../../../common/import/tabular-file.js';

// The import file of questions added by hand (US-4.13 AC-3, AC-4, CONTEXT D62). Reading the rows
// is shared with the student roster (`common/import/tabular-file.ts`).

export { zipUnpacksWithin } from '../../../common/import/tabular-file.js';

/** Sheet the questions are read from; the first sheet when a file has none of this name. */
export const QUESTION_SHEET = 'Câu hỏi';

const GUIDE_SHEET = 'Hướng dẫn';

export const IMPORT_CONTENT_TYPES: Readonly<Record<QuestionImportFormat, string>> = {
  xlsx: XLSX_MIME,
  csv: CSV_MIME,
};

/** A file refused as a whole (AC-4): the service turns it into `400 QUESTION_IMPORT_FILE_INVALID`. */
export class ImportFileError extends Error {
  constructor(readonly reason: QuestionImportFileError) {
    super(`import file refused: ${reason}`);
  }
}

/** The rows of the questions sheet that hold something, with their numbers (AC-4, AC-5). */
export async function readQuestionFile(buffer: Buffer): Promise<ImportRow[]> {
  try {
    return await readTabularFile(buffer, { sheet: QUESTION_SHEET, maxDataRows: MANUAL_QUESTION_IMPORT_MAX_ROWS });
  } catch (error) {
    if (error instanceof TabularFileReadError) throw new ImportFileError(error.reason);
    throw error;
  }
}

/** AC-3: the template of a JD's bank, with the blueprint cells on the guide sheet of the `.xlsx`. */
export async function buildImportTemplate(format: QuestionImportFormat, cells: readonly CellCoverage[]): Promise<Buffer> {
  if (format === 'csv') {
    // UTF-8 with BOM, so a spreadsheet opens the Vietnamese headers right; commas between them.
    return Buffer.from(`\uFEFF${QUESTION_IMPORT_HEADERS.join(',')}\r\n`, 'utf8');
  }
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet(QUESTION_SHEET, { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.columns = QUESTION_IMPORT_HEADERS.map((header) => ({ header, width: columnWidth(header) }));
  sheet.getRow(1).font = { bold: true };
  const lists: [string, readonly string[]][] = [
    [QUESTION_IMPORT_COLUMNS.type, Object.values(QUESTION_IMPORT_TYPE_LABELS)],
    [QUESTION_IMPORT_COLUMNS.difficulty, Object.values(QUESTION_IMPORT_DIFFICULTY_LABELS)],
    [QUESTION_IMPORT_COLUMNS.correctOption, OPTION_LETTERS],
  ];
  for (const [header, values] of lists) {
    const column = QUESTION_IMPORT_HEADERS.indexOf(header) + 1;
    for (let r = 2; r <= MANUAL_QUESTION_IMPORT_MAX_ROWS + 1; r += 1) {
      sheet.getCell(r, column).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`"${values.join(',')}"`],
      };
    }
  }

  const guide = workbook.addWorksheet(GUIDE_SHEET);
  guide.columns = [{ width: 16 }, { width: 28 }, { width: 14 }, { width: 18 }, { width: 12 }, { width: 12 }];
  const lines = [
    'Mỗi dòng của sheet "Câu hỏi" là một câu. Không đổi tên cột; để trống các cột không dùng.',
    'Trắc nghiệm: Đề, Phương án A–D, Đáp án đúng (A, B, C hoặc D), Giải thích.',
    `Tự luận: Đề, Đáp án mẫu, Giải thích, từ 1 đến ${RUBRIC_MAX_CRITERIA} cặp Tiêu chí/Điểm (điểm nguyên 1–${RUBRIC_MAX_POINTS}).`,
    'Loại, Kỹ năng và Độ khó phải là một ô của ma trận đề dưới đây (phần A trắc nghiệm, phần B tự luận).',
    `Tối đa ${MANUAL_QUESTION_IMPORT_MAX_ROWS} câu một file, 5 MB. Không dùng công thức. CSV: UTF-8, phân cách bằng dấu phẩy.`,
  ];
  for (const line of lines) guide.addRow([line]);
  guide.addRow([]);
  const head = guide.addRow(['Loại', 'Kỹ năng', 'Độ khó', 'Đang có (dùng được)', 'Cần tối thiểu', 'Tối đa']);
  head.font = { bold: true };
  for (const cell of cells) {
    guide.addRow([
      QUESTION_IMPORT_TYPE_LABELS[cell.type],
      cell.skill,
      QUESTION_IMPORT_DIFFICULTY_LABELS[cell.difficulty],
      cell.usable,
      cell.min,
      cell.max,
    ]);
  }
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

function columnWidth(header: string): number {
  if (header === QUESTION_IMPORT_COLUMNS.stem || header === QUESTION_IMPORT_COLUMNS.explanation) return 48;
  if (header === QUESTION_IMPORT_COLUMNS.sampleAnswer || header.startsWith('Tiêu chí') || header.startsWith('Phương án')) {
    return 28;
  }
  return 14;
}

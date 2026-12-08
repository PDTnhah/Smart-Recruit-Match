import {
  STUDENT_ROSTER_COLUMNS,
  STUDENT_ROSTER_HEADERS,
  STUDENT_ROSTER_MAX_ROWS,
  STUDENT_ROSTER_SHEET,
  type StudentRosterFormat,
} from '@srm/shared';
import { Workbook } from 'exceljs';
import { CSV_MIME, XLSX_MIME } from '../../../common/import/tabular-file.js';

/** Byte-order mark: a spreadsheet then reads a CSV as UTF-8. */
const BOM = String.fromCharCode(0xfeff);

const GUIDE_SHEET = 'Hướng dẫn';

export interface RosterTemplateFile {
  buffer: Buffer;
  contentType: string;
  fileName: string;
}

/** US-1.14 AC-1: the roster template, `.xlsx` (with a guide sheet and one sample row) or `.csv`. */
export async function buildRosterTemplate(format: StudentRosterFormat): Promise<RosterTemplateFile> {
  if (format === 'csv') {
    // UTF-8 with BOM, so a spreadsheet opens the Vietnamese headers right; commas between them.
    return {
      buffer: Buffer.from(`${BOM}${STUDENT_ROSTER_HEADERS.join(',')}\r\n`, 'utf8'),
      contentType: CSV_MIME,
      fileName: 'mau-danh-sach-sinh-vien.csv',
    };
  }
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet(STUDENT_ROSTER_SHEET, { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.columns = STUDENT_ROSTER_HEADERS.map((header) => ({
    header,
    width: header === STUDENT_ROSTER_COLUMNS.fullName || header === STUDENT_ROSTER_COLUMNS.email ? 30 : 16,
  }));
  sheet.getRow(1).font = { bold: true };
  // Codes and cohorts as text, so a spreadsheet keeps their leading zeros.
  for (const header of [STUDENT_ROSTER_COLUMNS.studentCode, STUDENT_ROSTER_COLUMNS.cohort]) {
    sheet.getColumn(STUDENT_ROSTER_HEADERS.indexOf(header) + 1).numFmt = '@';
  }

  const guide = workbook.addWorksheet(GUIDE_SHEET);
  guide.columns = [{ width: 110 }];
  const lines = [
    `Mỗi dòng của sheet "${STUDENT_ROSTER_SHEET}" là một sinh viên. Không đổi tên cột; thứ tự cột không quan trọng.`,
    'Mã SV mới: hệ thống tạo tài khoản và gửi email kích hoạt tới địa chỉ ở cột Email.',
    'Mã SV đã có: cập nhật Họ tên, Ngành, Khóa, GPA; không gửi email. Email phải trùng email tài khoản của SV.',
    'GPA theo thang 4, ví dụ 3.25 hoặc 3,25. Không dùng công thức.',
    `Tối đa ${STUDENT_ROSTER_MAX_ROWS} sinh viên một file, 5 MB. CSV: UTF-8, phân cách bằng dấu phẩy hoặc chấm phẩy.`,
    'Có một dòng lỗi thì cả file không được ghi; sửa các dòng được báo rồi tải lên lại.',
  ];
  for (const line of lines) guide.addRow([line]);
  return {
    buffer: Buffer.from(await workbook.xlsx.writeBuffer()),
    contentType: XLSX_MIME,
    fileName: 'mau-danh-sach-sinh-vien.xlsx',
  };
}

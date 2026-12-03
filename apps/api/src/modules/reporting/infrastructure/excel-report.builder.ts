import { HR_REJECT_REASONS } from '@srm/shared';
import { type Row, Workbook, type Worksheet } from 'exceljs';
import { type CloseReport, type MetricValue, NO_SUMMARY_TEXT } from '../domain/close-report.js';
import { formatDateTime } from '../domain/report-format.js';

// The close report as an Excel workbook (US-6.5 AC-2, AC-3, ARCHITECTURE › Thư viện chính: exceljs).
// Numbers stay numbers, formatted by the cell, so the center can compute with them; times are text
// in Vietnam time. Only the overview says when the file was exported (AC-7).

export const EXCEL_SHEETS = {
  OVERVIEW: 'Tổng quan',
  METRICS: 'Chỉ số',
  JDS: 'Theo JD',
  STUDENTS: 'Theo sinh viên',
  REJECTIONS: 'Lý do từ chối',
} as const;

const PERCENT = '0.0%';
const WRAP = { wrapText: true, vertical: 'top' } as const;

function header(sheet: Worksheet, values: string[]): Row {
  const row = sheet.addRow(values);
  row.font = { bold: true };
  return row;
}

function widths(sheet: Worksheet, values: readonly number[]): void {
  values.forEach((width, index) => (sheet.getColumn(index + 1).width = width));
}

function section(sheet: Worksheet, title: string): void {
  if (sheet.rowCount > 0) sheet.addRow([]);
  sheet.addRow([title]).font = { bold: true, size: 12 };
}

/** The value cell of a metric, its numerator and denominator when it is a rate. */
function metricCells(value: MetricValue): { cells: (string | number | null)[]; numFmt?: string } {
  switch (value.kind) {
    case 'RATE':
      return { cells: [value.rate.numerator / value.rate.denominator, value.rate.numerator, value.rate.denominator], numFmt: PERCENT };
    case 'DECIMAL':
      return { cells: [value.value, null, null], numFmt: `0.${'0'.repeat(value.fractionDigits)}` };
    case 'DAYS':
      return { cells: [value.value, null, null], numFmt: '0.00' };
    case 'COUNT':
      return { cells: [value.value, null, null], numFmt: '0' };
    case 'MISSING':
      return { cells: [value.reason, null, null] };
  }
}

function overviewSheet(workbook: Workbook, report: CloseReport): void {
  const sheet = workbook.addWorksheet(EXCEL_SHEETS.OVERVIEW);
  const { overview } = report;
  sheet.addRow(['Báo cáo đóng đợt thực tập']).font = { bold: true, size: 14 };
  sheet.addRow(['Đợt', overview.campaignName]);
  sheet.addRow(['Trạng thái', overview.statusLabel]);
  sheet.addRow(['Thời điểm xuất', formatDateTime(overview.exportedAt)]);
  sheet.addRow(['Người xuất', overview.exportedBy]);

  section(sheet, 'Mốc thời gian');
  for (const milestone of overview.milestones) sheet.addRow([milestone.label, milestone.at ? formatDateTime(milestone.at) : '—']);

  section(sheet, 'Tham số của đợt');
  for (const parameter of overview.parameters) sheet.addRow([parameter.label, parameter.value]);

  section(sheet, 'Vòng phân bổ đã công bố');
  sheet.addRow(['Số vòng', overview.rounds.length]);
  header(sheet, ['Vòng', 'Công bố lúc', 'Phiên bản hệ thống', 'Model và prompt (snapshot của vòng, BR-17)']);
  for (const round of overview.rounds) {
    sheet.addRow([
      round.roundNo,
      formatDateTime(round.publishedAt),
      round.systemVersion,
      round.aiProvenance.map((item) => `${item.model} (${item.promptVersion})`).join('; ') || '—',
    ]);
  }

  section(sheet, 'Model và prompt đã dùng');
  header(sheet, ['Model', 'Prompt']);
  for (const item of overview.aiProvenance) sheet.addRow([item.model, item.promptVersion]);

  widths(sheet, [42, 36, 20, 60]);
}

function metricsSheet(workbook: Workbook, report: CloseReport): void {
  const sheet = workbook.addWorksheet(EXCEL_SHEETS.METRICS);
  header(sheet, ['Chỉ số', 'Giá trị', 'Tử số', 'Mẫu số', 'Định nghĩa']);
  for (const metric of report.metrics) {
    const { cells, numFmt } = metricCells(metric.value);
    const row = sheet.addRow([metric.label, ...cells, metric.definition]);
    if (numFmt) row.getCell(2).numFmt = numFmt;
    row.getCell(5).alignment = WRAP;
  }
  widths(sheet, [48, 16, 10, 10, 90]);
}

function jdsSheet(workbook: Workbook, report: CloseReport): void {
  const sheet = workbook.addWorksheet(EXCEL_SHEETS.JDS);
  header(sheet, ['Công ty', 'Vị trí', 'Chỉ tiêu', 'Số NV', 'Số đề cử', 'Số mời phỏng vấn', 'Số đạt', 'Số đã nhận', 'Tỷ lệ lấp đầy']);
  for (const jd of report.jds) {
    const row = sheet.addRow([
      jd.companyName,
      jd.title,
      jd.quota,
      jd.preferences,
      jd.nominated,
      jd.invited,
      jd.passed,
      jd.accepted,
      jd.fillRate ? jd.fillRate.numerator / jd.fillRate.denominator : '—',
    ]);
    row.getCell(9).numFmt = PERCENT;
  }
  widths(sheet, [32, 32, 12, 12, 12, 18, 12, 12, 14]);
}

function studentsSheet(workbook: Workbook, report: CloseReport): void {
  const sheet = workbook.addWorksheet(EXCEL_SHEETS.STUDENTS);
  header(sheet, ['MSSV', 'Họ tên', 'Ngành', 'Kết quả', 'JD đã nhận', 'Thứ tự NV của JD']);
  for (const student of report.students) {
    sheet.addRow([
      student.studentCode,
      student.fullName,
      student.major ?? '',
      student.result,
      student.jd ? `${student.jd.companyName} — ${student.jd.title}` : '',
      student.preferenceRank ?? '',
    ]);
  }
  widths(sheet, [14, 28, 24, 22, 44, 16]);
}

function rejectionsSheet(workbook: Workbook, report: CloseReport): void {
  const sheet = workbook.addWorksheet(EXCEL_SHEETS.REJECTIONS);
  const { rejections } = report;
  sheet.addRow(['Số lượt từ chối theo lý do']).font = { bold: true, size: 12 };
  header(sheet, ['Lý do', 'Mã', 'Số lượt']);
  for (const reason of rejections.byReason) sheet.addRow([reason.label, reason.reasonCode, reason.count]);
  sheet.addRow(['Tổng', '', rejections.total]).font = { bold: true };

  section(sheet, 'Số lượt từ chối theo JD');
  const labels = rejections.byReason.map((reason) => reason.label);
  header(sheet, ['Công ty', 'Vị trí', ...labels, 'Tổng']);
  for (const jd of rejections.byJd) {
    sheet.addRow([jd.companyName, jd.title, ...HR_REJECT_REASONS.map((reason) => jd.counts[reason]), jd.total]);
  }

  section(sheet, 'Tổng hợp lý do (do AI viết, chỉ là văn bản; số đếm ở trên do hệ thống tính)');
  const summary = sheet.addRow([rejections.summary?.text ?? NO_SUMMARY_TEXT]);
  sheet.mergeCells(summary.number, 1, summary.number, 6);
  summary.getCell(1).alignment = WRAP;
  summary.height = rejections.summary ? Math.min(400, 15 * Math.ceil(rejections.summary.text.length / 120)) : 15;
  if (rejections.summary) {
    sheet.addRow(['Model', rejections.summary.model]);
    sheet.addRow(['Prompt', rejections.summary.promptVersion]);
  }
  widths(sheet, [32, 32, 18, 18, 18, 18, 18]);
}

/** AC-2: the five sheets, in order. */
export async function buildExcelReport(report: CloseReport): Promise<Buffer> {
  const workbook = new Workbook();
  workbook.creator = 'Smart Recruit Match';
  workbook.created = report.overview.exportedAt;
  workbook.modified = report.overview.exportedAt;
  overviewSheet(workbook, report);
  metricsSheet(workbook, report);
  jdsSheet(workbook, report);
  studentsSheet(workbook, report);
  rejectionsSheet(workbook, report);
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

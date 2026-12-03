import { HR_REJECT_REASONS } from '@srm/shared';
import PdfPrinter from 'pdfmake';
import vfs from 'pdfmake/build/vfs_fonts';
import type { Content, TableCell, TDocumentDefinitions, TFontDictionary } from 'pdfmake/interfaces';
import { type CloseReport, type MetricValue, NO_SUMMARY_TEXT } from '../domain/close-report.js';
import { formatDateTime, formatDecimal, formatRate } from '../domain/report-format.js';

// The close report as a PDF (US-6.5 AC-5, ARCHITECTURE › Thư viện chính: pdfmake 0.2, CONTEXT D71):
// overview, metrics, by JD and HR's rejection reasons. The list of students is in the Excel file
// only. Roboto, as pdfmake ships it, is embedded: it has every Vietnamese glyph.

/** The embedded font files, by pdfmake style; tests check their glyphs (AC-5). */
export const REPORT_FONT_FILES = {
  normal: Buffer.from(vfs['Roboto-Regular.ttf']!, 'base64'),
  bold: Buffer.from(vfs['Roboto-Medium.ttf']!, 'base64'),
  italics: Buffer.from(vfs['Roboto-Italic.ttf']!, 'base64'),
  bolditalics: Buffer.from(vfs['Roboto-MediumItalic.ttf']!, 'base64'),
} as const;

const FONTS: TFontDictionary = { Roboto: REPORT_FONT_FILES };

const printer = new PdfPrinter(FONTS);

function metricText(value: MetricValue): string {
  switch (value.kind) {
    case 'RATE':
      return `${formatRate(value.rate)} (${value.rate.numerator}/${value.rate.denominator})`;
    case 'DECIMAL':
      return formatDecimal(value.value, value.fractionDigits);
    case 'DAYS':
      return `${formatDecimal(value.value, 2)} ngày`;
    case 'COUNT':
      return String(value.value);
    case 'MISSING':
      return value.reason;
  }
}

const head = (labels: string[]): TableCell[] => labels.map((text) => ({ text, style: 'tableHeader' }));

function table(widths: (string | number)[], header: string[], rows: TableCell[][]): Content {
  return {
    table: { headerRows: 1, widths, body: [head(header), ...rows] },
    layout: 'lightHorizontalLines',
    margin: [0, 4, 0, 12],
  };
}

function definition(report: CloseReport): TDocumentDefinitions {
  const { overview, rejections } = report;
  const reasonLabels = rejections.byReason.map((reason) => reason.label);
  return {
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [36, 36, 36, 40],
    info: { title: `Báo cáo đóng đợt — ${overview.campaignName}`, creator: 'Smart Recruit Match' },
    defaultStyle: { font: 'Roboto', fontSize: 9 },
    styles: {
      title: { fontSize: 16, bold: true, margin: [0, 0, 0, 4] },
      heading: { fontSize: 12, bold: true, margin: [0, 10, 0, 2] },
      tableHeader: { bold: true },
      note: { italics: true, color: '#555555' },
    },
    footer: (page, pages) => ({ text: `${page}/${pages}`, alignment: 'right', margin: [0, 10, 36, 0], fontSize: 8 }),
    content: [
      { text: 'Báo cáo đóng đợt thực tập', style: 'title' },
      { text: overview.campaignName, fontSize: 12, bold: true },
      {
        text: `${overview.statusLabel} · Xuất lúc ${formatDateTime(overview.exportedAt)} · Người xuất: ${overview.exportedBy}`,
        style: 'note',
        margin: [0, 2, 0, 6],
      },

      { text: 'Tổng quan', style: 'heading' },
      {
        columns: [
          table(['*', 'auto'], ['Mốc thời gian', ''], overview.milestones.map((m) => [m.label, m.at ? formatDateTime(m.at) : '—'])),
          table(['*', 'auto'], ['Tham số của đợt', 'Giá trị'], overview.parameters.map((p) => [p.label, String(p.value)])),
        ],
        columnGap: 24,
      },
      table(
        ['auto', 'auto', 'auto', '*'],
        ['Vòng', 'Công bố lúc', 'Phiên bản hệ thống', 'Model và prompt (snapshot của vòng)'],
        overview.rounds.map((round) => [
          String(round.roundNo),
          formatDateTime(round.publishedAt),
          round.systemVersion,
          round.aiProvenance.map((item) => `${item.model} (${item.promptVersion})`).join('; ') || '—',
        ]),
      ),

      { text: 'Chỉ số', style: 'heading' },
      table(['auto', 'auto', '*'], ['Chỉ số', 'Giá trị', 'Định nghĩa'], report.metrics.map((m) => [m.label, metricText(m.value), m.definition])),

      { text: 'Theo JD', style: 'heading', pageBreak: 'before' },
      table(
        ['*', '*', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto'],
        ['Công ty', 'Vị trí', 'Chỉ tiêu', 'Số NV', 'Số đề cử', 'Mời PV', 'Đạt', 'Đã nhận', 'Lấp đầy'],
        report.jds.map((jd) => [
          jd.companyName,
          jd.title,
          String(jd.quota),
          String(jd.preferences),
          String(jd.nominated),
          String(jd.invited),
          String(jd.passed),
          String(jd.accepted),
          jd.fillRate ? formatRate(jd.fillRate) : '—',
        ]),
      ),

      { text: 'Lý do từ chối', style: 'heading' },
      table(
        ['*', 'auto'],
        ['Lý do', 'Số lượt'],
        [...rejections.byReason.map((r) => [r.label, String(r.count)]), [{ text: 'Tổng', bold: true }, { text: String(rejections.total), bold: true }]],
      ),
      ...(rejections.byJd.length > 0
        ? [
            table(
              ['*', '*', ...reasonLabels.map(() => 'auto'), 'auto'],
              ['Công ty', 'Vị trí', ...reasonLabels, 'Tổng'],
              rejections.byJd.map((jd) => [jd.companyName, jd.title, ...HR_REJECT_REASONS.map((r) => String(jd.counts[r])), String(jd.total)]),
            ),
          ]
        : []),
      { text: 'Tổng hợp lý do', bold: true, margin: [0, 4, 0, 2] },
      { text: rejections.summary?.text ?? NO_SUMMARY_TEXT },
      rejections.summary
        ? {
            text: `Do AI viết (model ${rejections.summary.model}, prompt ${rejections.summary.promptVersion}); số đếm ở trên do hệ thống tính.`,
            style: 'note',
            margin: [0, 2, 0, 0],
          }
        : { text: '' },
    ],
  };
}

/** AC-5: renders the report; resolves with the whole file. */
export function buildPdfReport(report: CloseReport): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const document = printer.createPdfKitDocument(definition(report));
    const chunks: Buffer[] = [];
    document.on('data', (chunk: Buffer) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);
    document.end();
  });
}

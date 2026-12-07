import { Workbook } from 'exceljs';
import { readTabularFile } from '../tabular-file.js';

describe('readTabularFile', () => {
  it('counts the data rows from the first row holding something, wherever the header sits', async () => {
    const workbook = new Workbook();
    const sheet = workbook.addWorksheet('Sheet');
    // Row 1 left blank: the header is on row 2, then three data rows.
    sheet.getRow(2).values = ['Mã SV'];
    for (const row of [3, 4, 5]) sheet.getRow(row).values = [`SV${row}`];
    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());

    const rows = await readTabularFile(buffer, { sheet: 'Sheet', maxDataRows: 2 });

    // Header plus one data row past the limit, so the caller can refuse the file as too long.
    expect(rows.map((entry) => entry.row)).toEqual([2, 3, 4, 5]);
  });
});

import { STUDENT_ROSTER_HEADERS } from '@srm/shared';
import type { ImportCell, ImportRow } from '../../../../common/import/import-cells.js';
import { type ExistingRosterStudent, planRoster, readRosterSheet, type RosterRow } from '../roster.js';

const text = (value: string): ImportCell => ({ text: value, formula: false });

function sheet(...rows: (readonly string[])[]): ImportRow[] {
  return [STUDENT_ROSTER_HEADERS, ...rows].map((values, index) => ({ row: index + 1, cells: values.map(text) }));
}

const AN = ['SV001', 'Nguyễn Văn An', 'An@School.Edu.vn', 'Công nghệ thông tin', 'K66', '3,25'];

describe('FR-44 US-1.14: reading a roster sheet', () => {
  it('reads a valid row: email lower-cased, decimal comma accepted', () => {
    const result = readRosterSheet(sheet(AN));
    expect(result).toEqual({
      ok: true,
      issues: [],
      rows: [
        {
          row: 2,
          input: {
            studentCode: 'SV001',
            fullName: 'Nguyễn Văn An',
            email: 'an@school.edu.vn',
            major: 'Công nghệ thông tin',
            cohort: 'K66',
            gpa: 3.25,
          },
        },
      ],
    });
  });

  it('finds columns by header in any order and case', () => {
    const header = ['gpa', ' EMAIL ', 'Mã SV', 'Khóa', 'Ngành', 'Họ tên'].map(text);
    const row = ['3.5', 'b@school.vn', 'SV002', 'K67', 'Kinh tế', 'Trần B'].map(text);
    const result = readRosterSheet([
      { row: 1, cells: header },
      { row: 2, cells: row },
    ]);
    expect(result.ok && result.rows[0]?.input).toMatchObject({ studentCode: 'SV002', gpa: 3.5, major: 'Kinh tế' });
  });

  it('refuses a file missing a column, an empty file and an over-long file', () => {
    expect(readRosterSheet([{ row: 1, cells: ['Mã SV', 'Email'].map(text) }])).toMatchObject({
      ok: false,
      fileError: 'MISSING_COLUMNS',
      columns: ['Họ tên', 'Ngành', 'Khóa', 'GPA'],
    });
    expect(readRosterSheet(sheet())).toEqual({ ok: false, fileError: 'EMPTY' });
    expect(readRosterSheet([])).toEqual({ ok: false, fileError: 'EMPTY' });
    const many = Array.from({ length: 2001 }, (_, i) => [`SV${i}`, 'A', `a${i}@s.vn`, 'CNTT', 'K66', '3']);
    expect(readRosterSheet(sheet(...many))).toEqual({ ok: false, fileError: 'TOO_MANY_ROWS' });
  });

  it('reports each problem of a row: GPA out of range or not a number, bad email, formula, missing value', () => {
    const result = readRosterSheet(
      sheet(
        ['SV010', 'A', 'a@s.vn', 'CNTT', 'K66', '4.5'],
        ['SV011', 'B', 'not-an-email', 'CNTT', 'K66', 'giỏi'],
        ['SV012', '', 'c@s.vn', 'CNTT', 'K66', ''],
      ),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows).toEqual([]);
    expect(result.issues).toEqual([
      { row: 2, messages: ['GPA: GPA phải từ 0 đến 4'] },
      { row: 3, messages: ['GPA: phải là số, ví dụ 3.25', 'Email: Email không hợp lệ'] },
      { row: 4, messages: ['GPA: vui lòng nhập GPA', 'Họ tên: Vui lòng nhập họ tên'] },
    ]);

    const formula = sheet(AN);
    formula[1] = { row: 2, cells: formula[1]!.cells.map((cell, i) => (i === 5 ? { text: '', formula: true } : cell)) };
    const withFormula = readRosterSheet(formula);
    expect(withFormula.ok && withFormula.issues).toEqual([{ row: 2, messages: ['GPA: ô có công thức; nhập giá trị'] }]);
  });

  it('reports a code or email used twice in the file on the later row', () => {
    const result = readRosterSheet(sheet(AN, ['SV001', 'X', 'x@s.vn', 'CNTT', 'K66', '3'], ['SV003', 'Y', 'an@school.edu.vn', 'CNTT', 'K66', '3']));
    expect(result.ok && result.issues).toEqual([
      { row: 3, messages: ['Mã SV: trùng với dòng 2'] },
      { row: 4, messages: ['Email: trùng với dòng 2'] },
    ]);
  });
});

describe('FR-44 US-1.14: planning a roster import', () => {
  const row = (n: number, code: string, email: string, gpa = 3.25): RosterRow => ({
    row: n,
    input: { studentCode: code, fullName: 'Nguyễn Văn An', email, major: 'CNTT', cohort: 'K66', gpa },
  });
  const student = (code: string, accountEmail: string | null, gpa = 3.25): ExistingRosterStudent => ({
    id: 7,
    studentCode: code,
    fullName: 'Nguyễn Văn An',
    major: 'CNTT',
    cohort: 'K66',
    gpa,
    accountEmail,
  });

  it('creates new students, updates changed records, counts the rest unchanged', () => {
    const plan = planRoster(
      [row(2, 'SV001', 'a@s.vn'), row(3, 'SV002', 'b@s.vn', 3.5), row(4, 'SV003', 'c@s.vn')],
      new Map([
        ['SV002', student('SV002', 'b@s.vn')],
        ['SV003', student('SV003', 'c@s.vn')],
      ]),
      new Map([
        ['b@s.vn', 'SV002'],
        ['c@s.vn', 'SV003'],
      ]),
    );
    expect(plan.creates.map((r) => r.row)).toEqual([2]);
    expect(plan.updates).toMatchObject([{ row: 3, studentId: 7, before: { gpa: 3.25 }, after: { gpa: 3.5 } }]);
    expect(plan.unchanged).toBe(1);
    expect(plan.issues).toEqual([]);
  });

  it('refuses an email of another account, and an existing code with another email', () => {
    const plan = planRoster(
      [row(2, 'SV001', 'hr@company.vn'), row(3, 'SV002', 'new@s.vn')],
      new Map([['SV002', student('SV002', 'old@s.vn')]]),
      new Map([['hr@company.vn', null]]),
    );
    expect(plan.creates).toEqual([]);
    expect(plan.issues.map((issue) => issue.row)).toEqual([2, 3]);
    expect(plan.issues[1]?.messages[0]).toContain('old@s.vn');
  });

  it('gives an account to an existing student without one', () => {
    const plan = planRoster([row(2, 'SV002', 'b@s.vn')], new Map([['SV002', student('SV002', null)]]), new Map());
    expect(plan.accounts).toEqual([{ row: 2, studentId: 7, email: 'b@s.vn', fullName: 'Nguyễn Văn An' }]);
    expect(plan.unchanged).toBe(1);
  });
});

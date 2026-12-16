import * as fs from 'fs'
import * as path from 'path'
import * as zlib from 'zlib'
import {
  test, expect, getRecorder, goto, expectHealthy, heading, text, settle, captureDownload, apiGet, ensureAuth,
  API_URL, ORG_SLUG, RUN_ID,
} from './helpers'
import { request, type Page } from '@playwright/test'

/**
 * Onboarding ("Setup & data import"): checklist of 15 datasets, one real multi-sheet workbook, review screen with
 * deliberate bad rows, error report, valid-rows-only import with progress + result summary, API verification,
 * credentials extras, idempotent re-upload, and the role check.
 *
 * How the workbook is produced: neither `exceljs` nor `xlsx` is installed in kaksha-web, and no dependency may be
 * added. The test therefore writes a REAL .xlsx itself (a tiny zip + SpreadsheetML writer below, inline strings, one
 * sheet per dataset). Sheet names, header labels (with " *" on required columns) and the grey example row (row 2,
 * ignored by the importer) come from GET /onboarding/datasets/, i.e. the same registry the API uses to build its own
 * template, so the layout always matches. The downloaded template is also opened (zip central directory) to check
 * that it holds the Instructions sheet and one sheet per dataset.
 *
 * Data carries RUN_ID so reruns do not collide. The academic_year and subjects sheets are skipped on purpose (the
 * current year stays untouched). Three rows are deliberately bad: an invalid holiday date, a student whose section
 * does not exist, and a grading band that overlaps another band. Passwords from the credentials extras are only
 * written to disk redacted and never logged.
 */
const rec = getRecorder('18-onboarding')
test.afterEach(() => rec.flush())

// ---------------------------------------------------------------------------
// Minimal xlsx writer (stored in memory, deflate + crc32 by hand)
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
function crc32(buf: Buffer): number {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function zip(files: { name: string; data: Buffer }[]): Buffer {
  const locals: Buffer[] = []
  const centrals: Buffer[] = []
  let offset = 0
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8')
    const comp = zlib.deflateRawSync(f.data)
    const crc = crc32(f.data)
    const lh = Buffer.alloc(30)
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0, 6); lh.writeUInt16LE(8, 8)
    lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12) // time 00:00, date 1980-01-01
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(f.data.length, 22)
    lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28)
    locals.push(lh, name, comp)
    const ch = Buffer.alloc(46)
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0, 8)
    ch.writeUInt16LE(8, 10); ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0x21, 14)
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(f.data.length, 24)
    ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(offset, 42)
    centrals.push(ch, name)
    offset += lh.length + name.length + comp.length
  }
  const cd = Buffer.concat(centrals)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, cd, end])
}

/** Reads one entry of a zip (via the central directory). Returns null when missing. */
function zipEntry(buf: Buffer, wanted: string): string | null {
  let eocd = -1
  for (let i = buf.length - 22; i >= 0; i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  if (eocd < 0) return null
  const count = buf.readUInt16LE(eocd + 10)
  let p = buf.readUInt32LE(eocd + 16)
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) return null
    const method = buf.readUInt16LE(p + 10)
    const csize = buf.readUInt32LE(p + 20)
    const nlen = buf.readUInt16LE(p + 28)
    const elen = buf.readUInt16LE(p + 30)
    const clen = buf.readUInt16LE(p + 32)
    const lho = buf.readUInt32LE(p + 42)
    const name = buf.toString('utf8', p + 46, p + 46 + nlen)
    if (name === wanted) {
      const start = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28)
      const raw = buf.subarray(start, start + csize)
      return (method === 8 ? zlib.inflateRawSync(raw) : raw).toString('utf8')
    }
    p += 46 + nlen + elen + clen
  }
  return null
}

/** Sheet titles of an xlsx buffer (from xl/workbook.xml). */
function sheetTitles(buf: Buffer): string[] {
  const xml = zipEntry(buf, 'xl/workbook.xml') ?? ''
  return [...xml.matchAll(/<sheet [^>]*name="([^"]*)"/g)].map((m) =>
    m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'))
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
function colLetter(i: number): string {
  let s = ''
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s
  return s
}

function sheetXml(rows: string[][]): string {
  const width = Math.max(1, ...rows.map((r) => r.length))
  const body = rows.map((r, ri) => {
    const cells = r.map((v, ci) => (v === '' ? '' :
      `<c r="${colLetter(ci)}${ri + 1}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`)).join('')
    return `<row r="${ri + 1}">${cells}</row>`
  }).join('')
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<dimension ref="A1:${colLetter(width - 1)}${rows.length}"/><sheetData>${body}</sheetData></worksheet>`
}

function buildXlsx(sheets: { name: string; rows: string[][] }[]): Buffer {
  const NS = 'http://schemas.openxmlformats.org/'
  const files = [
    { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') +
      '</Types>' },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      `<Relationship Id="rId1" Type="${NS}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      `<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${NS}officeDocument/2006/relationships"><sheets>` +
      sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
      '</sheets></workbook>' },
    { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
      `<Relationship Id="rId${sheets.length + 1}" Type="${NS}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="${NS}spreadsheetml/2006/main">` +
      '<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>' +
      '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs></styleSheet>' },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s.rows) })),
  ].map((f) => ({ name: f.name, data: Buffer.from(f.data, 'utf8') }))
  return zip(files)
}

// ---------------------------------------------------------------------------
// Test data
// ---------------------------------------------------------------------------
interface Col { name: string; label: string; required: boolean; example: string }
interface Ds { key: string; label: string; sheet_name: string; existing_count: number; columns: Col[] }
type Row = Record<string, string>

const ALL_KEYS = ['academic_year', 'classes_sections', 'subjects', 'holidays', 'rooms', 'departments_designations', 'staff',
  'students', 'parents', 'exam_types_grading', 'fee_heads', 'fee_structures', 'leave_types_policies', 'library_books',
  'inventory_items']

/** Escapes a label for use inside a RegExp (labels such as 'Inventory items (assets)' contain parentheses). */
const escapeRegExp = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const R = RUN_ID
const ROOM_A = `E2E Room A ${R}`
const ROOM_B = `E2E Room B ${R}`
const DEPT = `E2E Dept ${R}`
const DESIG = `E2E Teacher ${R}`
const T1 = `E2E-T1-${R}`
const T2 = `E2E-T2-${R}`
const SEC_A = `P${R}`
const SEC_B = `Q${R}`
const ADM = (n: number | string) => `E2E${R}-${n}`
const SCALE = `E2E Scale ${R}`
const HEAD_CODE = `E2EFH${R}`
const LEAVE_CODE = `E2L${R}`
const BOOK_1 = `E2E Book One ${R}`
const BOOK_2 = `E2E Book Two ${R}`
const ASSET_1 = `E2E-AST-${R}-1`
const ASSET_2 = `E2E-AST-${R}-2`
const CATEGORY = `E2E Category ${R}`

/** Sheet rows by dataset key. The LAST row of holidays / students / exam_types_grading is the deliberately bad one. */
const DATA: Record<string, Row[]> = {
  rooms: [
    { name: ROOM_A, rows: '3', columns: '4', seats_per_desk: '2', is_active: 'Yes' },
    { name: ROOM_B, rows: '2', columns: '3', seats_per_desk: '2', is_active: 'Yes' },
  ],
  departments_designations: [
    { type: 'department', name: DEPT, category: 'academic', is_active: 'Yes' },
    { type: 'designation', name: DESIG, category: 'teaching', level: '2', is_active: 'Yes' },
  ],
  staff: [
    { employee_code: T1, first_name: 'E2E', last_name: `Teacher${R}A`, role: 'school_staff', email: `e2e.t1.${R}@example.com`,
      phone: `8${R}01`, department: DEPT, designation: DESIG, joining_date: '2024-06-01', employment_type: 'permanent', gender: 'female' },
    { employee_code: T2, first_name: 'E2E', last_name: `Teacher${R}B`, role: 'school_staff', email: `e2e.t2.${R}@example.com`,
      phone: `8${R}02`, department: DEPT, designation: DESIG, joining_date: '2024-06-01', employment_type: 'contract', gender: 'male' },
  ],
  classes_sections: [
    { grade: 'Class 5', grade_number: '5', section: SEC_A, class_teacher: T1, room_layout: ROOM_A },
    { grade: 'Class 5', grade_number: '5', section: SEC_B, class_teacher: T2, room_layout: ROOM_B },
  ],
  students: [
    { first_name: 'E2E', last_name: `PupilA${R}`, admission_number: ADM(1), date_of_birth: '2015-02-03', gender: 'female', grade: 'Class 5',
      section: SEC_A, roll_number: '1', father_name: 'E2E Father', parent_phone: `9${R}11`, parent_email: `e2e.p1.${R}@example.com`, admission_date: '2024-04-01' },
    { first_name: 'E2E', last_name: `PupilB${R}`, admission_number: ADM(2), date_of_birth: '2015-04-05', gender: 'male', grade: 'Class 5',
      section: SEC_A, roll_number: '2', mother_name: 'E2E Mother', parent_phone: `9${R}12`, admission_date: '2024-04-01' },
    { first_name: 'E2E', last_name: `PupilC${R}`, admission_number: ADM(3), date_of_birth: '2015-06-07', gender: 'other', grade: 'Class 5',
      section: SEC_B, roll_number: '1', guardian_name: 'E2E Guardian', parent_phone: `9${R}13`, admission_date: '2024-04-01' },
    // BAD: the section does not exist anywhere
    { first_name: 'E2E', last_name: `PupilBad${R}`, admission_number: ADM('BAD'), date_of_birth: '2015-08-09', gender: 'male', grade: 'Class 5',
      section: 'NOPE', roll_number: '9', parent_phone: `9${R}14` },
  ],
  parents: [
    { admission_number: ADM(1), parent_name: 'E2E Extra Guardian', relationship: 'guardian', phone: `7${R}01`, is_primary: 'No', can_pickup: 'Yes' },
  ],
  holidays: [
    { name: `E2E Holiday One ${R}`, date: '2031-03-03', holiday_type: 'school', is_optional: 'No' },
    { name: `E2E Holiday Two ${R}`, date: '2031-03-10', end_date: '2031-03-11', holiday_type: 'school', is_optional: 'No' },
    // BAD: impossible date
    { name: `E2E Holiday Bad ${R}`, date: '2031-13-45', holiday_type: 'school' },
  ],
  fee_heads: [
    { row_type: 'head', code: HEAD_CODE, name: `E2E Fee Head ${R}`, kind: 'custom', gst_percent: '0', is_refundable: 'No', is_active: 'Yes' },
  ],
  fee_structures: [
    { grade: 'Class 5', fee_name: `E2E Fee ${R}`, fee_head: HEAD_CODE, amount: '5000', frequency: 'yearly', due_day: '10', grace_days: '5',
      late_fee_type: 'none', is_refundable: 'No', is_active: 'Yes' },
  ],
  exam_types_grading: [
    { kind: 'exam_type', name: `E2E Exam ${R}`, code: `E2E${R}`, max_marks: '100', weightage: '1', display_order: '1', is_active: 'Yes' },
    { kind: 'grading_scale', name: SCALE, grade: 'A', min_percentage: '80', max_percentage: '100', grade_point: '4', remark: 'Great' },
    { kind: 'grading_scale', name: SCALE, grade: 'B', min_percentage: '60', max_percentage: '80', grade_point: '3', remark: 'Good' },
    { kind: 'grading_scale', name: SCALE, grade: 'C', min_percentage: '40', max_percentage: '60', grade_point: '2', remark: 'Fair' },
    { kind: 'grading_scale', name: SCALE, grade: 'D', min_percentage: '0', max_percentage: '40', grade_point: '1', remark: 'Weak' },
    // BAD: 70-90 overlaps A and B
    { kind: 'grading_scale', name: SCALE, grade: 'X', min_percentage: '70', max_percentage: '90', grade_point: '9', remark: 'Overlap' },
  ],
  leave_types_policies: [
    { kind: 'leave_type', name: `E2E Leave ${R}`, code: LEAVE_CODE, is_paid: 'Yes', applicable_gender: 'all', color: '#3B82F6', is_applyable: 'Yes' },
    { kind: 'leave_policy', name: `E2E Policy ${R}`, leave_type: LEAVE_CODE, annual_quota: '10', accrual_type: 'yearly',
      proration_method: 'none', carryforward_type: 'none', effective_from: '2026-01-01', is_active: 'Yes' },
  ],
  library_books: [
    { title: BOOK_1, author: 'E2E Author', publisher: 'E2E Press', language: 'English', category: CATEGORY, publication_year: '2020', total_pages: '120', copies: '2', is_active: 'Yes' },
    { title: BOOK_2, author: 'E2E Author', publisher: 'E2E Press', language: 'English', category: CATEGORY, publication_year: '2021', total_pages: '90', copies: '1', is_active: 'Yes' },
  ],
  inventory_items: [
    { asset_code: ASSET_1, name: `E2E Projector ${R}`, category: CATEGORY, purchase_date: '2025-04-15', purchase_cost: '45000', vendor_name: 'E2E Traders', condition: 'good', status: 'active' },
    { asset_code: ASSET_2, name: `E2E Laptop ${R}`, category: CATEGORY, purchase_date: '2025-05-20', purchase_cost: '55000', vendor_name: 'E2E Traders', condition: 'new', status: 'active' },
  ],
}

/** Per-dataset expectations on the review screen: [will create, errors] and the bad row's sheet row number. */
const EXPECT_REVIEW: Record<string, { create: number; errors: number }> = {
  rooms: { create: 2, errors: 0 },
  departments_designations: { create: 2, errors: 0 },
  staff: { create: 2, errors: 0 },
  classes_sections: { create: 2, errors: 0 },
  students: { create: 3, errors: 1 },
  parents: { create: 1, errors: 0 },
  holidays: { create: 2, errors: 1 },
  fee_heads: { create: 1, errors: 0 },
  fee_structures: { create: 1, errors: 0 },
  exam_types_grading: { create: 5, errors: 1 },
  leave_types_policies: { create: 2, errors: 0 },
  library_books: { create: 2, errors: 0 },
  inventory_items: { create: 2, errors: 0 },
}
const BAD: Record<string, { index: number; column: RegExp; message: RegExp }> = {
  holidays: { index: 2, column: /date/i, message: /date/i },
  students: { index: 3, column: /section|class|grade/i, message: /section|class|not found|exist/i },
  exam_types_grading: { index: 5, column: /percent|min/i, message: /overlap/i },
}
const FIRST_DATA_ROW = 3 // row 1 header, row 2 grey example row (kept in the file, must be ignored)

function buildWorkbook(datasets: Ds[]): Buffer {
  const sheets = datasets.filter((d) => DATA[d.key]).map((d) => {
    const header = d.columns.map((c) => c.label + (c.required ? ' *' : ''))
    const example = d.columns.map((c) => c.example ?? '')
    const rows = (DATA[d.key] ?? []).map((r) => d.columns.map((c) => r[c.name] ?? ''))
    return { name: d.sheet_name, rows: [header, example, ...rows] }
  })
  return buildXlsx(sheets)
}

// ---------------------------------------------------------------------------
// Page / API helpers
// ---------------------------------------------------------------------------
async function readCounts(page: Page): Promise<Record<string, number>> {
  const pairs = await page.locator('dl > div').evaluateAll((els) =>
    els.map((e) => [e.querySelector('dt')?.textContent ?? '', e.querySelector('dd')?.textContent ?? '']))
  const out: Record<string, number> = {}
  for (const [k, v] of pairs) out[k.trim()] = Number(v.trim())
  return out
}

async function openTab(page: Page, label: string) {
  await page.getByRole('tab', { name: label, exact: true }).click()
  await page.waitForTimeout(150)
}

async function uploadFile(page: Page, name: string, buffer: Buffer) {
  await page.locator('#ob-file').setInputFiles({
    name, buffer, mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  await expect(page.getByRole('heading', { name: /3\. Check your data/ })).toBeVisible({ timeout: 60_000 })
}

/** Minimal CSV parser (handles quotes). */
function parseCsv(csv: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let q = false
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i]
    if (q) {
      if (ch === '"' && csv[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') { q = false } else { cell += ch }
    } else if (ch === '"') { q = true }
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && csv[i + 1] === '\n') i++
      row.push(cell); cell = ''
      if (row.some((c) => c !== '')) rows.push(row)
      row = []
    } else cell += ch
  }
  if (cell !== '' || row.length) { row.push(cell); if (row.some((c) => c !== '')) rows.push(row) }
  return rows
}

/** Writes a CSV with every column whose header contains "password" replaced by ***. Returns the file path. */
function saveRedacted(csv: string, name: string): string {
  const rows = parseCsv(csv)
  const pw = (rows[0] ?? []).map((h, i) => (/password/i.test(h) ? i : -1)).filter((i) => i >= 0)
  const clean = rows.map((r, ri) => (ri === 0 ? r : r.map((c, i) => (pw.includes(i) ? '***' : c))))
  const file = path.join(rec.dir, name)
  fs.writeFileSync(file, clean.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n'))
  return file
}

async function existsInApi(paths: string[], term: string): Promise<boolean> {
  for (const p of paths) {
    try {
      const data = await apiGet('admin', p, { search: term, page_size: 500 })
      if (JSON.stringify(data).includes(term)) return true
    } catch {
      /* try the next path */
    }
  }
  return false
}

// ---------------------------------------------------------------------------
test.describe('18 onboarding (setup & data import)', () => {
  test('admin: workbook -> review -> import valid rows -> verify -> re-upload', async ({ open }) => {
    test.setTimeout(600_000)
    const s = await open('admin', rec)
    const { page } = s

    // The credentials extras only exist in the commit responses: capture them in the browser session.
    const commitBodies: { extras?: Record<string, { csv: string; count: number; filename: string; columns: string[] }>; done?: boolean; next_offset?: number; total?: number }[] = []
    page.on('response', (r) => {
      if (r.request().method() === 'POST' && /\/onboarding\/runs\/[^/]+\/commit\/?$/.test(r.url()) && r.ok()) {
        void r.json().then((j) => commitBodies.push(j)).catch(() => undefined)
      }
    })

    let datasets: Ds[] = []
    await rec.step('registry from the API', async () => {
      const data = await apiGet<{ datasets: Ds[] }>('admin', '/onboarding/datasets/')
      datasets = data.datasets
      expect.soft(datasets.map((d) => d.key).sort(), 'the 15 datasets of the registry').toEqual([...ALL_KEYS].sort())
    })

    // ---- (1) page + checklist ------------------------------------------------------------------------------
    await goto(page, '/admin/onboarding')
    await rec.step('page loads with the checklist of 15 datasets and their statuses', async () => {
      await expectHealthy(page, 'onboarding page')
      await expect.soft(heading(page, 'Setup & data import')).toBeVisible()
      await expect.soft(heading(page, /1\. Get the templates/)).toBeVisible()
      await expect.soft(page.getByRole('button', { name: 'Download full workbook' })).toBeVisible()
      const items = page.locator('ol > li')
      await expect.poll(async () => await items.count(), { timeout: 20_000 }).toBe(15)
      for (const d of datasets) {
        const li = items.filter({ has: page.getByRole('heading', { level: 3, name: d.label, exact: true }) })
        await expect.soft(li, `checklist item ${d.key} (${d.label})`).toHaveCount(1)
        const badge = d.existing_count > 0 ? `${d.existing_count} records` : /Not started|Waiting for earlier step|Needs attention/
        await expect.soft(li.first(), `status of ${d.key}`).toContainText(badge)
        await expect.soft(li.first().getByRole('button', { name: new RegExp(`Download template: ${escapeRegExp(d.label)} \\(Excel\\)`) })).toBeVisible()
        await expect.soft(li.first().getByRole('button', { name: new RegExp(`Download template: ${escapeRegExp(d.label)} \\(CSV\\)`) })).toBeVisible()
      }
      const students = datasets.find((d) => d.key === 'students')
      if (students) {
        expect.soft(students.existing_count, 'demo school already has students').toBeGreaterThan(0)
      }
      await expect.soft(page.locator('#ob-file')).toHaveCount(1)
      await expect.soft(page.locator('#ob-csv-dataset option')).toHaveCount(16)
    })
    await rec.step('sidebar offers the page', async () => {
      await expect.soft(page.getByRole('link', { name: /Setup & data import/ }).first()).toBeVisible()
    })
    await rec.snap(page, '01-checklist')

    // ---- (2) download the full workbook ---------------------------------------------------------------------
    await rec.step('download full workbook', async () => {
      const dl = await captureDownload(page, rec, 'workbook', () =>
        page.getByRole('button', { name: 'Download full workbook' }).click())
      expect(dl, 'workbook download arrived').not.toBeNull()
      if (!dl) return
      expect.soft(dl.filename).toMatch(/\.xlsx$/)
      const buf = fs.readFileSync(dl.file)
      expect.soft(buf.subarray(0, 2).toString(), 'zip magic').toBe('PK')
      const titles = sheetTitles(buf)
      expect.soft(titles, 'Instructions sheet').toContain('Instructions')
      for (const d of datasets) expect.soft(titles, `sheet ${d.sheet_name} in the template`).toContain(d.sheet_name)
    })
    await rec.step('one dataset template (CSV) downloads with required marks', async () => {
      const rooms = datasets.find((d) => d.key === 'rooms')
      if (!rooms) return
      const dl = await captureDownload(page, rec, 'rooms', () =>
        page.getByRole('button', { name: `Download template: ${rooms.label} (CSV)` }).click())
      expect(dl, 'rooms CSV download arrived').not.toBeNull()
      if (dl) {
        const csv = fs.readFileSync(dl.file, 'utf8')
        expect.soft(csv).toContain('Room name *')
      }
    })

    // ---- build the filled workbook -------------------------------------------------------------------------
    const workbook = buildWorkbook(datasets)
    const wbName = `e2e-onboarding-${R}.xlsx`
    fs.writeFileSync(path.join(rec.dir, wbName), workbook)
    await rec.step('the generated workbook has one sheet per filled dataset', async () => {
      const titles = sheetTitles(workbook)
      expect.soft(titles.length, 'sheets written').toBe(Object.keys(DATA).length)
      expect.soft(workbook.length, 'well under the 5 MB limit').toBeLessThan(5 * 1024 * 1024)
    })

    // ---- (3) upload + review -------------------------------------------------------------------------------
    await rec.step('upload shows the review screen', async () => {
      await uploadFile(page, wbName, workbook)
      await expect.soft(page.getByText(`File: ${wbName}`)).toBeVisible()
      await expectHealthy(page, 'review screen')
    })
    await rec.step('per-dataset counts on the review screen', async () => {
      for (const d of datasets) {
        const want = EXPECT_REVIEW[d.key]
        if (!want) {
          await expect.soft(page.getByRole('tab', { name: d.label, exact: true }), `no tab for unfilled ${d.key}`).toHaveCount(0)
          continue
        }
        await openTab(page, d.label)
        const c = await readCounts(page)
        // The demo school is seeded with some records (e.g. exam types), so a row can be an update, not a create.
        expect.soft((c['Will create'] ?? 0) + (c['Will update'] ?? 0), `${d.key}: will create or update`).toBe(want.create)
        expect.soft(c['Rows with mistakes'], `${d.key}: rows with mistakes`).toBe(want.errors)
      }
    })
    await rec.step('errors table lists the 3 bad rows', async () => {
      const total = { seen: 0 }
      for (const [key, bad] of Object.entries(BAD)) {
        const d = datasets.find((x) => x.key === key)
        if (!d) continue
        await openTab(page, d.label)
        await page.locator('#ob-severity').selectOption('error')
        const table = page.getByRole('table', { name: 'Problems found in your file' })
        await expect.soft(table, `${key}: errors table`).toBeVisible()
        const rows = table.locator('tbody tr')
        await expect.soft(rows, `${key}: exactly one mistake row`).toHaveCount(1)
        const row = rows.first()
        await expect.soft(row, `${key}: sheet label`).toContainText(d.label)
        await expect.soft(row.locator('td').nth(1), `${key}: sheet row number`).toHaveText(String(FIRST_DATA_ROW + bad.index))
        await expect.soft(row.locator('td').nth(2), `${key}: column`).toHaveText(bad.column)
        await expect.soft(row.locator('td').nth(3), `${key}: message`).toHaveText(bad.message)
        total.seen += await rows.count()
        await rec.snap(page, `02-review-errors-${key}`)
      }
      expect.soft(total.seen, 'three bad rows in total').toBe(3)
      await page.locator('#ob-severity').selectOption('all')
    })
    await rec.step('review actions reflect the mistakes', async () => {
      await expect.soft(page.getByRole('button', { name: 'Import valid rows' })).toBeEnabled()
      await expect.soft(page.getByRole('button', { name: 'Import all rows' })).toHaveCount(0)
      await expect.soft(page.getByText(/import only the valid rows now/i)).toBeVisible()
      await expect.soft(page.getByRole('button', { name: 'Download error report' })).toBeVisible()
      await expect.soft(page.getByRole('button', { name: 'Upload a different file' })).toBeVisible()
    })
    await openTab(page, datasets.find((d) => d.key === 'students')?.label ?? 'Students')
    await rec.snap(page, '03-review')

    await rec.step('download error report', async () => {
      const dl = await captureDownload(page, rec, 'errors', () =>
        page.getByRole('button', { name: 'Download error report' }).click())
      expect(dl, 'error report download arrived').not.toBeNull()
      if (!dl) return
      expect.soft(dl.filename).toMatch(/\.xlsx$/)
      const buf = fs.readFileSync(dl.file)
      expect.soft(buf.subarray(0, 2).toString(), 'zip magic').toBe('PK')
      const titles = sheetTitles(buf)
      for (const key of Object.keys(BAD)) {
        const label = datasets.find((d) => d.key === key)?.sheet_name
        if (label) expect.soft(titles, `error report has sheet ${label}`).toContain(label)
      }
      expect.soft(titles.length, 'only sheets with failed rows').toBe(3)
    })

    // ---- (4a) what the API does when asked to import without valid_only ------------------------------------
    await rec.step('API refuses a commit without valid_only (has_errors, 409); UI never offers it', async () => {
      const { payload } = await ensureAuth('admin')
      const headers = { Authorization: `Bearer ${payload.access}`, 'X-Org-Slug': ORG_SLUG }
      const api = await request.newContext()
      try {
        const up = await api.post(`${API_URL}/onboarding/runs/`, {
          headers,
          multipart: { file: { name: wbName, mimeType: 'application/octet-stream', buffer: workbook } },
        })
        expect(up.ok(), `API upload status ${up.status()}`).toBe(true)
        const run = (await up.json()) as { id: string; totals: { errors: number } }
        expect.soft(run.totals.errors, 'API sees the 3 bad rows').toBe(3)
        const res = await api.post(`${API_URL}/onboarding/runs/${run.id}/commit/`, { headers, data: { limit: 50 } })
        expect.soft(res.status(), 'commit without valid_only').toBe(409)
        const body = (await res.json().catch(() => ({}))) as { code?: string }
        expect.soft(body.code, 'refusal code').toBe('has_errors')
        const del = await api.delete(`${API_URL}/onboarding/runs/${run.id}/`, { headers })
        expect.soft([200, 204], 'cancel the probe run').toContain(del.status())
      } finally {
        await api.dispose()
      }
    })

    // ---- (4b) import the valid rows through the UI ---------------------------------------------------------
    await rec.step('import valid rows with the confirm dialog and wait for the result', async () => {
      await page.getByRole('button', { name: 'Import valid rows' }).click()
      const dialog = page.getByRole('dialog')
      await expect.soft(dialog.getByText('Import into your school?')).toBeVisible()
      await expect.soft(dialog.getByText(/Rows with mistakes are skipped/)).toBeVisible()
      await expect.soft(dialog.getByText(/Nothing will be deleted/)).toBeVisible()
      await rec.snap(page, '04-confirm')
      await page.getByRole('button', { name: 'Import now' }).click()
      const bar = page.getByRole('progressbar', { name: 'Import progress' })
      if (await bar.waitFor({ state: 'visible', timeout: 4_000 }).then(() => true).catch(() => false)) {
        await rec.snap(page, '05-progress')
      }
      await expect(heading(page, 'Import finished')).toBeVisible({ timeout: 240_000 })
      // No "import stopped / interrupted" notice. (The one-time "login details were created" card is also an alert,
      // by design, so it is excluded.)
      await expect.soft(page.getByRole('alert').filter({ hasNotText: /login details were created/i })).toHaveCount(0)
      await settle(page)
      await expectHealthy(page, 'import result')
    })
    await rec.step('results summary per dataset', async () => {
      for (const d of datasets) {
        const want = EXPECT_REVIEW[d.key]
        if (!want) continue
        const li = page.locator('section ul > li').filter({ has: page.getByText(d.label, { exact: true }) }).first()
        await expect.soft(li, `${d.key}: result row`).toBeVisible()
        const text = (await li.innerText().catch(() => '')) ?? ''
        const made = Number(/Created: (\d+)/.exec(text)?.[1] ?? 0) + Number(/Updated: (\d+)/.exec(text)?.[1] ?? 0)
        expect.soft(made, `${d.key}: created or updated (${text.replace(/\s+/g, ' ').slice(0, 120)})`).toBe(want.create)
        if (want.errors > 0) {
          await expect.soft(li, `${d.key}: bad row skipped`).toContainText(`Skipped: ${want.errors}`)
        }
        await expect.soft(li, `${d.key}: nothing failed`).not.toContainText('Failed:')
      }
    })
    await rec.snap(page, '06-result')

    // ---- (5) verify through the API ------------------------------------------------------------------------
    await rec.step('imported records exist in the API', async () => {
      const checks: [string, string[], string][] = [
        ['room', ['/academics/room-layouts/'], ROOM_A],
        ['room 2', ['/academics/room-layouts/'], ROOM_B],
        ['staff 1', ['/hr/employees/', '/accounts/users/'], T1],
        ['staff 2', ['/hr/employees/', '/accounts/users/'], T2],
        ['section A', ['/academics/sections/'], SEC_A],
        ['section B', ['/academics/sections/'], SEC_B],
        ['student 1', ['/academics/students/'], ADM(1)],
        ['student 2', ['/academics/students/'], ADM(2)],
        ['student 3', ['/academics/students/'], ADM(3)],
        ['library book 1', ['/library/books/'], BOOK_1],
        ['library book 2', ['/library/books/'], BOOK_2],
        ['asset 1', ['/inventory/assets/'], ASSET_1],
        ['asset 2', ['/inventory/assets/'], ASSET_2],
        ['holiday', ['/hr/holidays/'], `E2E Holiday One ${R}`],
        ['exam type', ['/academics/exam-types/'], `E2E Exam ${R}`],
        ['leave type', ['/hr/leave-types/'], LEAVE_CODE],
      ]
      for (const [what, paths, term] of checks) {
        expect.soft(await existsInApi(paths, term), `${what} (${term}) exists via ${paths.join(' or ')}`).toBe(true)
      }
      expect.soft(await existsInApi(['/academics/students/'], ADM('BAD')), 'the bad student was NOT created').toBe(false)
    })

    await rec.step('credentials extras were returned by the commit; CSV has header and rows', async () => {
      await expect.poll(() => commitBodies.length, { timeout: 15_000 }).toBeGreaterThan(0)
      const concat = (name: string) => commitBodies.map((b) => b.extras?.[name]?.csv ?? '').join('')
      const staffCsv = concat('staff_credentials')
      const studentCsv = concat('credentials')
      for (const [label, csv, minRows, cols] of [
        ['staff', staffCsv, 2, ['employee_code', 'username', 'password']],
        ['student/parent', studentCsv, 3, ['admission_number', 'student_username', 'student_password']],
      ] as const) {
        const rows = parseCsv(csv)
        expect.soft(rows.length, `${label} credentials CSV has a header and rows`).toBeGreaterThanOrEqual(1 + minRows)
        for (const c of cols) expect.soft(rows[0] ?? [], `${label} header has ${c}`).toContain(c)
        if (csv) {
          const file = saveRedacted(csv, `${label.replace('/', '-')}-credentials-redacted.csv`)
          rec.add({ kind: 'note', test: 'credentials', role: 'admin', page: page.url(), message: `${label} credentials: ${rows.length - 1} rows, saved redacted to ${file}` })
        }
      }
      expect.soft(commitBodies.at(-1)?.done, 'last commit chunk reports done').toBe(true)
    })
    await rec.step('UI offers the credentials files for download', async () => {
      // OnboardingPage ignores `extras` of the commit response, so this is expected to fail until a download is added.
      const offered = await page.getByRole('button', { name: /credential|login|password/i }).count() +
        await page.getByRole('link', { name: /credential|login|password/i }).count()
      if (offered === 0) {
        rec.add({ kind: 'note', test: 'credentials', role: 'admin', page: page.url(), message: 'GAP: the result screen offers no download of the generated staff/student logins (extras.* is returned by the API but unused by OnboardingPage)' })
      }
      expect.soft(offered, 'result screen offers a credentials download').toBeGreaterThan(0)
    })

    // ---- checklist reflects the import --------------------------------------------------------------------
    await rec.step('"Import another file" returns to the checklist with updated statuses', async () => {
      await page.getByRole('button', { name: 'Import another file' }).click()
      await expect(heading(page, /1\. Get the templates/)).toBeVisible()
      await settle(page)
      const fresh = await apiGet<{ datasets: Ds[] }>('admin', '/onboarding/datasets/')
      for (const key of ['rooms', 'staff', 'library_books', 'inventory_items']) {
        const d = fresh.datasets.find((x) => x.key === key)
        if (!d) continue
        const li = page.locator('ol > li').filter({ has: page.getByRole('heading', { level: 3, name: d.label, exact: true }) })
        await expect.soft(li.first(), `${key}: status now shows records`).toContainText(`${d.existing_count} records`)
      }
    })
    await rec.snap(page, '07-checklist-after')

    // ---- (6) re-upload: nothing new -------------------------------------------------------------------------
    await rec.step('re-uploading the same workbook creates nothing new; only the 3 bad rows error', async () => {
      await uploadFile(page, wbName, workbook)
      let errors = 0
      for (const d of datasets) {
        const want = EXPECT_REVIEW[d.key]
        if (!want) continue
        await openTab(page, d.label)
        const c = await readCounts(page)
        expect.soft(c['Will create'], `${d.key}: re-upload creates nothing`).toBe(0)
        expect.soft(c['Rows with mistakes'], `${d.key}: same mistakes`).toBe(want.errors)
        if ((c['Will update'] ?? 0) > 0) {
          rec.add({ kind: 'note', test: 're-upload', role: 'admin', page: page.url(), message: `${d.key}: ${c['Will update']} row(s) would UPDATE on an identical re-upload (README promises all unchanged)` })
        }
        expect.soft((c['Will update'] ?? 0) + (c['Unchanged'] ?? 0) + (c['Rows with mistakes'] ?? 0), `${d.key}: every row accounted for`).toBeGreaterThan(0)
        errors += c['Rows with mistakes'] ?? 0
      }
      expect.soft(errors, 'only the three bad rows still error').toBe(3)
      await rec.snap(page, '08-reupload-review')
      await page.getByRole('button', { name: 'Upload a different file' }).click()
      await expect(heading(page, /1\. Get the templates/)).toBeVisible()
    })
  })

  // -------------------------------------------------------------------------------------------------------
  test('teacher: access denied on the page and 403 on the API', async ({ open }) => {
    const s = await open('teacher', rec)
    const { page } = s
    s.expectBlocked()
    await rec.step('page is not available to a teacher', async () => {
      await goto(page, '/admin/onboarding')
      await page.waitForTimeout(800)
      await expect.soft(page.getByRole('button', { name: 'Download full workbook' }), 'no workbook button').toHaveCount(0)
      await expect.soft(page.locator('#ob-file'), 'no upload input').toHaveCount(0)
      await expect.soft(heading(page, 'Setup & data import'), 'no page heading').toHaveCount(0)
      const redirected = !/\/admin\/onboarding/.test(page.url())
      const denied = await text(page, /not part of your role|not allowed|access denied|permission|unauthori[sz]ed|forbidden/i).isVisible().catch(() => false)
      expect.soft(redirected || denied, `redirected away (${page.url()}) or an access-denied message is shown`).toBe(true)
    })
    await rec.snap(page, '09-teacher-denied')

    await rec.step('API answers 403 to a teacher', async () => {
      const { payload } = await ensureAuth('teacher')
      const headers = { Authorization: `Bearer ${payload.access}`, 'X-Org-Slug': ORG_SLUG }
      const api = await request.newContext()
      try {
        const list = await api.get(`${API_URL}/onboarding/datasets/`, { headers })
        expect.soft(list.status(), 'GET /onboarding/datasets/').toBe(403)
        const tpl = await api.get(`${API_URL}/onboarding/template/`, { headers })
        expect.soft(tpl.status(), 'GET /onboarding/template/').toBe(403)
        const up = await api.post(`${API_URL}/onboarding/runs/`, {
          headers, multipart: { file: { name: 'x.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n1,2\n') } },
        })
        expect.soft(up.status(), 'POST /onboarding/runs/').toBe(403)
      } finally {
        await api.dispose()
      }
    })
  })
})

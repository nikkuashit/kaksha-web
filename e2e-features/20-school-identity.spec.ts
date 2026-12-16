import * as zlib from 'zlib'
import { test, expect, getRecorder, goto, expectHealthy, heading, toast, captureDownload, RUN_ID } from './helpers'

const rec = getRecorder('20-school-identity')
test.afterEach(() => rec.flush())

const SIGNER = `E2E Signer ${RUN_ID}`

// --- a tiny valid PNG, built in the test (no fixture files) -----------------------------------

const CRC_TABLE = (() => {
  const table: number[] = []
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table.push(c >>> 0)
  }
  return table
})()

function crc32(buf: Buffer): number {
  let c = 0xffffffff
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

/** A solid-colour RGB PNG of the given size. */
function makePng(width: number, height: number, rgb: [number, number, number]): Buffer {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // colour type: RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => rgb).flat())])
  const raw = Buffer.concat(Array.from({ length: height }, () => row))
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

test.describe('20 school identity', () => {
  test('logo: upload shows in the sidebar, remove returns the letter', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/settings')
    await expect.soft(heading(page, /^School identity$/i)).toBeVisible()
    await expectHealthy(page, 'settings')
    await rec.snap(page, 'identity-card')

    const logoGroup = page.getByRole('group', { name: 'School logo' })
    const sidebar = page.locator('aside').first()

    await rec.step('rejects a non-image before uploading', async () => {
      await page.getByLabel('Choose a logo file').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') })
      await expect.soft(logoGroup.getByRole('alert')).toContainText(/not supported/i)
    })

    await rec.step('upload a generated PNG logo', async () => {
      await page.getByLabel('Choose a logo file').setInputFiles({ name: 'e2e-logo.png', mimeType: 'image/png', buffer: makePng(96, 96, [30, 90, 200]) })
      await expect.soft(toast(page, /School logo updated/i)).toBeVisible()
      await expect.soft(logoGroup.getByRole('button', { name: 'Replace' })).toBeVisible()
    })
    await rec.snap(page, 'logo-uploaded')

    await rec.step('the sidebar shows the new logo without a reload', async () => {
      const img = sidebar.getByTestId('school-logo')
      await expect.soft(img).toBeVisible()
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0), { timeout: 10_000 }).toBe(true)
    })
    await rec.snap(page, 'sidebar-with-logo')

    await rec.step('remove the logo (with confirmation)', async () => {
      await logoGroup.getByRole('button', { name: 'Remove' }).click()
      const dialog = page.getByRole('alertdialog')
      await expect.soft(dialog).toContainText(/Remove the school logo/i)
      await dialog.getByRole('button', { name: 'Remove' }).click()
      await expect.soft(toast(page, /School logo removed/i)).toBeVisible()
      await expect.soft(sidebar.getByTestId('school-logo')).toHaveCount(0)
      await expect.soft(sidebar.getByTestId('school-logo-fallback').first()).toBeVisible()
    })
    await rec.snap(page, 'logo-removed')
  })

  test('signatory: add, draw a signature with consent, see the thumbnail, deactivate', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/settings')
    await expect.soft(heading(page, /^Authorised signatories$/i)).toBeVisible()
    // the card itself (not an enclosing list item); SIGNER carries a per-run id so it is unique
    const card = () => page.getByTestId(/^authority-/).filter({ has: page.getByRole('heading', { name: SIGNER, exact: true }) })

    try {
      await rec.step('add a signatory', async () => {
        await page.getByRole('button', { name: 'Add signatory' }).click()
        const dialog = page.getByRole('dialog', { name: 'Add signatory' })
        await dialog.getByLabel('Full name').fill(SIGNER)
        await dialog.getByLabel('Designation').fill('Principal')
        await expect.soft(dialog.getByLabel(/ID cards/)).toBeDisabled()
        await rec.snap(page, 'add-form')
        await dialog.getByRole('button', { name: 'Save' }).click()
        await expect.soft(card()).toBeVisible()
        await expect.soft(card().getByText('No signature yet')).toBeVisible()
      })
      await rec.snap(page, 'signatory-added')

      await rec.step('draw a signature, consent, save', async () => {
        await page.getByRole('button', { name: `Add signature for ${SIGNER}` }).click()
        const dialog = page.getByRole('dialog', { name: `Signature of ${SIGNER}` })
        const save = dialog.getByRole('button', { name: 'Save signature' })
        await expect.soft(save).toBeDisabled()

        const canvas = dialog.getByTestId('signature-canvas')
        const box = await canvas.boundingBox()
        if (!box) throw new Error('signature canvas has no box')
        const x = box.x + 30
        const y = box.y + box.height * 0.6
        await page.mouse.move(x, y)
        await page.mouse.down()
        for (let i = 1; i <= 12; i++) {
          await page.mouse.move(x + i * 14, y + Math.sin(i / 1.5) * 26, { steps: 3 })
        }
        await page.mouse.up()

        await expect.soft(dialog.getByTestId('signature-preview').getByRole('img')).toBeVisible()
        await expect.soft(save, 'consent still missing').toBeDisabled()
        await rec.snap(page, 'signature-drawn')
        await dialog.getByLabel(/I confirm this is the signature of/).check()
        await expect.soft(save).toBeEnabled()
        await save.click()
        await expect.soft(toast(page, /saved/i)).toBeVisible()
        await expect.soft(page.getByRole('dialog')).toHaveCount(0)
      })

      await rec.step('thumbnail appears on the card', async () => {
        const thumb = card().getByAltText(`Signature of ${SIGNER}`)
        await expect.soft(thumb).toBeVisible()
        await expect.soft(card().getByText('No signature yet')).toHaveCount(0)
      })
      await rec.snap(page, 'signature-thumbnail')
    } finally {
      await rec.step('clean up: deactivate the signatory', async () => {
        const deactivate = page.getByRole('button', { name: `Deactivate ${SIGNER}` })
        if (await deactivate.count()) {
          await deactivate.click()
          await page.getByRole('alertdialog').getByRole('button', { name: 'Deactivate' }).click()
          await expect.soft(card().getByText('Inactive')).toBeVisible()
        }
      })
      await rec.snap(page, 'signatory-deactivated')
    }
  })

  test('receipt sample PDF still renders (uses the school identity)', async ({ open }) => {
    const s = await open('admin', rec)
    const { page } = s
    await goto(page, '/admin/receipt-settings')
    await expect.soft(heading(page, /^Receipt format$/i)).toBeVisible()
    await rec.step('sample PDF is a 200 application/pdf', async () => {
      const [response] = await Promise.all([
        page.waitForResponse((r) => /\/fees\/receipt-template\/preview\//.test(r.url()) && r.request().method() !== 'OPTIONS', { timeout: 25_000 }),
        captureDownload(page, rec, 'receipt', () => page.getByRole('button', { name: /Download sample PDF/i }).click()),
      ])
      expect.soft(response.status()).toBe(200)
      expect.soft(response.headers()['content-type'] ?? '').toContain('pdf')
      const body = await response.body()
      expect.soft(body.subarray(0, 5).toString('ascii')).toBe('%PDF-')
    })
  })
})

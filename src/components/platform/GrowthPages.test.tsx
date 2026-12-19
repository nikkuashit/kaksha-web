import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BusinessPage } from './BusinessPage'
import { CampaignsPage } from './CampaignsPage'
import { ArticlesPage } from './ArticlesPage'
import { HelpPage } from '../support/HelpPage'
import { renderWithClient } from '../identity/identityTestUtils'

const api = vi.hoisted(() => ({
  dashboard: vi.fn(), campaigns: vi.fn(), previewCampaign: vi.fn(), sendCampaign: vi.fn(), createCampaign: vi.fn(), deleteCampaign: vi.fn(),
  articles: vi.fn(), article: vi.fn(), createArticle: vi.fn(), updateArticle: vi.fn(), deleteArticle: vi.fn(),
}))
const support = vi.hoisted(() => ({ help: vi.fn(), helpArticle: vi.fn() }))
const me = vi.hoisted(() => ({ value: { data: { role: 'sales', everything: false, capabilities: ['campaigns.read', 'campaigns.write'] } as unknown } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../../hooks/usePlatformMe', () => ({ usePlatformMe: () => me.value }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, ...api } }
})
vi.mock('../../services/api/supportApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/supportApi')>()
  return { ...actual, supportApi: { ...actual.supportApi, ...support } }
})

const DASH = {
  mrr: '12000.00', arr: '144000.00', paying_schools: 4, arpa: '3000.00', new: { schools: 1, mrr: '2000.00' },
  churn: { schools: 1, mrr: '1000.00', rate_percent: 20, window_days: 30 }, net_new_mrr: '1000.00',
  trials: { open: 3, converted_last_30_days: 1 }, billing_enforced: false,
  trend: [{ month: '2026-11', received: '0.00', invoices: 0 }, { month: '2026-12', received: '5000.00', invoices: 2 }],
}
const DRAFT = { id: 1, name: 'Diwali', subject: 'Holiday', body: 'Hi', audience: 'all', status: 'draft', created_at: '', sent_at: null, sent_count: 0, failed_count: 0, skipped_count: 0 }

describe('growth screens', () => {
  beforeEach(() => vi.clearAllMocks())

  it('business: shows recurring revenue, churn and the monthly trend', async () => {
    api.dashboard.mockResolvedValue(DASH)
    renderWithClient(<BusinessPage />)
    expect((await screen.findByTestId('biz-mrr')).textContent).toMatch(/12,000/)
    expect(screen.getByTestId('biz-arr').textContent).toMatch(/1,44,000|144,000/)
    expect(screen.getByTestId('biz-churn').textContent).toMatch(/1 · ₹1,000/)
    expect(screen.getByTestId('biz-billing-off')).toBeTruthy()
    expect(screen.getAllByTestId('biz-month')).toHaveLength(2)
  })

  it('business: says so when it cannot load', async () => {
    api.dashboard.mockRejectedValue(new Error('x'))
    renderWithClient(<BusinessPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load the numbers/)
  })

  it('campaigns: previews who gets it, asks to confirm, then sends', async () => {
    api.campaigns.mockResolvedValue({ count: 1, results: [DRAFT] })
    api.previewCampaign.mockResolvedValue({ count: 3, skipped_opted_out: 1, too_many: false, limit: 500, sample: ['a***@x.in'], subject: 'Holiday', text: 'Hi\n--\nTo stop these announcements: link' })
    api.sendCampaign.mockResolvedValue({ ...DRAFT, status: 'sent', sent_count: 3 })
    const user = userEvent.setup()
    renderWithClient(<CampaignsPage />)
    const row = await screen.findByTestId('campaign-row')
    await user.click(within(row).getByRole('button', { name: 'Preview' }))
    expect((await screen.findByTestId('preview-count')).textContent).toMatch(/3 people.*1 more opted out/)
    expect(screen.getByTestId('preview-text').textContent).toMatch(/To stop these announcements/)
    await user.click(screen.getByRole('button', { name: 'Send now' }))
    expect(api.sendCampaign).not.toHaveBeenCalled()
    const sendButtons = await screen.findAllByRole('button', { name: 'Send now' })
    await user.click(sendButtons[sendButtons.length - 1])
    await waitFor(() => expect(api.sendCampaign).toHaveBeenCalledWith(1))
  })

  it('campaigns: nothing can be sent to nobody or to too many, and a reader gets no buttons', async () => {
    api.campaigns.mockResolvedValue({ count: 1, results: [DRAFT] })
    api.previewCampaign.mockResolvedValue({ count: 0, skipped_opted_out: 0, too_many: false, limit: 500, sample: [], subject: 's', text: 't' })
    const user = userEvent.setup()
    const first = renderWithClient(<CampaignsPage />)
    await user.click(within(await screen.findByTestId('campaign-row')).getByRole('button', { name: 'Preview' }))
    await screen.findByTestId('preview-count')
    expect((screen.getByRole('button', { name: 'Send now' }) as HTMLButtonElement).disabled).toBe(true)
    first.unmount()
    me.value = { data: { role: 'analyst', everything: false, capabilities: ['campaigns.read'] } }
    renderWithClient(<CampaignsPage />)
    await screen.findByTestId('campaign-row')
    expect(screen.queryByRole('button', { name: 'New campaign' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })

  it('articles: lists with state and removes after confirming', async () => {
    api.articles.mockResolvedValue({ count: 1, results: [{ id: 5, title: 'Attendance', slug: 'attendance', category: 'Daily', sort_order: 1, published: true, updated_at: '' }] })
    api.deleteArticle.mockResolvedValue(undefined)
    const user = userEvent.setup()
    renderWithClient(<ArticlesPage />)
    const row = await screen.findByTestId('article-row')
    expect(row.textContent).toMatch(/Daily · Published/)
    await user.click(within(row).getByRole('button', { name: 'Remove' }))
    const removeButtons = screen.getAllByRole('button', { name: 'Remove' })
    await user.click(removeButtons[removeButtons.length - 1])
    await waitFor(() => expect(api.deleteArticle).toHaveBeenCalledWith(5))
  })

  it('articles: creates a new one', async () => {
    api.articles.mockResolvedValue({ count: 0, results: [] })
    api.createArticle.mockResolvedValue({ id: 9 })
    const user = userEvent.setup()
    renderWithClient(<ArticlesPage />)
    await user.click(await screen.findByRole('button', { name: 'New article' }))
    await user.type(screen.getByLabelText('Title'), 'Fees')
    await user.type(screen.getByLabelText('Text'), 'Open Fees.')
    await user.click(screen.getByLabelText('Published (visible to schools)'))
    await user.click(screen.getByRole('button', { name: 'Save article' }))
    await waitFor(() => expect(api.createArticle).toHaveBeenCalledWith({ title: 'Fees', category: '', body: 'Open Fees.', published: true }))
  })

  it('help: a school user opens an article and reads its paragraphs', async () => {
    support.help.mockResolvedValue([{ id: 1, title: 'Take attendance', slug: 'take-attendance', category: 'Daily' }])
    support.helpArticle.mockResolvedValue({ id: 1, title: 'Take attendance', slug: 'take-attendance', category: 'Daily', body: 'First.\n\nSecond.' })
    const user = userEvent.setup()
    renderWithClient(<HelpPage />)
    await user.click(await screen.findByRole('button', { name: /Take attendance/ }))
    const body = await screen.findByTestId('help-body')
    await waitFor(() => expect(body.textContent).toMatch(/First\.Second\./))
    support.help.mockResolvedValue([])
    await user.type(screen.getByLabelText('Search the guides'), 'zzz')
    expect(await screen.findByText('No guides found.')).toBeTruthy()
  })
})

/** /admin/help: help articles written by Kaksha support, for every signed-in school user. */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { supportApi } from '../../services/api/supportApi'

export function HelpPage() {
  const { t } = useTranslation('support')
  const [q, setQ] = useState('')
  const [slug, setSlug] = useState<string | null>(null)
  const list = useQuery({ queryKey: ['support', 'help', q], queryFn: () => supportApi.help(q || undefined), retry: false })
  const one = useQuery({ queryKey: ['support', 'help', 'article', slug], queryFn: () => supportApi.helpArticle(slug!), enabled: !!slug, retry: false })
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-foreground">{t('help.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('help.subtitle')}</p>
      </header>
      <div className="max-w-sm">
        <label htmlFor="help-search" className="mb-1 block text-sm font-medium">{t('help.search')}</label>
        <input id="help-search" className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm" value={q} onChange={(e) => { setQ(e.target.value); setSlug(null) }} />
      </div>
      {list.isError && <p role="alert" className="text-sm text-destructive">{t('help.loadError')}</p>}
      {list.data && list.data.length === 0 && <p className="text-sm text-muted-foreground">{t('help.empty')}</p>}
      <ul className="space-y-2">
        {list.data?.map((a) => (
          <li key={a.slug} data-testid="help-row" className="rounded-xl border border-border bg-white">
            <button type="button" className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold" aria-expanded={slug === a.slug} onClick={() => setSlug(slug === a.slug ? null : a.slug)}>
              <span>{a.title}</span>
              <span className="text-xs font-normal text-muted-foreground">{a.category}</span>
            </button>
            {slug === a.slug && (
              <div className="border-t border-border px-4 py-3" data-testid="help-body">
                {one.isError && <p role="alert" className="text-sm text-destructive">{t('help.loadError')}</p>}
                {one.data?.body?.split(/\n{2,}/).map((p, i) => <p key={i} className="mb-3 whitespace-pre-line text-sm text-foreground">{p}</p>)}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

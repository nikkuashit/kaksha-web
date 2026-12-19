/** Company console > Help articles: the knowledge base shown inside every school's app. */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { platformApi, type Article } from '../../services/api/platformApi'
import { serverMessage } from '../identity/serverMessage'
import { useConfirm } from '../ui/confirm-dialog'
import { ErrorLine, Field, PageHeader, card, ghost, inputClass, primary } from './platformUi'

const KEY = ['platform', 'articles']

function Editor({ article, onDone }: { article: Article | null; onDone: () => void }) {
  const { t } = useTranslation('platform')
  const qc = useQueryClient()
  const { data: full } = useQuery({ queryKey: [...KEY, article?.id], queryFn: () => platformApi.article(article!.id), enabled: !!article, retry: false })
  const [edits, setEdits] = useState<{ title?: string; category?: string; body?: string; published?: boolean }>({})
  const [problem, setProblem] = useState<string | null>(null)
  const shown = { title: '', category: '', body: '', published: false, ...(article ? { title: article.title, category: article.category, published: article.published, body: full?.body ?? '' } : {}), ...edits }
  const save = useMutation({
    mutationFn: () => (article ? platformApi.updateArticle(article.id, edits) : platformApi.createArticle(shown)),
    onSuccess: () => { toast.success(t('articles.saved')); void qc.invalidateQueries({ queryKey: KEY }); onDone() },
    onError: (err) => setProblem(serverMessage(err) ?? t('articles.failed')),
  })
  return (
    <form className={`${card} space-y-3`} aria-labelledby="art-edit-title" onSubmit={(e) => { e.preventDefault(); setProblem(null); save.mutate() }}>
      <h2 id="art-edit-title" className="text-base font-semibold">{article ? t('articles.edit') : t('articles.new')}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="ar-title" label={t('articles.titleLabel')}><input id="ar-title" className={inputClass} value={shown.title} onChange={(e) => setEdits({ ...edits, title: e.target.value })} required /></Field>
        <Field id="ar-cat" label={t('articles.category')}><input id="ar-cat" className={inputClass} value={shown.category} onChange={(e) => setEdits({ ...edits, category: e.target.value })} /></Field>
      </div>
      <Field id="ar-body" label={t('articles.body')} help={t('articles.bodyHelp')}><textarea id="ar-body" rows={10} className={inputClass} value={shown.body} onChange={(e) => setEdits({ ...edits, body: e.target.value })} required /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={shown.published} onChange={(e) => setEdits({ ...edits, published: e.target.checked })} />{t('articles.publish')}</label>
      <ErrorLine message={problem} />
      <div className="flex gap-2">
        <button type="submit" className={primary} disabled={save.isPending || (!!article && !full)}>{t('articles.save')}</button>
        <button type="button" className={ghost} onClick={onDone}>{t('leads.add.cancel')}</button>
      </div>
    </form>
  )
}

export function ArticlesPage() {
  const { t } = useTranslation('platform')
  const qc = useQueryClient()
  const { confirm, dialog } = useConfirm()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Article | 'new' | null>(null)
  const { data, isError } = useQuery({ queryKey: [...KEY, 'list', q], queryFn: () => platformApi.articles(q || undefined), retry: false })
  const remove = useMutation({
    mutationFn: (id: number) => platformApi.deleteArticle(id),
    onSuccess: () => { toast.success(t('articles.removed')); void qc.invalidateQueries({ queryKey: KEY }) },
    onError: (err) => toast.error(serverMessage(err) ?? t('articles.failed')),
  })
  const ask = async (a: Article) => {
    if (await confirm({ title: t('articles.removeTitle'), description: t('articles.removeBody', { title: a.title }), confirmLabel: t('articles.remove') })) {remove.mutate(a.id)}
  }
  return (
    <div className="space-y-5">
      <PageHeader title={t('articles.title')} subtitle={t('articles.subtitle')}
        actions={!editing ? <button type="button" className={primary} onClick={() => setEditing('new')}>{t('articles.new')}</button> : undefined} />
      {editing && <Editor key={editing === 'new' ? 'new' : editing.id} article={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
      <div className="max-w-sm"><Field id="ar-search" label={t('articles.search')}><input id="ar-search" className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} /></Field></div>
      <ErrorLine message={isError ? t('articles.loadError') : null} />
      {data && data.results.length === 0 && <p className="text-sm text-muted-foreground">{t('articles.empty')}</p>}
      <ul className="space-y-2">
        {data?.results.map((a) => (
          <li key={a.id} data-testid="article-row" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-white px-4 py-3">
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{a.title}</span>
              <span className="block text-xs text-muted-foreground">{a.category || t('articles.noCategory')} · {a.published ? t('articles.published') : t('articles.draft')}</span>
            </span>
            <span className="flex gap-2">
              <button type="button" className={ghost} onClick={() => setEditing(a)}>{t('articles.edit')}</button>
              <button type="button" className={ghost} disabled={remove.isPending} onClick={() => void ask(a)}>{t('articles.remove')}</button>
            </span>
          </li>
        ))}
      </ul>
      {dialog}
    </div>
  )
}

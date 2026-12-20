/** "Saved views" for a list screen: apply one, save the current filters under a name, rename or remove. Private to the person. */
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Bookmark, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { prefsApi, type SavedViewRow, type SavedViewScreen } from '../../services/api/prefsApi'
import { serverMessage } from '../identity/serverMessage'

interface Props {
  screen: SavedViewScreen
  /** The filters on screen right now (empty ones left out). */
  current: Record<string, string>
  /** Put a saved view's filters on screen (every filter the view does not mention is cleared). */
  onApply: (params: Record<string, string>) => void
}

export function SavedViewsMenu({ screen, current, onApply }: Props) {
  const { t } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const [views, setViews] = useState<SavedViewRow[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [name, setName] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null)
  const hasFilters = Object.keys(current).length > 0

  const load = useCallback(() => {
    prefsApi.savedViews(screen).then((rows) => { setViews(rows); setFailed(false) }).catch(() => setFailed(true))
  }, [screen])
  useEffect(() => { if (open) {load()} }, [open, load])

  const save = async () => {
    setProblem(null)
    try {
      const row = await prefsApi.createSavedView(screen, name, current)
      setViews((prev) => [...(prev ?? []), row].sort((a, b) => a.name.localeCompare(b.name)))
      setName('')
      toast.success(t('savedViews.saved'))
    } catch (err) {
      setProblem(serverMessage(err) ?? t('savedViews.failed'))
    }
  }
  const rename = async () => {
    if (!renaming) {return}
    try {
      const row = await prefsApi.renameSavedView(renaming.id, renaming.name)
      setViews((prev) => (prev ?? []).map((v) => (v.id === row.id ? row : v)))
      setRenaming(null)
    } catch (err) {
      toast.error(serverMessage(err) ?? t('savedViews.failed'))
    }
  }
  const remove = async (view: SavedViewRow) => {
    try {
      await prefsApi.deleteSavedView(view.id)
      setViews((prev) => (prev ?? []).filter((v) => v.id !== view.id))
    } catch (err) {
      toast.error(serverMessage(err) ?? t('savedViews.failed'))
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-4 py-2.5 border border-border font-medium rounded-lg hover:bg-muted transition-colors">
        <Bookmark className="w-5 h-5" aria-hidden />
        {t('savedViews.button')}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('savedViews.title')}</DialogTitle>
            <DialogDescription>{t('savedViews.help')}</DialogDescription>
          </DialogHeader>

          {failed && <p role="alert" className="text-sm text-destructive">{t('savedViews.loadError')}</p>}
          {views && views.length === 0 && <p className="text-sm text-muted-foreground">{t('savedViews.none')}</p>}
          <ul className="space-y-2">
            {views?.map((v) => (
              <li key={v.id} data-testid="saved-view" className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                {renaming?.id === v.id ? (
                  <>
                    <input aria-label={t('savedViews.newName')} className="min-w-0 flex-1 rounded border border-border px-2 py-1 text-sm" value={renaming.name}
                      onChange={(e) => setRenaming({ id: v.id, name: e.target.value })} maxLength={60} />
                    <Button size="sm" onClick={() => void rename()}>{t('save')}</Button>
                  </>
                ) : (
                  <>
                    <button type="button" className="min-w-0 flex-1 truncate text-left text-sm font-medium hover:underline"
                      onClick={() => { onApply(v.params); setOpen(false) }}>{v.name}</button>
                    <span className="flex flex-shrink-0 gap-1">
                      <button type="button" aria-label={t('savedViews.rename', { name: v.name })} className="rounded p-1.5 hover:bg-muted" onClick={() => setRenaming({ id: v.id, name: v.name })}><Pencil className="w-4 h-4" /></button>
                      <button type="button" aria-label={t('savedViews.remove', { name: v.name })} className="rounded p-1.5 hover:bg-muted" onClick={() => void remove(v)}><Trash2 className="w-4 h-4" /></button>
                    </span>
                  </>
                )}
              </li>
            ))}
          </ul>

          <div className="space-y-2 border-t border-border pt-3">
            <label htmlFor="saved-view-name" className="block text-sm font-medium">{t('savedViews.saveCurrent')}</label>
            {!hasFilters && <p className="text-xs text-muted-foreground">{t('savedViews.setFirst')}</p>}
            <div className="flex gap-2">
              <input id="saved-view-name" className="min-w-0 flex-1 rounded-lg border border-border px-3 py-2 text-sm" value={name} maxLength={60}
                placeholder={t('savedViews.namePlaceholder')} onChange={(e) => setName(e.target.value)} />
              <Button disabled={!hasFilters || !name.trim()} onClick={() => void save()}>{t('savedViews.saveButton')}</Button>
            </div>
            {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>{t('close')}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

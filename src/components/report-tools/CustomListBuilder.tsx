/**
 * Custom list builder: pick what to list (students, staff, parents, fee dues), tick columns,
 * set filters, preview, save for later (private or shared with the school), and export.
 * Only keys the API's catalog offers can be chosen; the API validates them again.
 */
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Loader2, Save, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import {
  reportToolsError, type CatalogFilter, type ListPreview, type SavedList,
} from '@/services/api/reportToolsApi'
import {
  useDeleteList, useExportList, useListCatalog, usePreviewList, useSaveList, useSavedLists,
} from '@/hooks/useReportTools'
import { ExportControls } from './ExportControls'
import {
  buildDefinition, filtersFromDefinition, toggleColumn, type FilterValues,
} from './customListState'

const field = 'px-3 py-2 border border-border rounded-lg text-sm bg-white'

function FilterInput({ f, value, onChange }: { f: CatalogFilter; value: string | boolean | undefined; onChange: (v: string | boolean) => void }) {
  const id = `cl-f-${f.key}`
  if (f.kind === 'bool') {
    return (
      <label className="flex items-center gap-2 text-sm pb-2">
        <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} />
        {f.label}
      </label>
    )
  }
  return (
    <div>
      <label htmlFor={id} className="block text-sm mb-1.5">{f.label}</label>
      {f.kind === 'choice' && f.choices ? (
        <select id={id} className={field} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}>
          <option value="" />
          {f.choices.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      ) : (
        <input
          id={id}
          className={field}
          type={f.kind === 'date' ? 'date' : f.kind === 'number' ? 'number' : 'text'}
          placeholder={f.kind === 'uuid' ? 'id' : undefined}
          value={String(value ?? '')}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  )
}

export function CustomListBuilder() {
  const { t } = useTranslation(['reportTools', 'common'])
  const catalog = useListCatalog()
  const saved = useSavedLists()
  const preview = usePreviewList()
  const save = useSaveList()
  const remove = useDeleteList()
  const exporter = useExportList()

  const [entityKey, setEntityKey] = useState('')
  const [columns, setColumns] = useState<string[]>([])
  const [filters, setFilters] = useState<FilterValues>({})
  const [name, setName] = useState('')
  const [shared, setShared] = useState(false)
  const [editing, setEditing] = useState<SavedList | null>(null)
  const [result, setResult] = useState<ListPreview | null>(null)

  const entities = useMemo(() => catalog.data ?? [], [catalog.data])
  const entity = entities.find((e) => e.key === entityKey)
  useEffect(() => {
    if (!entityKey && entities.length > 0) {setEntityKey(entities[0].key)}
  }, [entities, entityKey])

  const definition = buildDefinition(entity, columns, filters)

  const pickEntity = (key: string) => {
    setEntityKey(key); setColumns([]); setFilters({}); setResult(null); setEditing(null)
  }

  const runPreview = async () => {
    if (!definition) {return}
    try {
      setResult(await preview.mutateAsync(definition))
    } catch (err) {
      toast.error(reportToolsError(err))
    }
  }

  const saveList = async () => {
    if (!definition || !name.trim()) {return}
    try {
      const s = await save.mutateAsync({ body: { ...definition, name: name.trim(), is_shared: shared }, id: editing?.id })
      setEditing(s)
      toast.success(t('lists.saved'))
    } catch (err) {
      toast.error(reportToolsError(err))
    }
  }

  const load = (s: SavedList) => {
    setEntityKey(s.entity); setColumns(s.columns); setFilters(filtersFromDefinition(s.filters))
    setName(s.name); setShared(s.is_shared); setEditing(s); setResult(null)
  }

  const del = async (s: SavedList) => {
    try {
      await remove.mutateAsync(s.id)
      if (editing?.id === s.id) {setEditing(null)}
      toast.success(t('lists.deleted'))
    } catch (err) {
      toast.error(reportToolsError(err))
    }
  }

  if (catalog.isLoading) {
    return <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{t('common:loading')}</p>
  }
  if (catalog.isError) {
    return <ErrorState description={reportToolsError(catalog.error)} onRetry={() => void catalog.refetch()} retryLabel={t('common:retry')} />
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <div className="space-y-5 min-w-0">
        <section className="bg-white rounded-lg border border-border p-4 space-y-4">
          <div>
            <label htmlFor="cl-entity" className="block text-sm font-medium mb-1.5">{t('lists.entity')}</label>
            <select id="cl-entity" className={field} value={entityKey} onChange={(e) => pickEntity(e.target.value)}>
              {entities.map((e) => <option key={e.key} value={e.key}>{e.label}</option>)}
            </select>
          </div>
          {entity && (
            <>
              <fieldset>
                <legend className="text-sm font-medium mb-2">{t('lists.columns')}</legend>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {entity.columns.map((c) => (
                    <label key={c.key} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={columns.includes(c.key)} onChange={() => setColumns(toggleColumn(columns, c.key))} />
                      {c.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="text-sm font-medium mb-2">{t('lists.filters')}</legend>
                <div className="flex flex-wrap items-end gap-4">
                  {entity.filters.map((f) => (
                    <FilterInput key={f.key} f={f} value={filters[f.key]} onChange={(v) => setFilters({ ...filters, [f.key]: v })} />
                  ))}
                </div>
              </fieldset>
            </>
          )}
          <div className="flex flex-wrap items-end gap-3">
            <Button type="button" size="sm" disabled={!definition || preview.isPending} onClick={() => void runPreview()}>
              {preview.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}{t('lists.run')}
            </Button>
            <div>
              <label htmlFor="cl-name" className="block text-sm mb-1.5">{t('lists.name')}</label>
              <input id="cl-name" className={`${field} w-56`} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-sm pb-2">
              <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
              {t('lists.share')}
            </label>
            <Button type="button" size="sm" variant="outline" disabled={!definition || !name.trim() || save.isPending} onClick={() => void saveList()}>
              <Save aria-hidden="true" />{editing ? t('lists.update') : t('lists.save')}
            </Button>
          </div>
        </section>

        {definition && (
          <ExportControls
            onExport={(format, watermark) => exporter.mutateAsync({
              target: editing && !hasChanged(editing, definition) ? { list_id: editing.id } : definition,
              format, watermark, title: name.trim() || undefined,
            })}
          />
        )}

        {result && (
          <section className="bg-white rounded-lg border border-border overflow-x-auto" aria-label={t('lists.preview')}>
            <p className="px-3 py-2 text-xs text-muted-foreground">
              {t('lists.total', { count: result.total })}{result.truncated ? ` ${t('lists.truncated', { shown: result.rows.length })}` : ''}
            </p>
            <table className="w-full text-sm">
              <thead className="bg-muted text-left">
                <tr>{result.columns.map((c) => <th key={c} scope="col" className="px-3 py-2 font-medium">{c}</th>)}</tr>
              </thead>
              <tbody>
                {result.rows.length === 0 && <tr><td className="px-3 py-6 text-center text-muted-foreground" colSpan={result.columns.length}>{t('lists.empty')}</td></tr>}
                {result.rows.map((row, i) => (
                  <tr key={i} className="border-t border-border">
                    {row.map((v, j) => <td key={j} className="px-3 py-2">{v === null ? '' : String(v)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>

      <aside className="bg-white rounded-lg border border-border p-4 h-fit space-y-3" aria-label={t('lists.savedLists')}>
        <h2 className="text-sm font-semibold">{t('lists.savedLists')}</h2>
        {saved.data && saved.data.length === 0 && <p className="text-sm text-muted-foreground">{t('lists.noneSaved')}</p>}
        <ul className="space-y-2">
          {(saved.data ?? []).map((s) => (
            <li key={s.id} className="flex items-start gap-2">
              <button type="button" onClick={() => load(s)} className="flex-1 text-left text-sm text-primary hover:underline">
                {s.name}
                <span className="block text-xs text-muted-foreground">{s.is_shared ? t('lists.sharedBy', { name: s.owner_name }) : t('lists.private')}</span>
              </button>
              <button type="button" aria-label={`${t('lists.delete')} ${s.name}`} onClick={() => void del(s)} className="p-1 text-muted-foreground hover:text-red-600">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}

function hasChanged(saved: SavedList, def: { entity: string; columns: string[]; filters: Record<string, unknown> }) {
  return saved.entity !== def.entity
    || JSON.stringify(saved.columns) !== JSON.stringify(def.columns)
    || JSON.stringify(saved.filters) !== JSON.stringify(def.filters)
}

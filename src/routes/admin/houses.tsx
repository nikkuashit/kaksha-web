/**
 * Admin Houses and sports: leaderboard, houses, student assignment (bulk and
 * automatic), the house points ledger and sports/cultural events with results.
 */
import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Plus, Trophy } from 'lucide-react'
import { toast } from 'sonner'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { ColourDot, Field } from '../../components/admin/campus/campusUi'
import { btnGhost, btnPrimary, inputClass, today } from '../../components/admin/campus/campusUtils'
import { UnassignedStudentList } from '../../components/admin/campus/UnassignedStudentList'
import { StudentPicker, type PickedStudent } from '../../components/admin/campus/StudentPicker'
import { useGrades, useSections } from '../../hooks/useAcademics'
import { formatPointsScheme, housesApi, parsePointsScheme, type House, type HouseEvent } from '../../services/api/housesApi'
import { getApiErrorMessage } from '../../services/api/hrApi'

export const Route = createFileRoute('/admin/houses')({
  component: HousesPage,
})

type Tab = 'leaderboard' | 'houses' | 'members' | 'points' | 'events'

function listOf<T>(data: unknown): T[] {
  if (Array.isArray(data)) {return data as T[]}
  const r = (data as { results?: T[] } | undefined)?.results
  return Array.isArray(r) ? r : []
}

function HousesPage() {
  const { t } = useTranslation('campus')
  const [tab, setTab] = useState<Tab>('leaderboard')
  const tabs: Tab[] = ['leaderboard', 'houses', 'members', 'points', 'events']
  const label: Record<Tab, string> = {
    leaderboard: t('houses.tabLeaderboard'), houses: t('houses.tabHouses'), members: t('houses.tabMembers'),
    points: t('houses.tabPoints'), events: t('houses.tabEvents'),
  }
  return (
    <AdminLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-1">{t('houses.title')}</h1>
          <p className="text-muted-foreground">{t('houses.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2" role="tablist">
          {tabs.map((id) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`px-4 py-2 rounded-lg text-sm ${tab === id ? 'bg-primary text-primary-foreground' : 'border border-border'}`}>{label[id]}</button>
          ))}
        </div>
        {tab === 'leaderboard' && <LeaderboardTab />}
        {tab === 'houses' && <HousesTab />}
        {tab === 'members' && <MembersTab />}
        {tab === 'points' && <PointsTab />}
        {tab === 'events' && <EventsTab />}
      </div>
    </AdminLayout>
  )
}

function useHouses() {
  return useQuery({ queryKey: ['houses', 'list'], queryFn: () => housesApi.listHouses() })
}

function LeaderboardTab() {
  const { t } = useTranslation('campus')
  const { data } = useQuery({ queryKey: ['houses', 'leaderboard'], queryFn: () => housesApi.leaderboard() })
  if (!data?.length) {return <p className="text-muted-foreground">{t('houses.noHouses')}</p>}
  const max = Math.max(1, ...data.map((r) => r.points))
  return (
    <ol className="space-y-3" data-testid="leaderboard">
      {data.map((r) => (
        <li key={r.id} className="bg-white rounded-lg border border-border p-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-semibold">
              {r.rank === 1 && <Trophy className="w-4 h-4 text-amber-500" />}
              #{r.rank} <ColourDot colour={r.colour} /> {r.name}
            </span>
            <span className="font-bold">{t('houses.pointsLabel', { points: r.points })}</span>
          </div>
          <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${Math.max(0, (r.points / max) * 100)}%`, backgroundColor: r.colour }} />
          </div>
          <p className="text-xs text-muted-foreground mt-1">{t('houses.members')}: {r.members}{r.motto ? ` | ${r.motto}` : ''}</p>
        </li>
      ))}
    </ol>
  )
}

function HousesTab() {
  const { t } = useTranslation('campus')
  const qc = useQueryClient()
  const houses = useHouses()
  const [editing, setEditing] = useState<{ id?: string; name: string; colour: string; motto: string } | null>(null)
  const refresh = () => qc.invalidateQueries({ queryKey: ['houses'] })
  const save = useMutation({
    mutationFn: () => housesApi.saveHouse({ name: editing!.name, colour: editing!.colour, motto: editing!.motto }, editing!.id),
    onSuccess: () => { toast.success(t('common.saved')); setEditing(null); void refresh() },
    onError: (e) => toast.error(getApiErrorMessage(e, t('common.failed'))),
  })
  const remove = useMutation({
    mutationFn: (h: House) => housesApi.deactivateHouse(h.id),
    onSuccess: () => refresh(),
    onError: (e) => toast.error(getApiErrorMessage(e, t('common.failed'))),
  })
  return (
    <div className="space-y-4">
      <button className={btnPrimary} onClick={() => setEditing({ name: '', colour: '#dc2626', motto: '' })}><Plus className="w-4 h-4" /> {t('houses.newHouse')}</button>
      {editing && (
        <form className="bg-white rounded-lg border border-border p-4 grid grid-cols-1 md:grid-cols-3 gap-3" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
          <Field label={t('common.name')}><input required className={inputClass} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
          <Field label={t('houses.colour')}><input type="color" className="h-10 w-full" value={editing.colour} onChange={(e) => setEditing({ ...editing, colour: e.target.value })} /></Field>
          <Field label={t('houses.motto')}><input className={inputClass} value={editing.motto} onChange={(e) => setEditing({ ...editing, motto: e.target.value })} /></Field>
          <div className="md:col-span-3 flex gap-2">
            <button type="submit" className={btnPrimary} disabled={save.isPending}>{t('common.save')}</button>
            <button type="button" className={btnGhost} onClick={() => setEditing(null)}>{t('common.cancel')}</button>
          </div>
        </form>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {(houses.data ?? []).filter((h) => h.is_active).map((h) => (
          <div key={h.id} className="bg-white rounded-lg border border-border p-4" style={{ borderLeft: `6px solid ${h.colour}` }}>
            <div className="flex justify-between">
              <p className="font-semibold">{h.name}</p>
              <p className="text-sm">{t('houses.pointsLabel', { points: h.total_points })}</p>
            </div>
            <p className="text-sm text-muted-foreground">{h.motto || '-'}</p>
            <p className="text-xs mt-1">{t('houses.members')}: {h.member_count}{h.house_master_name ? ` | ${t('houses.houseMaster')}: ${h.house_master_name}` : ''}</p>
            <div className="mt-2 space-x-3 text-sm">
              <button className="text-primary" onClick={() => setEditing({ id: h.id, name: h.name, colour: h.colour, motto: h.motto })}>{t('common.edit')}</button>
              <button className="text-red-600" onClick={() => remove.mutate(h)}>{t('common.remove')}</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ClassFilter({ grade, section, onGrade, onSection }: { grade: string; section: string; onGrade: (v: string) => void; onSection: (v: string) => void }) {
  const { t } = useTranslation('campus')
  const grades = listOf<{ id: string; name: string }>(useGrades().data)
  const sections = listOf<{ id: string; name: string; full_name?: string; grade?: string }>(useSections(grade ? { grade } : undefined).data)
  return (
    <>
      <select className={inputClass} value={grade} onChange={(e) => { onGrade(e.target.value); onSection('') }}>
        <option value="">{t('common.allClasses')}</option>
        {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
      </select>
      <select className={inputClass} value={section} onChange={(e) => onSection(e.target.value)}>
        <option value="">{t('common.allSections')}</option>
        {sections.map((s) => <option key={s.id} value={s.id}>{s.full_name ?? s.name}</option>)}
      </select>
    </>
  )
}

function MembersTab() {
  const { t } = useTranslation('campus')
  const qc = useQueryClient()
  const houses = useHouses()
  const [grade, setGrade] = useState('')
  const [section, setSection] = useState('')
  const [target, setTarget] = useState('')
  const [byGender, setByGender] = useState(true)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [preview, setPreview] = useState<Record<string, number> | null>(null)
  const params = { grade: grade || undefined, section: section || undefined }
  const unassigned = useQuery({ queryKey: ['houses', 'unassigned', params], queryFn: () => housesApi.listUnassigned(params) })
  const members = useQuery({ queryKey: ['houses', 'members', params], queryFn: () => housesApi.listMembers(params) })
  const done = () => { setSelected(new Set()); setPreview(null); void qc.invalidateQueries({ queryKey: ['houses'] }) }
  const fail = (e: unknown) => toast.error(getApiErrorMessage(e, t('common.failed')))
  const assign = useMutation({ mutationFn: () => housesApi.assign(target, [...selected]), onSuccess: done, onError: fail })
  const unassign = useMutation({ mutationFn: (id: string) => housesApi.unassign([id]), onSuccess: done, onError: fail })
  const auto = useMutation({
    mutationFn: (previewOnly: boolean) => housesApi.autoAssign({ ...params, by_gender: byGender, preview: previewOnly }),
    onSuccess: (r) => {
      if (r.preview) {setPreview(r.distribution); toast.info(t('houses.autoPreview'))} else {toast.success(t('houses.autoResult', { count: r.assigned })); done()}
    },
    onError: fail,
  })
  const rows = unassigned.data?.results ?? []
  const hasHouses = (houses.data ?? []).some((h) => h.is_active)
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) {n.delete(id)} else {n.add(id)} return n })
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3"><ClassFilter grade={grade} section={section} onGrade={setGrade} onSection={setSection} /></div>
      <div className="bg-white rounded-lg border border-border p-4 space-y-3">
        <p className="text-sm text-muted-foreground">{t('houses.autoHelp')}</p>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={byGender} onChange={(e) => setByGender(e.target.checked)} /> {t('houses.byGender')}</label>
        <div className="flex gap-2">
          <button className={btnGhost} onClick={() => auto.mutate(true)} disabled={auto.isPending || !hasHouses}>{t('houses.preview')}</button>
          <button className={btnPrimary} onClick={() => auto.mutate(false)} disabled={auto.isPending || rows.length === 0 || !hasHouses}>{t('houses.autoAssign')}</button>
        </div>
        {houses.isSuccess && !hasHouses && <p className="text-sm text-amber-700" data-testid="auto-no-houses">{t('houses.noHousesForAuto', 'Create at least one active house first (Houses tab).')}</p>}
        {preview && <p className="text-sm" data-testid="auto-preview">{Object.entries(preview).map(([n, c]) => `${n}: ${c}`).join(' | ')}</p>}
      </div>
      <div className="bg-white rounded-lg border border-border p-4 space-y-3">
        <h2 className="font-semibold">{t('houses.unassigned')} ({unassigned.data?.count ?? 0})</h2>
        <UnassignedStudentList rows={rows} selected={selected} onToggle={toggle} onSelectAll={(ids) => setSelected(new Set(ids))} />
        <div className="flex flex-wrap gap-2 items-center">
          <select className={`${inputClass} max-w-xs`} value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">{t('houses.assignTo')}</option>
            {(houses.data ?? []).filter((h) => h.is_active).map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
          <button className={btnPrimary} disabled={!target || selected.size === 0 || assign.isPending} onClick={() => assign.mutate()}>{t('houses.assign')} ({selected.size})</button>
        </div>
      </div>
      <div className="bg-white rounded-lg border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left"><tr><th className="p-3">{t('common.student')}</th><th className="p-3">{t('common.class')}</th><th className="p-3">{t('common.house')}</th><th className="p-3" /></tr></thead>
          <tbody>
            {(members.data ?? []).map((m) => (
              <tr key={m.id} className="border-t border-border">
                <td className="p-3">{m.student_name}</td><td className="p-3">{m.section_name}</td>
                <td className="p-3"><ColourDot colour={m.house_colour} /> {m.house_name}</td>
                <td className="p-3 text-right"><button className="text-red-600" onClick={() => unassign.mutate(m.student)}>{t('common.remove')}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function PointsTab() {
  const { t } = useTranslation('campus')
  const qc = useQueryClient()
  const houses = useHouses()
  const [form, setForm] = useState({ house: '', points: '', reason: '', date: today() })
  const entries = useQuery({ queryKey: ['houses', 'points'], queryFn: () => housesApi.listPoints() })
  const add = useMutation({
    mutationFn: () => housesApi.addPoints({ house: form.house, points: Number(form.points), reason: form.reason, date: form.date }),
    onSuccess: () => { toast.success(t('common.saved')); setForm({ ...form, points: '', reason: '' }); void qc.invalidateQueries({ queryKey: ['houses'] }) },
    onError: (e) => toast.error(getApiErrorMessage(e, t('common.failed'))),
  })
  const del = useMutation({
    mutationFn: (id: string) => housesApi.deletePoints(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['houses'] }),
    onError: (e) => toast.error(getApiErrorMessage(e, t('common.failed'))),
  })
  const valid = form.house && /^-?\d+$/.test(form.points) && Number(form.points) !== 0 && form.reason.trim()
  return (
    <div className="space-y-4">
      <form className="bg-white rounded-lg border border-border p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end" onSubmit={(e) => { e.preventDefault(); if (valid) {add.mutate()} }}>
        <Field label={t('common.house')}>
          <select className={inputClass} value={form.house} onChange={(e) => setForm({ ...form, house: e.target.value })}>
            <option value="" />{(houses.data ?? []).filter((h) => h.is_active).map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
        </Field>
        <Field label={t('common.points')} help={t('houses.pointsHelp')}><input type="number" step="1" className={inputClass} value={form.points} onChange={(e) => setForm({ ...form, points: e.target.value })} /></Field>
        <Field label={t('common.reason')}><input className={inputClass} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
        <Field label={t('common.date')}><input type="date" className={inputClass} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
        <button type="submit" className={btnPrimary} disabled={!valid || add.isPending}>{t('houses.addPoints')}</button>
      </form>
      <div className="bg-white rounded-lg border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left"><tr><th className="p-3">{t('common.date')}</th><th className="p-3">{t('common.house')}</th><th className="p-3 text-right">{t('common.points')}</th><th className="p-3">{t('common.reason')}</th><th className="p-3" /></tr></thead>
          <tbody>
            {(entries.data ?? []).map((e) => (
              <tr key={e.id} className="border-t border-border">
                <td className="p-3">{e.date}</td><td className="p-3"><ColourDot colour={e.house_colour} /> {e.house_name}</td>
                <td className={`p-3 text-right font-medium ${e.points < 0 ? 'text-red-600' : ''}`}>{e.points > 0 ? '+' : ''}{e.points}</td>
                <td className="p-3">{e.reason}</td>
                <td className="p-3 text-right">{e.event ? <span className="text-xs text-muted-foreground">{t('houses.eventPoints')}</span> : <button className="text-red-600" onClick={() => del.mutate(e.id)}>{t('common.remove')}</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function EventsTab() {
  const { t } = useTranslation('campus')
  const qc = useQueryClient()
  const events = useQuery({ queryKey: ['houses', 'events'], queryFn: () => housesApi.listEvents() })
  const [form, setForm] = useState({ name: '', event_type: 'sports', date: today(), venue: '', scheme: '1:10, 2:6, 3:3', participation: '0' })
  const [open, setOpen] = useState<string | null>(null)
  const schemeParsed = useMemo(() => parsePointsScheme(form.scheme), [form.scheme])
  const create = useMutation({
    mutationFn: () => housesApi.saveEvent({
      name: form.name, event_type: form.event_type as HouseEvent['event_type'], date: form.date, venue: form.venue,
      points_scheme: schemeParsed ?? {}, participation_points: Number(form.participation) || 0,
    }),
    onSuccess: () => { toast.success(t('common.saved')); setForm({ ...form, name: '' }); void qc.invalidateQueries({ queryKey: ['houses'] }) },
    onError: (e) => toast.error(getApiErrorMessage(e, t('common.failed'))),
  })
  return (
    <div className="space-y-4">
      <form className="bg-white rounded-lg border border-border p-4 grid grid-cols-1 md:grid-cols-3 gap-3" onSubmit={(e) => { e.preventDefault(); if (schemeParsed) {create.mutate()} }}>
        <Field label={t('houses.newEvent')}><input required className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label={t('houses.eventType')}>
          <select className={inputClass} value={form.event_type} onChange={(e) => setForm({ ...form, event_type: e.target.value })}>
            {(['sports', 'cultural', 'academic', 'other'] as const).map((k) => <option key={k} value={k}>{t(`houses.types.${k}`)}</option>)}
          </select>
        </Field>
        <Field label={t('common.date')}><input type="date" required className={inputClass} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
        <Field label={t('houses.venue')}><input className={inputClass} value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} /></Field>
        <Field label={t('houses.scheme')} help={schemeParsed ? t('houses.schemeHelp') : t('houses.schemeInvalid')}>
          <input className={inputClass} value={form.scheme} onChange={(e) => setForm({ ...form, scheme: e.target.value })} />
        </Field>
        <Field label={t('houses.participation')}><input type="number" min="0" className={inputClass} value={form.participation} onChange={(e) => setForm({ ...form, participation: e.target.value })} /></Field>
        <div className="md:col-span-3"><button type="submit" className={btnPrimary} disabled={!schemeParsed || create.isPending}>{t('common.add')}</button></div>
      </form>
      {events.data?.length === 0 && <p className="text-muted-foreground">{t('houses.noEvents')}</p>}
      {(events.data ?? []).map((ev) => (
        <div key={ev.id} className="bg-white rounded-lg border border-border p-4">
          <button className="w-full flex justify-between text-left" onClick={() => setOpen(open === ev.id ? null : ev.id)}>
            <span className="font-semibold">{ev.name} <span className="text-xs text-muted-foreground">{t(`houses.types.${ev.event_type}`)} | {ev.date}</span></span>
            <span className="text-sm">{ev.results_published ? t('houses.published') : `${ev.entry_count} ${t('houses.participants')}`}</span>
          </button>
          <p className="text-xs text-muted-foreground">{formatPointsScheme(ev.points_scheme)}</p>
          {open === ev.id && <EventDetail id={ev.id} />}
        </div>
      ))}
    </div>
  )
}

function EventDetail({ id }: { id: string }) {
  const { t } = useTranslation('campus')
  const qc = useQueryClient()
  const { data } = useQuery({ queryKey: ['houses', 'event', id], queryFn: () => housesApi.getEvent(id) })
  const [positions, setPositions] = useState<Record<string, string>>({})
  const refresh = () => qc.invalidateQueries({ queryKey: ['houses'] })
  const addStudent = useMutation({
    mutationFn: (s: PickedStudent) => housesApi.addParticipants(id, [s.id]),
    onSuccess: () => refresh(),
    onError: (e) => toast.error(getApiErrorMessage(e, t('common.failed'))),
  })
  const publish = useMutation({
    mutationFn: () => housesApi.publishResults(id, (data?.entries ?? []).map((e) => {
      const raw = positions[e.student] ?? (e.position ? String(e.position) : '')
      return { student: e.student, position: /^\d+$/.test(raw) && Number(raw) > 0 ? Number(raw) : null }
    })),
    onSuccess: (r) => {
      toast.success(t('houses.publishResult', { points: r.total_points }))
      if (r.students_without_house.length) {toast.warning(t('houses.withoutHouse', { count: r.students_without_house.length }))}
      void refresh()
    },
    onError: (e) => toast.error(getApiErrorMessage(e, t('common.failed'))),
  })
  return (
    <div className="mt-3 space-y-3 border-t border-border pt-3">
      <StudentPicker placeholder={t('houses.addParticipants')} onPick={(s) => addStudent.mutate(s)} />
      <table className="w-full text-sm">
        <thead className="text-left text-muted-foreground"><tr><th className="py-1">{t('common.student')}</th><th>{t('common.house')}</th><th className="w-24">{t('houses.position')}</th></tr></thead>
        <tbody>
          {(data?.entries ?? []).map((e) => (
            <tr key={e.id} className="border-t border-border">
              <td className="py-1">{e.student_name}</td><td>{e.house_name ?? '-'}</td>
              <td><input type="number" min="1" className={inputClass} value={positions[e.student] ?? (e.position ?? '')} onChange={(ev) => setPositions({ ...positions, [e.student]: ev.target.value })} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className={btnPrimary} disabled={publish.isPending || !data?.entries.length} onClick={() => publish.mutate()}>{t('houses.publish')}</button>
    </div>
  )
}

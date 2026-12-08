import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BehaviourEntryForm } from './BehaviourEntryForm'
import { BehaviourList } from './BehaviourList'

/** Behaviour tab on one student's page. */
export function BehaviourPanel({ studentId, privileged }: { studentId: string; privileged: boolean }) {
  const { t } = useTranslation('nav')
  const [adding, setAdding] = useState(false)
  return (
    <section className="bg-white rounded-lg border border-border p-4 md:p-6 space-y-4" aria-label={t('wellbeing.behaviour.title')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{t('wellbeing.behaviour.title')}</h2>
        {!adding && (
          <Button type="button" size="sm" onClick={() => setAdding(true)}>
            <Plus className="w-4 h-4 mr-1" aria-hidden="true" />{t('wellbeing.behaviour.add')}
          </Button>
        )}
      </div>
      {adding && <BehaviourEntryForm studentId={studentId} privileged={privileged} onDone={() => setAdding(false)} />}
      <BehaviourList filters={{ student: studentId }} privileged={privileged} />
    </section>
  )
}

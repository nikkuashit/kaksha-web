import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useMyChildHealth, useSaveMyChildHealth } from '@/hooks/useHealth'
import { healthErrorMessage, toFormValues, validateHealthForm, type HealthFormValues } from '@/services/api/healthApi'
import { ErrorState } from '@/components/ui/error-state'
import { SkeletonCard } from '@/components/ui/loading-skeleton'
import { HealthFormEditor } from './HealthFormEditor'

/** Parent's health information card and form for one child. */
export function ParentHealthForm({ childId }: { childId: string }) {
  const { data, isLoading, isError, refetch } = useMyChildHealth(childId)
  const save = useSaveMyChildHealth(childId)
  const [values, setValues] = useState<HealthFormValues | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)

  useEffect(() => {
    if (data && values === null) {setValues(toFormValues(data))}
  }, [data, values])

  if (isLoading) {return <SkeletonCard />}
  if (isError || !data || !values) {
    return <ErrorState title="Could not load health information" description="Please try again." onRetry={refetch} />
  }

  const onSave = async () => {
    const found = validateHealthForm(values)
    setErrors(found)
    setServerError(null)
    if (Object.keys(found).length > 0) {return}
    try {
      await save.mutateAsync(values)
      toast.success('Health information saved. The school will verify it.')
    } catch (e) {
      setServerError(healthErrorMessage(e))
    }
  }

  return (
    <div className="bg-white rounded-lg border border-border p-4 md:p-6 space-y-6">
      <div className="rounded-md bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
        Who can see this: the school office sees everything you enter. Teachers who teach your child see only a short
        summary: severe allergies, conditions marked &quot;Staff must know&quot;, emergency instructions and the emergency contact.
        Nobody else can see it.
      </div>
      <div className="text-sm text-muted-foreground" data-testid="health-status">
        {data.verified
          ? 'Verified by the school.'
          : data.submitted_by_parent
            ? 'Waiting for the school to verify what you submitted.'
            : 'Not yet submitted.'}
        {data.blood_group ? ` Blood group on file: ${data.blood_group}.` : ''}
      </div>
      <HealthFormEditor values={values} onChange={setValues} errors={errors} disabled={save.isPending} />
      {serverError && <p role="alert" className="text-sm text-red-600">{serverError}</p>}
      <Button type="button" onClick={() => void onSave()} disabled={save.isPending}>
        {save.isPending ? 'Saving...' : 'Save health information'}
      </Button>
    </div>
  )
}

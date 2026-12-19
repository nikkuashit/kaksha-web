/** A password shown ONCE, with a copy button. Used when the console creates or resets an account. */
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ghost, primary } from './platformUi'

export function TemporaryPassword({ title, username, password, onDone }: { title: string; username: string; password: string; onDone: () => void }) {
  const { t } = useTranslation('platform')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password)
      toast.success(t('team.created.copied'))
    } catch {
      toast.error(t('team.created.copyFailed'))
    }
  }
  return (
    <section role="alertdialog" aria-labelledby="temp-pw-title" className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-5">
      <h2 id="temp-pw-title" className="text-base font-semibold text-foreground">{title}</h2>
      <p className="text-sm text-foreground">{t('team.created.body')}</p>
      <p className="text-sm text-foreground">{t('team.created.username', { username })}</p>
      <div>
        <p className="text-sm font-medium text-foreground">{t('team.created.password')}</p>
        <code data-testid="temporary-password" className="mt-1 inline-block select-all rounded bg-white px-3 py-2 font-mono text-base">{password}</code>
      </div>
      <div className="flex gap-2">
        <button type="button" className={ghost} onClick={() => void copy()}>{t('team.created.copy')}</button>
        <button type="button" className={primary} onClick={onDone}>{t('team.created.done')}</button>
      </div>
    </section>
  )
}

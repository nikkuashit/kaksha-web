import { useTranslation } from 'react-i18next'
import {
  REPORT_CARD_BOARDS,
  REPORT_CARD_LANGUAGES,
  type ReportCardBoard,
  type ReportCardLanguage,
} from '../../services/api/complianceApi'

interface Props {
  board: ReportCardBoard | ''
  language: ReportCardLanguage | ''
  onChange: (next: { board: ReportCardBoard | ''; language: ReportCardLanguage | '' }) => void
  /** Offer a blank "School default" option (download dialogs); settings pass false. */
  allowDefault?: boolean
}

const selectClass = 'px-3 py-2 border border-border rounded-lg text-sm bg-white'

/** Board + language dropdowns shared by school settings and the report card download dialogs. */
export function ReportCardFormatSelect({ board, language, onChange, allowDefault = true }: Props) {
  const { t } = useTranslation('common')
  return (
    <div className="flex flex-wrap gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        {t('compliance.format.board', 'Board')}
        <select
          className={selectClass}
          value={board}
          onChange={(e) => onChange({ board: e.target.value as ReportCardBoard | '', language })}
        >
          {allowDefault && <option value="">{t('compliance.format.schoolDefault', 'School default')}</option>}
          {REPORT_CARD_BOARDS.map((b) => (
            <option key={b} value={b}>
              {t(`compliance.format.boards.${b}`, b)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        {t('compliance.format.language', 'Language')}
        <select
          className={selectClass}
          value={language}
          onChange={(e) => onChange({ board, language: e.target.value as ReportCardLanguage | '' })}
        >
          {allowDefault && <option value="">{t('compliance.format.schoolDefault', 'School default')}</option>}
          {REPORT_CARD_LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {t(`compliance.format.languages.${l}`, l)}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

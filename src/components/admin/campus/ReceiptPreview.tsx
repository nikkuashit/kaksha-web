/** Live HTML preview of a receipt template with sample data (the PDF follows the same layout). */
import { useTranslation } from 'react-i18next'
import { sampleReceiptNumber, type ReceiptTemplate } from '../../../services/api/feeHeadsApi'

export function ReceiptPreview({ template, schoolName = 'Your School' }: { template: ReceiptTemplate; schoolName?: string }) {
  const { t } = useTranslation('campus')
  const lines = template.header_text.split('\n').map((l) => l.trim()).filter(Boolean)
  return (
    <div className="bg-white border border-border rounded-lg p-6 text-sm shadow-sm" data-testid="receipt-preview">
      <div className="text-center space-y-1">
        {template.logo_url && <img src={template.logo_url} alt="" className="h-14 mx-auto" />}
        <p className="text-xl font-bold text-primary">{schoolName}</p>
        {lines.map((l, i) => <p key={i} className="text-xs text-muted-foreground">{l}</p>)}
        <p className="text-xs text-muted-foreground">Fee Receipt</p>
      </div>
      <div className="overflow-x-auto"><table className="w-full mt-4 border border-border">
        <tbody>
          <tr><th className="text-left p-2 bg-muted/40 w-1/3">No.</th><td className="p-2" data-testid="receipt-preview-number">{sampleReceiptNumber(template.numbering_prefix)}</td></tr>
          <tr><th className="text-left p-2 bg-muted/40">{t('common.student')}</th><td className="p-2">{t('receipt.sampleStudent')}</td></tr>
          {template.show_head_breakdown && (
            <tr><th className="text-left p-2 bg-muted/40">{t('receipt.feeHead')}</th><td className="p-2">Tuition</td></tr>
          )}
          <tr><th className="text-left p-2 bg-muted/40">{t('receipt.amount')}</th><td className="p-2">Rs. 4,500.00</td></tr>
        </tbody>
      </table></div>
      {template.signatory_name && (
        <div className="text-center mt-6 text-xs">
          <p>______________________</p>
          <p>{template.signatory_name}{template.signatory_title ? `, ${template.signatory_title}` : ''}</p>
        </div>
      )}
      {template.terms && <p className="mt-4 text-[11px] text-muted-foreground whitespace-pre-line">{template.terms}</p>}
      {template.footer_text && <p className="mt-2 text-center text-xs whitespace-pre-line">{template.footer_text}</p>}
    </div>
  )
}

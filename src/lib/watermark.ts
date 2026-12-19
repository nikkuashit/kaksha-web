/** The "mark as draft" option shared by every PDF download that supports it (the API stamps the finished PDF). */
export interface WatermarkValue {
  enabled: boolean
  text: string
}

export const NO_WATERMARK: WatermarkValue = { enabled: false, text: 'DRAFT' }

/** What the API expects in a request body, or undefined when the option is off. */
export function watermarkPayload(value: WatermarkValue): { enabled: true; text: string } | undefined {
  return value.enabled ? { enabled: true, text: value.text.trim() || 'DRAFT' } : undefined
}

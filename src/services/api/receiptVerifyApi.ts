/** Public receipt check (kaksha-api): GET /fees/receipts/verify/<number>/<code>/ -> 200 {valid:true,...} or 404 {valid:false}. */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export interface VerifiedReceipt {
  school_name: string
  receipt_number: string
  amount: string
  date: string
  student: string
  fee_type: string
  method: string
}

export type ReceiptCheck = { state: 'valid'; receipt: VerifiedReceipt } | { state: 'invalid' } | { state: 'error' }

/** No sign-in and no school header: the number and the signed code are the whole proof. */
export async function checkReceipt(number: string, code: string): Promise<ReceiptCheck> {
  try {
    const res = await axios.get(
      `${API_BASE_URL}/fees/receipts/verify/${encodeURIComponent(number)}/${encodeURIComponent(code)}/`,
      { validateStatus: () => true, timeout: 20_000 },
    )
    if (res.status === 200 && res.data?.valid) {
      return { state: 'valid', receipt: res.data as VerifiedReceipt }
    }
    return res.status === 404 ? { state: 'invalid' } : { state: 'error' }
  } catch {
    return { state: 'error' }
  }
}

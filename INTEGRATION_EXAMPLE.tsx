/**
 * INTEGRATION EXAMPLE
 * How to integrate EnhancedCollectPaymentModal into fees.tsx
 *
 * This file shows the minimal changes needed to add the enhanced UX
 */

// ============================================
// STEP 1: Update Imports
// ============================================

// OLD:
// import { CollectPaymentModal } from '../../components/admin/fees'

// NEW:
import { EnhancedCollectPaymentModal } from '../../components/admin/fees'
import { feesService } from '../../services/api/feesApi'

// ============================================
// STEP 2: Update State (if needed)
// ============================================

// Add state for QR scanner (optional)
const [isQRScannerOpen, setIsQRScannerOpen] = useState(false)

// ============================================
// STEP 3: Update Payment Collection Handler
// ============================================

// OLD collectPayment mutation:
// const collectPayment = useCollectPayment()
// const handleCollectPayment = async (data: CollectPaymentData) => {
//   await collectPayment.mutateAsync(data)
// }

// NEW collectPayment handler that returns receipt:
const handleCollectPayment = async (data: CollectPaymentData): Promise<PaymentReceipt> => {
  // Collect payment
  const payment = await collectPayment.mutateAsync(data)

  // Option A: If backend returns receipt directly
  if (payment.receipt) {
    return payment.receipt
  }

  // Option B: Fetch receipt separately
  const receipt = await feesService.getPaymentReceipt(payment.id)
  return receipt

  // Option C: Build receipt from available data
  const studentFee = studentFees.find(f => f.id === data.student_fee_id)
  if (!studentFee) throw new Error('Student fee not found')

  const receipt: PaymentReceipt = {
    receipt_number: payment.receipt_number,
    payment_date: payment.payment_date,
    student: {
      name: studentFee.student_name,
      admission_number: studentFee.student_admission_number,
      grade: studentFee.student_grade,
      section: studentFee.student_section,
    },
    fee_details: {
      name: studentFee.fee_name,
      category: studentFee.category_name,
      period: `${new Date(studentFee.period_start).toLocaleDateString()} - ${new Date(studentFee.period_end).toLocaleDateString()}`,
      base_amount: studentFee.base_amount.toFixed(2),
      discount: studentFee.discount_amount.toFixed(2),
      late_fee: studentFee.late_fee_amount.toFixed(2),
      total_amount: studentFee.final_amount.toFixed(2),
    },
    payment: {
      amount: payment.amount.toFixed(2),
      method: payment.payment_method_display || payment.payment_method,
      transaction_id: payment.transaction_id,
      previous_paid: (studentFee.paid_amount).toFixed(2),
      balance_due: (studentFee.balance_due - payment.amount).toFixed(2),
    },
    status: payment.amount >= studentFee.balance_due ? 'Paid' : 'Partial',
  }

  return receipt
}

// ============================================
// STEP 4: Replace Modal Component
// ============================================

// OLD Modal:
/*
<CollectPaymentModal
  isOpen={isCollectModalOpen}
  onClose={() => {
    setIsCollectModalOpen(false)
    setSelectedStudentFee(null)
  }}
  onCollect={handleCollectPayment}
  studentFee={selectedStudentFee}
  isLoading={collectPayment.isPending}
/>
*/

// NEW Enhanced Modal:
<EnhancedCollectPaymentModal
  isOpen={isCollectModalOpen}
  onClose={() => {
    setIsCollectModalOpen(false)
    setSelectedStudentFee(null)
  }}
  onCollect={handleCollectPayment}
  studentFee={selectedStudentFee}
  isLoading={collectPayment.isPending}
  enableQRScanner={true}  // Optional: Enable QR scanner
  onScanQR={() => {       // Optional: QR scanner handler
    setIsQRScannerOpen(true)
  }}
/>

// ============================================
// STEP 5: Add QR Scanner Modal (Optional)
// ============================================

// If you want to enable QR scanning:
{isQRScannerOpen && (
  <QRScannerModal
    isOpen={isQRScannerOpen}
    onClose={() => setIsQRScannerOpen(false)}
    onScan={async (qrData) => {
      try {
        // Parse QR data (format: "STUDENT:12345" or JSON)
        const studentId = parseStudentQR(qrData)

        // Find student fee
        const studentFee = await feesService.getStudentFees({
          student: studentId,
          status: 'pending'
        })

        if (studentFee.results.length > 0) {
          setSelectedStudentFee(studentFee.results[0])
          setIsCollectModalOpen(true)
          setIsQRScannerOpen(false)
          toast.success('Student found!')
        } else {
          toast.error('No pending fees for this student')
        }
      } catch (error) {
        toast.error('Invalid QR code')
      }
    }}
  />
)}

// ============================================
// COMPLETE EXAMPLE WITH TOGGLE
// ============================================

/**
 * If you want to keep both classic and enhanced modes,
 * add a toggle in your settings or UI:
 */

const [useEnhancedMode, setUseEnhancedMode] = useState(true)

// In your header or settings area:
<div className="flex items-center gap-2">
  <label className="flex items-center gap-2">
    <input
      type="checkbox"
      checked={useEnhancedMode}
      onChange={(e) => setUseEnhancedMode(e.target.checked)}
    />
    <span>Enhanced UX Mode</span>
  </label>
</div>

// In your modal section:
{useEnhancedMode ? (
  <EnhancedCollectPaymentModal
    isOpen={isCollectModalOpen}
    onClose={() => {
      setIsCollectModalOpen(false)
      setSelectedStudentFee(null)
    }}
    onCollect={handleCollectPayment}
    studentFee={selectedStudentFee}
    isLoading={collectPayment.isPending}
    enableQRScanner={true}
    onScanQR={() => setIsQRScannerOpen(true)}
  />
) : (
  <CollectPaymentModal
    isOpen={isCollectModalOpen}
    onClose={() => {
      setIsCollectModalOpen(false)
      setSelectedStudentFee(null)
    }}
    onCollect={async (data) => {
      await collectPayment.mutateAsync(data)
    }}
    studentFee={selectedStudentFee}
    isLoading={collectPayment.isPending}
  />
)}

// ============================================
// TYPE DEFINITIONS NEEDED
// ============================================

// Make sure PaymentReceipt type is imported:
import type { PaymentReceipt } from '../../types/fees.types'

// If your backend doesn't return this format,
// you'll need to transform the response as shown above

// ============================================
// TESTING CHECKLIST
// ============================================

/**
 * After integration, test:
 *
 * 1. Open fee collection modal
 * 2. Verify fee breakdown displays correctly
 * 3. Proceed to payment step
 * 4. Enter payment details
 * 5. Slide to confirm (should reach 90% threshold)
 * 6. Verify confetti plays on success
 * 7. Check receipt displays with QR code
 * 8. Test Print button (opens print preview)
 * 9. Test WhatsApp button (formats message)
 * 10. Click Done to close modal
 *
 * Target: Complete flow in < 30 seconds
 */

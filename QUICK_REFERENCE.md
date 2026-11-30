# Enhanced Fee Collection - Quick Reference Card

## 🚀 Quick Start (5 Minutes)

### 1. Import Component
```tsx
import { EnhancedCollectPaymentModal } from '@/components/admin/fees'
```

### 2. Add to Your Page
```tsx
<EnhancedCollectPaymentModal
  isOpen={isModalOpen}
  onClose={() => setIsModalOpen(false)}
  onCollect={handleCollect}
  studentFee={selectedFee}
  isLoading={false}
/>
```

### 3. Implement Handler
```tsx
const handleCollect = async (data: CollectPaymentData): Promise<PaymentReceipt> => {
  const payment = await api.collectPayment(data)
  return transformToReceipt(payment) // See integration example
}
```

## 📦 Component Props

### EnhancedCollectPaymentModal

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `isOpen` | boolean | ✓ | Controls modal visibility |
| `onClose` | () => void | ✓ | Called when modal closes |
| `onCollect` | (data) => Promise\<Receipt\> | ✓ | Payment collection handler |
| `studentFee` | StudentFeeListItem \| null | ✓ | Fee to collect |
| `isLoading` | boolean | - | Shows loading state |
| `enableQRScanner` | boolean | - | Shows QR scan button |
| `onScanQR` | () => void | - | QR scanner handler |

### SlideToConfirm

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `onConfirm` | () => void | ✓ | Called when slide completes |
| `onSlideStart` | () => void | - | Called when drag starts |
| `onSlideEnd` | () => void | - | Called when drag ends |
| `disabled` | boolean | - | Disables interaction |
| `label` | string | - | Default: "Slide to Confirm Payment" |
| `completedLabel` | string | - | Default: "Payment Confirmed!" |

### FeeBreakdownCard

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `studentFee` | StudentFeeListItem | ✓ | Fee details to display |
| `className` | string | - | Additional CSS classes |

### ReceiptCard

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `receipt` | PaymentReceipt | ✓ | Receipt data |
| `onPrint` | () => void | - | Print handler |
| `onWhatsApp` | () => void | - | WhatsApp share handler |
| `onDone` | () => void | - | Done button handler |
| `className` | string | - | Additional CSS classes |

## 🎨 Key Features

### Payment Methods Supported
- ✅ Cash
- ✅ UPI (requires transaction ID)
- ✅ Card
- ✅ Bank Transfer (requires transaction ID)
- ✅ Cheque (requires number, date, bank name)

### Validation Rules
- Amount must be > 0
- Amount cannot exceed balance due
- Payment date required (cannot be future)
- Transaction ID required for UPI/Bank Transfer
- Cheque details required for Cheque payment

### User Flow
```
Breakdown (3s) → Payment (7s) → Confirm (5s) → Receipt (10s) = 25s ✓
```

## 🔧 Common Customizations

### Change Confetti Colors
```tsx
// In ConfettiCelebration.tsx
const colors = ['#FF0000', '#00FF00', '#0000FF'] // Custom colors
```

### Adjust Slide Threshold
```tsx
// In SlideToConfirm.tsx
const COMPLETION_THRESHOLD = 0.85 // 85% instead of 90%
```

### Modify Confetti Duration
```tsx
triggerConfetti({
  duration: 3000,      // 3 seconds
  particleCount: 200   // More particles
})
```

### Custom Receipt URL
```tsx
// In ReceiptCard.tsx
const receiptUrl = `https://school.com/verify/${receipt.receipt_number}`
```

## 📊 Type Definitions

### CollectPaymentData
```typescript
{
  student_fee_id: string
  amount: number
  payment_method: 'cash' | 'upi' | 'card' | 'bank_transfer' | 'cheque'
  payment_date: string        // ISO date
  transaction_id?: string
  cheque_number?: string
  cheque_date?: string
  bank_name?: string
  remarks?: string
}
```

### PaymentReceipt
```typescript
{
  receipt_number: string
  payment_date: string
  student: {
    name: string
    admission_number: string
    grade: number | null
    section: string | null
  }
  fee_details: {
    name: string
    category: string
    period: string
    base_amount: string
    discount: string
    late_fee: string
    total_amount: string
  }
  payment: {
    amount: string
    method: string
    transaction_id?: string
    previous_paid: string
    balance_due: string
  }
  status: string
}
```

### StudentFeeListItem
```typescript
{
  id: string
  student_name: string
  student_admission_number: string
  student_grade: number | null
  student_section: string | null
  fee_name: string
  category_name: string
  base_amount: number
  discount_amount: number
  late_fee_amount: number
  final_amount: number
  paid_amount: number
  balance_due: number
  status: 'pending' | 'partial' | 'paid' | 'overdue'
  status_display: string
  is_overdue: boolean
  days_overdue: number
  due_date: string
  period_start: string
  period_end: string
}
```

## 🎯 Performance Tips

### Optimize Receipt API Call
```tsx
// Cache receipt data to avoid refetch
const [receiptCache, setReceiptCache] = useState<Map<string, PaymentReceipt>>(new Map())

const handleCollect = async (data: CollectPaymentData) => {
  const payment = await api.collectPayment(data)

  // Check cache first
  if (receiptCache.has(payment.id)) {
    return receiptCache.get(payment.id)!
  }

  const receipt = await api.getReceipt(payment.id)
  receiptCache.set(payment.id, receipt)
  return receipt
}
```

### Debounce Amount Input
```tsx
// Prevent excessive re-renders
const [amount, setAmount] = useState(0)
const debouncedAmount = useDebounce(amount, 300)
```

## 🐛 Troubleshooting

### Issue: Confetti not showing
**Solution**: Check that canvas-confetti is installed
```bash
npm list canvas-confetti
```

### Issue: QR code not rendering
**Solution**: Check qrcode.react installation
```bash
npm list qrcode.react
```

### Issue: Type errors
**Solution**: Ensure receipt format matches `PaymentReceipt` type
```tsx
// Transform your API response to match the type
const receipt: PaymentReceipt = {
  // ... map your fields
}
```

### Issue: Slide gesture not working
**Solution**: Check that track has width (parent must have defined width)
```tsx
<div style={{ width: '100%' }}> {/* Ensure width */}
  <SlideToConfirm ... />
</div>
```

## 📱 Mobile Considerations

### Touch Events
- All gestures support both mouse and touch
- Minimum 44px touch targets
- Haptic feedback on supported devices

### Responsive Breakpoints
```tsx
// Modal adapts at these breakpoints
sm: 640px   // Phone landscape
md: 768px   // Tablet portrait
lg: 1024px  // Tablet landscape
xl: 1280px  // Desktop
```

### Performance
- Confetti particle count reduced on mobile
- QR code optimized to 150px
- Modal uses full screen on mobile

## 🔗 Related Files

### Documentation
- `IMPLEMENTATION_SUMMARY.md` - Complete overview
- `ENHANCED_FEE_COLLECTION_IMPLEMENTATION.md` - Full guide
- `INTEGRATION_EXAMPLE.tsx` - Code examples
- `USER_FLOW.md` - Visual flow diagrams

### Source Code
- `/src/components/ui/SlideToConfirm.tsx`
- `/src/components/admin/fees/EnhancedCollectPaymentModal.tsx`
- `/src/components/admin/fees/FeeBreakdownCard.tsx`
- `/src/components/admin/fees/ReceiptCard.tsx`
- `/src/components/admin/fees/ConfettiCelebration.tsx`

### Types
- `/src/types/fees.types.ts` - All fee-related types

## ⚡ Keyboard Shortcuts (Coming Soon)

```
Enter    - Proceed to next step
Esc      - Close modal / Go back
Tab      - Navigate fields
Space    - Toggle payment method
Ctrl+P   - Print receipt
```

## 🎓 Best Practices

### 1. Always validate before confirm
```tsx
if (!validate()) {
  return // Don't proceed to slide step
}
```

### 2. Handle errors gracefully
```tsx
try {
  const receipt = await onCollect(data)
  // Success
} catch (error) {
  toast.error('Payment failed')
  // Return to payment step
}
```

### 3. Show loading states
```tsx
<EnhancedCollectPaymentModal
  isLoading={collectPayment.isPending}
  // Disables interactions during API call
/>
```

### 4. Clean up on unmount
```tsx
useEffect(() => {
  return () => {
    confetti.reset() // Clean up confetti
  }
}, [])
```

## 📞 Need Help?

1. Check component JSDoc comments
2. Review `INTEGRATION_EXAMPLE.tsx`
3. See `ENHANCED_FEE_COLLECTION_IMPLEMENTATION.md`
4. Inspect existing `CollectPaymentModal` for reference

## ✅ Quick Checklist

Before deploying:
- [ ] Install dependencies (`canvas-confetti`, `qrcode.react`)
- [ ] Import `EnhancedCollectPaymentModal`
- [ ] Implement `onCollect` handler that returns `PaymentReceipt`
- [ ] Test all payment methods
- [ ] Verify slide-to-confirm works
- [ ] Check confetti plays
- [ ] Test receipt QR code
- [ ] Verify print/WhatsApp buttons
- [ ] Test on mobile
- [ ] Validate error handling

---

**Version**: 1.0.0 | **Last Updated**: 2026-04-04

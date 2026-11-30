# Enhanced Fee Collection - Component Architecture

## Component Hierarchy

```
┌─────────────────────────────────────────────────────────────────────┐
│                    fees.tsx (Admin Fees Page)                        │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │  Fees Table (Collection Tab)                               │    │
│  │                                                             │    │
│  │  [Student: John Doe | Fee: Tuition | Balance: ₹13,000]    │    │
│  │                                     [Collect Button] ◄──┐  │    │
│  └─────────────────────────────────────────────────────────┼──┘    │
│                                                             │        │
└─────────────────────────────────────────────────────────────┼───────┘
                                                              │
                                                       Click triggers
                                                              │
                                                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│           EnhancedCollectPaymentModal (Main Container)              │
│  ┌───────────────────────────────────────────────────────────────┐ │
│  │ Header: "Collect Fee Payment" | [X Close]                     │ │
│  ├───────────────────────────────────────────────────────────────┤ │
│  │ Progress: ① Breakdown → ② Payment → ③ Confirm                 │ │
│  ├───────────────────────────────────────────────────────────────┤ │
│  │                                                                │ │
│  │ ┌──────────────────────────────────────────────────────────┐ │ │
│  │ │ STEP 1: Breakdown                                        │ │ │
│  │ │                                                           │ │ │
│  │ │  ┌────────────────────────────────────────────────────┐ │ │ │
│  │ │  │ FeeBreakdownCard                                   │ │ │ │
│  │ │  │ ┌────────────────────────────────────────────────┐ │ │ │ │
│  │ │  │ │ Student: John Doe (STU12345)                   │ │ │ │ │
│  │ │  │ │ Grade: 5-A                                     │ │ │ │ │
│  │ │  │ ├────────────────────────────────────────────────┤ │ │ │ │
│  │ │  │ │ Fee: Annual Tuition Fee                        │ │ │ │ │
│  │ │  │ │ Category: Tuition                              │ │ │ │ │
│  │ │  │ ├────────────────────────────────────────────────┤ │ │ │ │
│  │ │  │ │ 💰 Base Amount         ₹25,000                 │ │ │ │ │
│  │ │  │ │ 🏷️  Discount            -₹2,500                │ │ │ │ │
│  │ │  │ │ ⏰ Late Fee            +₹500                   │ │ │ │ │
│  │ │  │ │ ─────────────────────────────                  │ │ │ │ │
│  │ │  │ │ Total Amount           ₹23,000                 │ │ │ │ │
│  │ │  │ │ Paid                   ₹10,000                 │ │ │ │ │
│  │ │  │ │ ─────────────────────────────                  │ │ │ │ │
│  │ │  │ │ Balance Due            ₹13,000                 │ │ │ │ │
│  │ │  │ │                                                │ │ │ │ │
│  │ │  │ │ [Progress Bar: ▓▓▓▓▓░░░░░ 43%]               │ │ │ │ │
│  │ │  │ │                                                │ │ │ │ │
│  │ │  │ │ Due Date: 15 Mar 2026                          │ │ │ │ │
│  │ │  │ │ ⚠️  Overdue by 20 days                         │ │ │ │ │
│  │ │  │ └────────────────────────────────────────────────┘ │ │ │ │
│  │ │  └────────────────────────────────────────────────────┘ │ │ │
│  │ │                                                           │ │ │
│  │ │  [QR Scanner Button] (optional)                          │ │ │
│  │ │                                                           │ │ │
│  │ └───────────────────────────────────────────────────────────┘ │ │
│  │                                                                │ │
│  │ ┌──────────────────────────────────────────────────────────┐ │ │
│  │ │ STEP 2: Payment Details                                  │ │ │
│  │ │                                                           │ │ │
│  │ │  Amount: [₹ 13,000] [Full]                               │ │ │
│  │ │                                                           │ │ │
│  │ │  Payment Method:                                          │ │ │
│  │ │  [✓ Cash] [UPI] [Card] [Bank] [Cheque]                  │ │ │
│  │ │                                                           │ │ │
│  │ │  Payment Date: [📅 04 Apr 2026]                          │ │ │
│  │ │                                                           │ │ │
│  │ │  Transaction ID: (conditional - for UPI/Bank)            │ │ │
│  │ │  Cheque Details: (conditional - for Cheque)              │ │ │
│  │ │                                                           │ │ │
│  │ │  Remarks: [Optional notes...]                            │ │ │
│  │ │                                                           │ │ │
│  │ └───────────────────────────────────────────────────────────┘ │ │
│  │                                                                │ │
│  │ ┌──────────────────────────────────────────────────────────┐ │ │
│  │ │ STEP 3: Confirm with Slide                               │ │ │
│  │ │                                                           │ │ │
│  │ │  ┌────────────────────────────────────────────────────┐ │ │ │
│  │ │  │ Payment Summary                                    │ │ │ │
│  │ │  │ Student: John Doe                                  │ │ │ │
│  │ │  │ Fee: Annual Tuition Fee                            │ │ │ │
│  │ │  │ Method: Cash                                       │ │ │ │
│  │ │  │ Amount: ₹13,000                                    │ │ │ │
│  │ │  └────────────────────────────────────────────────────┘ │ │ │
│  │ │                                                           │ │ │
│  │ │  ┌────────────────────────────────────────────────────┐ │ │ │
│  │ │  │ SlideToConfirm                                     │ │ │ │
│  │ │  │ ┌──────────────────────────────────────────────┐  │ │ │ │
│  │ │  │ │ Track (full width)                           │  │ │ │ │
│  │ │  │ │ ┌──────────────────────────────────────────┐ │  │ │ │ │
│  │ │  │ │ │ Progress Fill (green, animated)          │ │  │ │ │ │
│  │ │  │ │ └──────────────────────────────────────────┘ │  │ │ │ │
│  │ │  │ │                                              │  │ │ │ │
│  │ │  │ │ Label: "Slide to Confirm Payment"           │  │ │ │ │
│  │ │  │ │                                              │  │ │ │ │
│  │ │  │ │  ╭───╮ ◄── Thumb (60px circle)              │  │ │ │ │
│  │ │  │ │  │ → │     Drag to 90%                       │  │ │ │ │
│  │ │  │ │  ╰───╯     Spring animation on release       │  │ │ │ │
│  │ │  │ └──────────────────────────────────────────────┘  │ │ │ │
│  │ │  └────────────────────────────────────────────────────┘ │ │ │
│  │ │                                                           │ │ │
│  │ └───────────────────────────────────────────────────────────┘ │ │
│  │                                                                │ │
│  │ ┌──────────────────────────────────────────────────────────┐ │ │
│  │ │ STEP 4: Receipt + Celebration                            │ │ │
│  │ │                                                           │ │ │
│  │ │  ┌────────────────────────────────────────────────────┐ │ │ │
│  │ │  │ ConfettiCelebration                                │ │ │ │
│  │ │  │ 🎉 🎊 ✨ [Confetti Animation] ✨ 🎊 🎉            │ │ │ │
│  │ │  └────────────────────────────────────────────────────┘ │ │ │
│  │ │                                                           │ │ │
│  │ │  ┌────────────────────────────────────────────────────┐ │ │ │
│  │ │  │ ReceiptCard                                        │ │ │ │
│  │ │  │ ┌────────────────────────────────────────────────┐ │ │ │ │
│  │ │  │ │ ✅ Payment Successful!                         │ │ │ │ │
│  │ │  │ │ Receipt generated on 04 Apr 2026               │ │ │ │ │
│  │ │  │ ├────────────────────────────────────────────────┤ │ │ │ │
│  │ │  │ │          ┌─────────────────┐                   │ │ │ │ │
│  │ │  │ │          │  ▓▓▓▓▓▓▓▓▓▓▓▓  │  QR Code          │ │ │ │ │
│  │ │  │ │          │  ▓▓▓▓▓▓▓▓▓▓▓▓  │                   │ │ │ │ │
│  │ │  │ │          │  ▓▓▓▓▓▓▓▓▓▓▓▓  │  (QRCodeSVG)      │ │ │ │ │
│  │ │  │ │          └─────────────────┘                   │ │ │ │ │
│  │ │  │ │                                                │ │ │ │ │
│  │ │  │ │ Receipt Number: RCP-2026-00123                 │ │ │ │ │
│  │ │  │ │                                                │ │ │ │ │
│  │ │  │ │ Student Details:                               │ │ │ │ │
│  │ │  │ │ - Name, Admission No, Class                    │ │ │ │ │
│  │ │  │ │                                                │ │ │ │ │
│  │ │  │ │ Fee Details:                                   │ │ │ │ │
│  │ │  │ │ - Name, Category, Period                       │ │ │ │ │
│  │ │  │ │ - Base, Discount, Late Fee, Total              │ │ │ │ │
│  │ │  │ │                                                │ │ │ │ │
│  │ │  │ │ Payment Details:                               │ │ │ │ │
│  │ │  │ │ - Amount, Method, Transaction ID               │ │ │ │ │
│  │ │  │ │ - Previous Paid, Balance Due                   │ │ │ │ │
│  │ │  │ │                                                │ │ │ │ │
│  │ │  │ │ Status: ✅ Paid                                │ │ │ │ │
│  │ │  │ │                                                │ │ │ │ │
│  │ │  │ │ ┌────────┐ ┌─────────┐ ┌────────┐            │ │ │ │ │
│  │ │  │ │ │🖨️ Print│ │💬WhatsApp│ │✓ Done │            │ │ │ │ │
│  │ │  │ │ └────────┘ └─────────┘ └────────┘            │ │ │ │ │
│  │ │  │ └────────────────────────────────────────────────┘ │ │ │ │
│  │ │  └────────────────────────────────────────────────────┘ │ │ │
│  │ │                                                           │ │ │
│  │ └───────────────────────────────────────────────────────────┘ │ │
│  │                                                                │ │
│  ├───────────────────────────────────────────────────────────────┤ │
│  │ Footer: [← Back] ─────────────────────── [Next Step →]       │ │
│  └───────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

## Data Flow

```
User Action                API Call                State Update
────────────                ────────                ────────────

1. Click [Collect]
   ├─> setSelectedStudentFee(fee)
   └─> setIsModalOpen(true)

2. Review Breakdown
   └─> [No API call]               ├─> step = 'breakdown'

3. Click [Proceed]
   └─> validate()                  ├─> step = 'payment'

4. Enter Payment Details
   └─> onChange handlers           ├─> formData updated

5. Click [Review]
   └─> validate()                  ├─> step = 'confirm'

6. Slide to Confirm
   └─> onConfirm triggered
       ├─> setIsProcessing(true)
       ├─> onCollect(formData) ───────> API: POST /fees/payments/collect/
       │   └─> Returns PaymentReceipt
       ├─> setReceipt(data)
       ├─> triggerConfetti()       ├─> Confetti animation plays
       ├─> setStep('receipt')      ├─> step = 'receipt'
       └─> setIsProcessing(false)

7. Click [Print]
   └─> window.open(printWindow)    [No state change]

8. Click [WhatsApp]
   └─> window.open(whatsappUrl)    [No state change]

9. Click [Done]
   └─> onClose()
       ├─> setIsModalOpen(false)
       ├─> setSelectedStudentFee(null)
       └─> Reset all state
```

## Component Dependencies

```
EnhancedCollectPaymentModal
├── Dependencies
│   ├── React 19 hooks (useState, useEffect)
│   ├── lucide-react (icons)
│   ├── sonner (toast notifications)
│   └── types/fees.types.ts
│
├── Child Components
│   ├── SlideToConfirm
│   │   └── lucide-react (ArrowRight, Check icons)
│   │
│   ├── FeeBreakdownCard
│   │   ├── lucide-react (IndianRupee, Tag, Clock icons)
│   │   └── types/fees.types.ts (StudentFeeListItem)
│   │
│   ├── ReceiptCard
│   │   ├── qrcode.react (QRCodeSVG)
│   │   ├── lucide-react (Printer, MessageCircle, Check icons)
│   │   └── types/fees.types.ts (PaymentReceipt)
│   │
│   └── ConfettiCelebration
│       └── canvas-confetti
│
└── Exports
    └── src/components/admin/fees/index.ts
```

## State Management

```typescript
// Modal State
const [step, setStep] = useState<Step>('breakdown')
// Values: 'breakdown' | 'payment' | 'confirm' | 'receipt'

// Form State
const [formData, setFormData] = useState<CollectPaymentData>({
  student_fee_id: '',
  amount: 0,
  payment_method: 'cash',
  payment_date: today,
  // ... other fields
})

// Validation State
const [errors, setErrors] = useState<Record<string, string>>({})

// Receipt State
const [receipt, setReceipt] = useState<PaymentReceipt | null>(null)

// Processing State
const [isProcessing, setIsProcessing] = useState(false)
```

## Event Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                        User Interactions                             │
└─────────────────────────────────────────────────────────────────────┘
          │
          ├─> onChange (inputs) ──> Update formData
          │                     └─> Clear related errors
          │
          ├─> onClick (Next)   ──> validate()
          │                     ├─> If valid: setStep(next)
          │                     └─> If invalid: setErrors()
          │
          ├─> onClick (Back)   ──> setStep(previous)
          │
          ├─> onSlide (Confirm)──> onConfirm()
          │                     ├─> setIsProcessing(true)
          │                     ├─> Call API
          │                     ├─> Get receipt
          │                     ├─> Trigger confetti
          │                     ├─> setStep('receipt')
          │                     └─> setIsProcessing(false)
          │
          ├─> onClick (Print)  ──> window.open(printWindow)
          │
          ├─> onClick (WhatsApp)──> window.open(whatsappUrl)
          │
          └─> onClick (Done)   ──> onClose()
                                └─> Reset state
```

## Styling Architecture

```
Tailwind CSS Classes
├── Layout
│   ├── Flexbox (flex, items-center, justify-between)
│   ├── Grid (grid, grid-cols-3)
│   └── Spacing (p-4, gap-3, space-y-4)
│
├── Colors
│   ├── Primary: green-600 (payments)
│   ├── Success: green-100/700 (status)
│   ├── Warning: yellow-100/700 (partial)
│   ├── Error: red-100/700 (overdue)
│   └── Muted: gray-300/600 (secondary)
│
├── Typography
│   ├── Font Sizes: text-sm, text-base, text-lg, text-xl, text-2xl
│   ├── Weights: font-medium, font-semibold, font-bold
│   └── Colors: text-foreground, text-muted-foreground
│
├── Components
│   ├── Buttons: px-4 py-2 rounded-lg transition-colors
│   ├── Inputs: border rounded-lg focus:ring-2 focus:border-primary
│   └── Cards: border rounded-xl shadow-lg
│
└── Animations
    ├── Transitions: transition-colors, transition-all
    ├── Transforms: scale-105, -translate-y-1/2
    └── Custom: Spring animation (cubic-bezier)
```

## Performance Optimizations

```
Component Level
├── React.memo for expensive components (future)
├── useCallback for event handlers (future)
├── useMemo for calculated values (future)
└── Lazy loading for confetti library (future)

Rendering
├── OnPush-like rendering (controlled re-renders)
├── Conditional rendering for steps
├── No unnecessary state updates
└── Debounced inputs (future)

API Calls
├── Single API call on confirm
├── No polling or repeated calls
└── Receipt caching (future)
```

## Error Boundaries

```
Error Handling
├── Form Validation
│   ├── Client-side validation before confirm
│   ├── Inline error messages
│   └── Prevent invalid submissions
│
├── API Errors
│   ├── Try-catch around API calls
│   ├── Return to payment step on error
│   ├── Toast notification
│   └── Preserve user input
│
└── Component Errors
    ├── Null checks for props
    ├── Fallback UI for missing data
    └── Safe navigation (optional chaining)
```

## Accessibility Tree

```
EnhancedCollectPaymentModal [role="dialog"]
├── Header [aria-label="Collect Fee Payment"]
│   └── Close Button [aria-label="Close"]
│
├── Progress Indicator [role="navigation"]
│   ├── Step 1 [aria-current="step"]
│   ├── Step 2
│   └── Step 3
│
├── Main Content [role="main"]
│   ├── FeeBreakdownCard
│   │   └── Details [role="region"]
│   │
│   ├── Payment Form
│   │   ├── Amount Input [aria-label="Payment Amount"]
│   │   ├── Method Radio Group [role="radiogroup"]
│   │   └── Date Input [aria-label="Payment Date"]
│   │
│   ├── SlideToConfirm
│   │   └── Slider [role="slider" aria-valuemin="0" aria-valuemax="100"]
│   │
│   └── ReceiptCard
│       ├── Receipt Details [role="article"]
│       └── Actions [role="group"]
│
└── Footer [role="contentinfo"]
    ├── Back Button
    └── Next Button
```

---

**Last Updated**: 2026-04-04 | **Version**: 1.0.0

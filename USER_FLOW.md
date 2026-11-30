# Enhanced Fee Collection - User Flow

## BMAD UX Specification: Cash to Receipt in 30 Seconds

```
┌─────────────────────────────────────────────────────────────────────┐
│                        ENHANCED FEE COLLECTION                       │
│                     Target: 30 seconds from cash                     │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│ STEP 1: FIND STUDENT (5 seconds)                                    │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Option A: Search by Name/Admission Number                          │
│  ┌──────────────────────────────────────────────────────┐          │
│  │ 🔍 Search: "John Doe" or "STU12345"                  │          │
│  │ ✓ Found: John Doe - Grade 5A                         │          │
│  └──────────────────────────────────────────────────────┘          │
│                                                                      │
│  Option B: Scan QR Code (Faster!)                                   │
│  ┌──────────────────────────────────────────────────────┐          │
│  │ 📷 [Scan Student QR Code]                            │          │
│  │ ✓ Scanned: John Doe - Grade 5A                       │          │
│  └──────────────────────────────────────────────────────┘          │
│                                                                      │
│  Click "Collect" button next to student fee                         │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│ STEP 2: REVIEW FEE BREAKDOWN (3 seconds)                            │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌────────────────────────────────────────────────────┐            │
│  │  Fee Breakdown Card                                │            │
│  │  ───────────────────────────────────────────────   │            │
│  │  Student: John Doe (STU12345)                      │            │
│  │  Grade: 5-A                                        │            │
│  │                                                     │            │
│  │  Fee: Annual Tuition Fee                           │            │
│  │  Category: Tuition                                 │            │
│  │                                                     │            │
│  │  💰 Base Amount          ₹25,000                   │            │
│  │  🏷️  Discount (Sibling)  -₹2,500                   │            │
│  │  ⏰ Late Fee             +₹500                     │            │
│  │  ─────────────────────────────                     │            │
│  │  Total Amount            ₹23,000                   │            │
│  │  Paid                    ₹10,000                   │            │
│  │  ─────────────────────────────                     │            │
│  │  Balance Due             ₹13,000                   │            │
│  │                                                     │            │
│  │  [Progress Bar: ▓▓▓▓▓░░░░░ 43%]                   │            │
│  │                                                     │            │
│  │  Due Date: 15 Mar 2026                             │            │
│  │  ⚠️  Overdue by 20 days                            │            │
│  └────────────────────────────────────────────────────┘            │
│                                                                      │
│  [Cancel] ──────────────────────── [Proceed to Payment →]          │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│ STEP 3: ENTER PAYMENT DETAILS (7 seconds)                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Amount to Collect                                                   │
│  ┌────────────────────────────────────┐ ┌────────┐                 │
│  │ ₹  13,000                          │ │ [Full] │                 │
│  └────────────────────────────────────┘ └────────┘                 │
│                                                                      │
│  Payment Method                                                      │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐                              │
│  │ ✓ Cash  │ │   UPI   │ │  Card   │                              │
│  └─────────┘ └─────────┘ └─────────┘                              │
│  ┌─────────┐ ┌─────────┐                                           │
│  │ Bank    │ │ Cheque  │                                           │
│  └─────────┘ └─────────┘                                           │
│                                                                      │
│  Payment Date                                                        │
│  ┌────────────────────────────────────┐                            │
│  │ 📅  04 Apr 2026                     │                            │
│  └────────────────────────────────────┘                            │
│                                                                      │
│  Remarks (Optional)                                                  │
│  ┌────────────────────────────────────┐                            │
│  │ Partial payment for Q1             │                            │
│  └────────────────────────────────────┘                            │
│                                                                      │
│  [← Back] ──────────────────── [Review & Confirm →]                │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│ STEP 4: CONFIRM WITH SLIDE (5 seconds)                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌────────────────────────────────────────────────────┐            │
│  │  💰 Payment Summary                                │            │
│  │  ─────────────────────────────────────────────     │            │
│  │  Student:         John Doe                         │            │
│  │  Fee:             Annual Tuition Fee               │            │
│  │  Payment Method:  Cash                             │            │
│  │  ─────────────────────────────────────────────     │            │
│  │  Amount to Collect:  ₹13,000                       │            │
│  └────────────────────────────────────────────────────┘            │
│                                                                      │
│  Slide to Confirm Payment                                            │
│  ┌────────────────────────────────────────────────────┐            │
│  │ ▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ [→] |         │            │
│  └────────────────────────────────────────────────────┘            │
│       ↑                                                              │
│       Drag this thumb to the right (90% to confirm)                 │
│                                                                      │
│  ✨ Premium gesture prevents accidental payment                     │
│  ✨ Haptic feedback on confirmation                                 │
│  ✨ Spring animation if incomplete                                  │
│                                                                      │
│  [← Back]                                                           │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
                              ↓
                   [Slide completed → Processing]
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│ STEP 5: SUCCESS & RECEIPT (10 seconds)                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  🎉 🎊 ✨ CONFETTI ANIMATION ✨ 🎊 🎉                              │
│                                                                      │
│  ┌────────────────────────────────────────────────────┐            │
│  │ ✅ Payment Successful!                             │            │
│  │ Receipt generated on 04 Apr 2026                   │            │
│  ├────────────────────────────────────────────────────┤            │
│  │                                                     │            │
│  │              ┌─────────────────┐                   │            │
│  │              │  ▓▓▓▓▓▓▓▓▓▓▓▓  │  QR Code          │            │
│  │              │  ▓▓▓▓▓▓▓▓▓▓▓▓  │                   │            │
│  │              │  ▓▓▓▓▓▓▓▓▓▓▓▓  │  Scan to verify   │            │
│  │              │  ▓▓▓▓▓▓▓▓▓▓▓▓  │                   │            │
│  │              └─────────────────┘                   │            │
│  │                                                     │            │
│  │          Receipt Number                            │            │
│  │          RCP-2026-00123                            │            │
│  │                                                     │            │
│  │  Student Details                                   │            │
│  │  ─────────────────────────────                     │            │
│  │  Name:          John Doe                           │            │
│  │  Admission No:  STU12345                           │            │
│  │  Class:         Grade 5-A                          │            │
│  │                                                     │            │
│  │  Fee Details                                       │            │
│  │  ─────────────────────────────                     │            │
│  │  Fee Name:      Annual Tuition Fee                │            │
│  │  Category:      Tuition                            │            │
│  │  Period:        Jan 2026 - Dec 2026               │            │
│  │  Base Amount:   ₹25,000                            │            │
│  │  Discount:      -₹2,500                            │            │
│  │  Late Fee:      +₹500                              │            │
│  │  Total Amount:  ₹23,000                            │            │
│  │                                                     │            │
│  │  Payment Details                                   │            │
│  │  ─────────────────────────────                     │            │
│  │  Amount Paid:   ₹13,000                            │            │
│  │  Method:        Cash                               │            │
│  │  Previous Paid: ₹10,000                            │            │
│  │  Balance Due:   ₹0                                 │            │
│  │                                                     │            │
│  │  Status: ✅ Paid                                   │            │
│  │                                                     │            │
│  │  ┌────────┐  ┌────────┐  ┌────────┐              │            │
│  │  │ 🖨️ Print│  │💬 WhatsApp│ │✓ Done│              │            │
│  │  └────────┘  └────────┘  └────────┘              │            │
│  │                                                     │            │
│  └────────────────────────────────────────────────────┘            │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
                              ↓
                        [Click Done]
                              ↓
                    Back to Fee Collection List
                   (Ready for next student in 2s)


═══════════════════════════════════════════════════════════════════════
                           PERFORMANCE METRICS
═══════════════════════════════════════════════════════════════════════

🎯 Target: 30 seconds from cash to receipt

Breakdown:
  Step 1: Find Student             5s  (QR scan: 2s)
  Step 2: Review Breakdown         3s
  Step 3: Enter Payment            7s  (Cash: instant, UPI: +5s)
  Step 4: Slide to Confirm         5s
  Step 5: Generate Receipt        10s  (includes confetti: 2.5s)
  ─────────────────────────────────
  Total:                          30s

Optimizations:
  ✓ Auto-fill payment amount (full balance)
  ✓ Default to cash (most common)
  ✓ Today's date pre-selected
  ✓ Single-slide confirmation (no modal chains)
  ✓ Receipt generated in same modal (no navigation)
  ✓ QR scanner for instant lookup


═══════════════════════════════════════════════════════════════════════
                          ACCESSIBILITY FEATURES
═══════════════════════════════════════════════════════════════════════

🔍 Visual Clarity
  • Large font sizes (18px-24px for amounts)
  • High contrast colors (WCAG AA compliant)
  • Clear status indicators (colors + icons)
  • Progress indication at each step

👆 Touch-Friendly
  • Minimum 44px touch targets
  • Slide gesture (easy for all ages)
  • Large button spacing

⚡ Quick Actions
  • Keyboard shortcuts (Enter to proceed)
  • Auto-focus on amount field
  • Tab navigation support

🔊 Feedback
  • Haptic vibration on confirm
  • Visual confetti celebration
  • Success toast notification


═══════════════════════════════════════════════════════════════════════
                            ERROR HANDLING
═══════════════════════════════════════════════════════════════════════

Validation Errors (Inline):
  • Amount > 0                    → "Amount must be greater than 0"
  • Amount ≤ Balance Due          → "Cannot exceed balance due"
  • Payment date required          → "Payment date is required"
  • Transaction ID for UPI        → "Transaction ID is required"
  • Cheque details complete       → "Cheque number required"

Network Errors:
  • Payment collection fails      → Returns to payment step
                                    → Shows error toast
                                    → Preserves entered data

Success Confirmation:
  • Confetti animation             → Visual success
  • Receipt with QR                → Permanent record
  • Toast notification             → "Payment collected successfully!"


═══════════════════════════════════════════════════════════════════════
                         MOBILE RESPONSIVENESS
═══════════════════════════════════════════════════════════════════════

📱 Mobile Adaptations:
  • Full-screen modal on mobile
  • Stacked layout (single column)
  • Larger touch targets (60px thumb)
  • Reduced confetti intensity (better performance)
  • Optimized QR code size (150px)

💻 Desktop Features:
  • Keyboard shortcuts
  • Mouse + touch support for slide
  • Larger preview areas
  • Multi-column layouts


═══════════════════════════════════════════════════════════════════════
                          SECURITY FEATURES
═══════════════════════════════════════════════════════════════════════

🔒 Payment Security:
  • Slide-to-confirm prevents accidental collection
  • No auto-confirm (deliberate user action required)
  • Amount validation (server-side)
  • Receipt number generation (unique, sequential)

📝 Audit Trail:
  • Receipt with timestamp
  • Payment method recorded
  • Transaction ID (for digital payments)
  • Collector identified (from auth context)

🔐 Receipt Verification:
  • QR code links to receipt URL
  • Server-side receipt lookup
  • Tamper-evident design

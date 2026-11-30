/**
 * Payment Gateway API Service
 * Provides methods for Razorpay online payment integration
 */

import axios from 'axios'
import { fetchSchoolName } from '../../lib/branding'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

const BASE_URL = `${API_BASE_URL}/fees/payment-gateway`

// Types
export interface CreatePaymentOrderRequest {
  student_fee_id: string
  amount?: number // Optional, defaults to remaining balance
}

export interface CreatePaymentOrderResponse {
  order_id: string
  amount: string
  currency: string
  razorpay_key: string
  transaction_id: string
  student_name: string
  student_email: string
  student_phone: string
  fee_details: {
    fee_type: string
    grade: string
    academic_year: string
    due_date: string
    total_amount: string
    paid_amount: string
    balance: string
  }
}

export interface VerifyPaymentRequest {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

export interface VerifyPaymentResponse {
  success: boolean
  message: string
  receipt_number: string
  amount_paid: string
  balance_due: string
  payment_id: string
  transaction_id: string
}

export interface PaymentStatusResponse {
  transaction_id: string
  razorpay_order_id: string
  razorpay_payment_id: string
  status: string
  amount: string
  currency: string
  created_at: string
  payment_completed_at: string | null
  student_name: string
  fee_type: string
  is_successful: boolean
  is_failed: boolean
  receipt_number?: string
  payment_id?: string
  error_code?: string
  error_description?: string
}

export interface InitiateRefundRequest {
  amount?: number // Optional, defaults to full refund
  reason: string
}

export interface InitiateRefundResponse {
  success: boolean
  message: string
  refund_id: string
  refund_amount: string
  transaction_status: string
}

// Razorpay checkout options
export interface RazorpayOptions {
  key: string
  amount: number
  currency: string
  name: string
  description: string
  order_id: string
  handler: (response: RazorpaySuccessResponse) => void
  prefill: {
    name: string
    email: string
    contact: string
  }
  theme: {
    color: string
  }
  modal: {
    ondismiss: () => void
  }
}

export interface RazorpaySuccessResponse {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

declare global {
  interface Window {
    Razorpay: any
  }
}

class PaymentService {
  /**
   * Load Razorpay checkout script
   */
  async loadRazorpayScript(): Promise<boolean> {
    return new Promise((resolve) => {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      script.onload = () => {
        resolve(true)
      }
      script.onerror = () => {
        resolve(false)
      }
      document.body.appendChild(script)
    })
  }

  /**
   * Create a payment order for a student fee
   */
  async createOrder(data: CreatePaymentOrderRequest): Promise<CreatePaymentOrderResponse> {
    const response = await axios.post(
      `${BASE_URL}/create_payment_order/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  /**
   * Verify payment signature and capture payment
   */
  async verifyPayment(data: VerifyPaymentRequest): Promise<VerifyPaymentResponse> {
    const response = await axios.post(
      `${BASE_URL}/verify_payment/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  /**
   * Get payment transaction status
   */
  async getPaymentStatus(transactionId: string): Promise<PaymentStatusResponse> {
    const response = await axios.get(
      `${BASE_URL}/${transactionId}/get_payment_status/`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  /**
   * Initiate refund for a payment transaction
   */
  async initiateRefund(
    transactionId: string,
    data: InitiateRefundRequest
  ): Promise<InitiateRefundResponse> {
    const response = await axios.post(
      `${BASE_URL}/${transactionId}/initiate_refund/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  /**
   * Open Razorpay checkout modal
   */
  async openCheckout(
    orderData: CreatePaymentOrderResponse,
    onSuccess: (response: RazorpaySuccessResponse) => void,
    onDismiss: () => void
  ): Promise<void> {
    // Load Razorpay script if not already loaded
    if (!window.Razorpay) {
      const loaded = await this.loadRazorpayScript()
      if (!loaded) {
        throw new Error('Failed to load Razorpay SDK')
      }
    }

    // Configure Razorpay options
    const schoolName = await fetchSchoolName()
    const options: RazorpayOptions = {
      key: orderData.razorpay_key,
      amount: parseFloat(orderData.amount) * 100, // Convert to paise
      currency: orderData.currency,
      name: schoolName,
      description: `${orderData.fee_details.fee_type} - ${orderData.fee_details.grade}`,
      order_id: orderData.order_id,
      handler: onSuccess,
      prefill: {
        name: orderData.student_name,
        email: orderData.student_email,
        contact: orderData.student_phone,
      },
      theme: {
        color: '#3b82f6', // Blue color
      },
      modal: {
        ondismiss: onDismiss,
      },
    }

    // Open Razorpay checkout
    const rzp = new window.Razorpay(options)
    rzp.open()
  }

  /**
   * Complete payment flow: create order, open checkout, verify payment
   */
  async processPayment(
    studentFeeId: string,
    amount?: number,
    onSuccess?: (result: VerifyPaymentResponse) => void,
    onError?: (error: string) => void,
    onDismiss?: () => void
  ): Promise<void> {
    try {
      // Step 1: Create payment order
      const orderData = await this.createOrder({
        student_fee_id: studentFeeId,
        amount,
      })

      // Step 2: Open Razorpay checkout
      await this.openCheckout(
        orderData,
        async (razorpayResponse) => {
          try {
            // Step 3: Verify payment
            const verifyResult = await this.verifyPayment({
              razorpay_order_id: razorpayResponse.razorpay_order_id,
              razorpay_payment_id: razorpayResponse.razorpay_payment_id,
              razorpay_signature: razorpayResponse.razorpay_signature,
            })

            if (onSuccess) {
              onSuccess(verifyResult)
            }
          } catch (error: any) {
            const errorMessage = error.response?.data?.error || 'Payment verification failed'
            if (onError) {
              onError(errorMessage)
            }
          }
        },
        () => {
          if (onDismiss) {
            onDismiss()
          }
        }
      )
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Failed to create payment order'
      if (onError) {
        onError(errorMessage)
      }
    }
  }
}

export const paymentService = new PaymentService()

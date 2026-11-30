/**
 * Quick Check-In Page
 * Allows security guard to quickly check in visitors with camera photo capture
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useRef, useEffect } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card'
import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import { Label } from '../../../components/ui/label'
import { Textarea } from '../../../components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select'
import { Camera, CheckCircle, UserPlus, X } from 'lucide-react'
import { toast } from 'sonner'
import axios from 'axios'

export const Route = createFileRoute('/admin/visitors/check-in')({
  component: QuickCheckIn,
})

interface VisitorPurpose {
  id: string
  name: string
  category: string
  color: string
}

interface Employee {
  id: string
  full_name: string
  employee_code: string
}

function QuickCheckIn() {
  const navigate = useNavigate()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Form State
  const [visitorName, setVisitorName] = useState('')
  const [visitorPhone, setVisitorPhone] = useState('')
  const [visitorEmail, setVisitorEmail] = useState('')
  const [company, setCompany] = useState('')
  const [idProofType, setIdProofType] = useState('aadhaar')
  const [idProofNumber, setIdProofNumber] = useState('')
  const [purposeId, setPurposeId] = useState('')
  const [purposeDetails, setPurposeDetails] = useState('')
  const [hostId, setHostId] = useState('')
  const [itemsBroughtIn, setItemsBroughtIn] = useState('')
  const [vehicleNumber, setVehicleNumber] = useState('')
  const [vehicleType, setVehicleType] = useState('')
  const [remarks, setRemarks] = useState('')

  // Reference Data
  const [purposes, setPurposes] = useState<VisitorPurpose[]>([])
  const [hosts, setHosts] = useState<Employee[]>([])

  // Camera State
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null)
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null)

  // Loading State
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    fetchReferenceData()
    return () => {
      stopCamera()
    }
  }, [])

  const fetchReferenceData = async () => {
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

      const [purposesRes, hostsRes] = await Promise.all([
        axios.get(`${baseUrl}/visitors/purposes/`, { params: { is_active: true } }),
        axios.get(`${baseUrl}/hr/employees/`, { params: { employment_status: 'active' } }),
      ])

      const purposesData = purposesRes.data
      const hostsData = hostsRes.data

      setPurposes(purposesData.results || purposesData || [])
      setHosts(hostsData.results || hostsData || [])
    } catch (error) {
      toast.error('Failed to load reference data')
      console.error(error)
    }
  }

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 }
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        setIsCameraActive(true)
      }
    } catch (error) {
      toast.error('Failed to access camera')
      console.error(error)
    }
  }

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach(track => track.stop())
      videoRef.current.srcObject = null
      setIsCameraActive(false)
    }
  }

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d')
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth
        canvasRef.current.height = videoRef.current.videoHeight
        context.drawImage(videoRef.current, 0, 0)

        canvasRef.current.toBlob((blob) => {
          if (blob) {
            setPhotoBlob(blob)
            setCapturedPhoto(URL.createObjectURL(blob))
            stopCamera()
            toast.success('Photo captured successfully')
          }
        }, 'image/jpeg', 0.9)
      }
    }
  }

  const retakePhoto = () => {
    setCapturedPhoto(null)
    setPhotoBlob(null)
    startCamera()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!visitorName || !visitorPhone || !purposeId || !idProofType || !idProofNumber) {
      toast.error('Please fill in all required fields')
      return
    }

    setIsSubmitting(true)

    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

      const formData = new FormData()
      formData.append('visitor_name', visitorName)
      formData.append('visitor_phone', visitorPhone)
      if (visitorEmail) formData.append('visitor_email', visitorEmail)
      if (company) formData.append('company', company)
      formData.append('id_proof_type', idProofType)
      formData.append('id_proof_number', idProofNumber)
      formData.append('purpose_id', purposeId)
      if (purposeDetails) formData.append('purpose_details', purposeDetails)
      if (hostId) formData.append('host_id', hostId)
      if (itemsBroughtIn) formData.append('items_brought_in', itemsBroughtIn)
      if (vehicleNumber) formData.append('vehicle_number', vehicleNumber)
      if (vehicleType) formData.append('vehicle_type', vehicleType)
      if (remarks) formData.append('remarks', remarks)
      if (photoBlob) formData.append('visitor_photo', photoBlob, 'photo.jpg')

      let data
      try {
        const response = await axios.post(`${baseUrl}/visitors/passes/quick_checkin/`, formData)
        data = response.data
      } catch (err) {
        if (axios.isAxiosError(err)) {
          throw new Error(err.response?.data?.error || 'Check-in failed')
        }
        throw err
      }
      toast.success(`Visitor checked in successfully! Pass: ${data.pass_number}`)

      // Reset form
      resetForm()
      navigate({ to: '/admin/visitors' })
    } catch (error: any) {
      toast.error(error.message || 'Failed to check in visitor')
      console.error(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setVisitorName('')
    setVisitorPhone('')
    setVisitorEmail('')
    setCompany('')
    setIdProofType('aadhaar')
    setIdProofNumber('')
    setPurposeId('')
    setPurposeDetails('')
    setHostId('')
    setItemsBroughtIn('')
    setVehicleNumber('')
    setVehicleType('')
    setRemarks('')
    setCapturedPhoto(null)
    setPhotoBlob(null)
  }

  return (
    <AdminLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Quick Check-In</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Photo Capture */}
          <Card>
            <CardHeader>
              <CardTitle>Visitor Photo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!isCameraActive && !capturedPhoto && (
                <Button type="button" onClick={startCamera} className="w-full">
                  <Camera className="mr-2 h-4 w-4" />
                  Start Camera
                </Button>
              )}

              {isCameraActive && (
                <div className="space-y-4">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full rounded-lg border"
                  />
                  <div className="flex gap-2">
                    <Button type="button" onClick={capturePhoto} className="flex-1">
                      <Camera className="mr-2 h-4 w-4" />
                      Capture Photo
                    </Button>
                    <Button type="button" onClick={stopCamera} variant="outline">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              {capturedPhoto && (
                <div className="space-y-4">
                  <img
                    src={capturedPhoto}
                    alt="Captured"
                    className="w-full rounded-lg border"
                  />
                  <Button type="button" onClick={retakePhoto} variant="outline" className="w-full">
                    Retake Photo
                  </Button>
                </div>
              )}

              <canvas ref={canvasRef} className="hidden" />
            </CardContent>
          </Card>

          {/* Visitor Details */}
          <Card>
            <CardHeader>
              <CardTitle>Visitor Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={visitorPhone}
                    onChange={(e) => setVisitorPhone(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={visitorEmail}
                    onChange={(e) => setVisitorEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="company">Company/Organization</Label>
                  <Input
                    id="company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="idType">ID Proof Type *</Label>
                  <Select value={idProofType} onValueChange={setIdProofType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="aadhaar">Aadhaar Card</SelectItem>
                      <SelectItem value="pan">PAN Card</SelectItem>
                      <SelectItem value="driving_license">Driving License</SelectItem>
                      <SelectItem value="voter_id">Voter ID</SelectItem>
                      <SelectItem value="passport">Passport</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="idNumber">ID Proof Number *</Label>
                  <Input
                    id="idNumber"
                    value={idProofNumber}
                    onChange={(e) => setIdProofNumber(e.target.value)}
                    required
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Visit Details */}
          <Card>
            <CardHeader>
              <CardTitle>Visit Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="purpose">Purpose *</Label>
                  <Select value={purposeId} onValueChange={setPurposeId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select purpose" />
                    </SelectTrigger>
                    <SelectContent>
                      {purposes.map((purpose) => (
                        <SelectItem key={purpose.id} value={purpose.id}>
                          {purpose.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="host">Person to Meet</Label>
                  <Select value={hostId} onValueChange={setHostId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select employee" />
                    </SelectTrigger>
                    <SelectContent>
                      {hosts.map((host) => (
                        <SelectItem key={host.id} value={host.id}>
                          {host.full_name} ({host.employee_code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="purposeDetails">Purpose Details</Label>
                <Textarea
                  id="purposeDetails"
                  value={purposeDetails}
                  onChange={(e) => setPurposeDetails(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="vehicle">Vehicle Number</Label>
                  <Input
                    id="vehicle"
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    placeholder="DL01AB1234"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="vehicleType">Vehicle Type</Label>
                  <Input
                    id="vehicleType"
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    placeholder="Car, Bike, etc."
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="items">Items Brought In</Label>
                <Textarea
                  id="items"
                  value={itemsBroughtIn}
                  onChange={(e) => setItemsBroughtIn(e.target.value)}
                  rows={2}
                  placeholder="Laptop, Camera, Bag, etc."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="remarks">Remarks</Label>
                <Textarea
                  id="remarks"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex gap-4">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1"
            >
              <CheckCircle className="mr-2 h-4 w-4" />
              {isSubmitting ? 'Checking In...' : 'Check In Visitor'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate({ to: '/admin/visitors' })}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </AdminLayout>
  )
}

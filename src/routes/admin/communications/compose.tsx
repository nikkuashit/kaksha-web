/**
 * Compose Communication Page
 * Create new messages, announcements, or bulk communications
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { Send, Mail, MessageSquare, Megaphone } from 'lucide-react'
import { toast } from 'sonner'

export const Route = createFileRoute('/admin/communications/compose')({
  component: ComposePage,
})

function ComposePage() {
  const [type, setType] = useState<'message' | 'announcement' | 'bulk'>('message')

  const communicationTypes = [
    {
      value: 'message',
      label: 'Direct Message',
      description: 'Send a message to a specific user',
      icon: MessageSquare,
      color: 'bg-purple-500',
    },
    {
      value: 'announcement',
      label: 'Announcement',
      description: 'Create a new announcement',
      icon: Megaphone,
      color: 'bg-blue-500',
    },
    {
      value: 'bulk',
      label: 'Bulk Communication',
      description: 'Send to multiple recipients',
      icon: Mail,
      color: 'bg-green-500',
    },
  ]

  return (
    <AdminLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Compose</h1>
          <p className="text-muted-foreground">Create and send communications</p>
        </div>

        {/* Communication Type Selector */}
        <div className="bg-white rounded-lg border border-border p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Select Communication Type</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {communicationTypes.map((commType) => {
              const Icon = commType.icon
              return (
                <button
                  key={commType.value}
                  onClick={() => setType(commType.value as 'message' | 'announcement' | 'bulk')}
                  className={`p-4 rounded-lg border-2 transition-all text-left ${
                    type === commType.value
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <div
                    className={`w-12 h-12 ${commType.color} rounded-lg flex items-center justify-center mb-3`}
                  >
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h4 className="font-semibold text-foreground mb-1">{commType.label}</h4>
                  <p className="text-sm text-muted-foreground">{commType.description}</p>
                </button>
              )
            })}
          </div>
        </div>

        {/* Compose Form */}
        <div className="bg-white rounded-lg border border-border p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Compose {type === 'message' ? 'Message' : type === 'announcement' ? 'Announcement' : 'Bulk Communication'}</h3>

          <div className="space-y-4">
            {type === 'message' && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Recipient
                </label>
                <input
                  type="text"
                  placeholder="Search for a user..."
                  className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            )}

            {type === 'bulk' && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Target Audience
                </label>
                <select className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary">
                  <option value="all">All Users</option>
                  <option value="students">Students</option>
                  <option value="parents">Parents</option>
                  <option value="staff">Staff</option>
                  <option value="teachers">Teachers</option>
                </select>
              </div>
            )}

            {type === 'announcement' && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Type
                    </label>
                    <select className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary">
                      <option value="general">General</option>
                      <option value="academic">Academic</option>
                      <option value="event">Event</option>
                      <option value="holiday">Holiday</option>
                      <option value="urgent">Urgent</option>
                      <option value="exam">Exam</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Priority
                    </label>
                    <select className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary">
                      <option value="low">Low</option>
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                {type === 'message' ? 'Subject' : 'Title'}
              </label>
              <input
                type="text"
                placeholder={`Enter ${type === 'message' ? 'subject' : 'title'}...`}
                className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                {type === 'message' ? 'Message' : 'Content'}
              </label>
              <textarea
                rows={8}
                placeholder="Type your message..."
                className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Attachments
              </label>
              <input
                type="file"
                multiple
                className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4">
              <button
                onClick={() => toast.info('Save as draft feature coming soon')}
                className="px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
              >
                Save as Draft
              </button>
              <button
                onClick={() => toast.info('Send functionality coming soon')}
                className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
              >
                <Send className="w-4 h-4" />
                Send {type === 'bulk' ? 'to All' : ''}
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}

/**
 * Messages Management Page
 * Inbox/Sent messaging interface
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { useInbox, useSentMessages, useMarkMessageRead } from '../../../hooks/useCommunications'
import {
  Inbox,
  Send,
  Search,
  Mail,
  MailOpen,
  Calendar,
  User,
  AlertCircle,
  Plus,
} from 'lucide-react'
import { toast } from 'sonner'

export const Route = createFileRoute('/admin/communications/messages')({
  component: MessagesManager,
})

function MessagesManager() {
  const [tab, setTab] = useState<'inbox' | 'sent'>('inbox')
  const [search, setSearch] = useState('')

  const inboxParams = { search: search || undefined }
  const sentParams = { search: search || undefined }

  const { data: inboxData, isLoading: inboxLoading, error: inboxError } = useInbox(inboxParams)
  const { data: sentData, isLoading: sentLoading, error: sentError } = useSentMessages(sentParams)

  const markReadMutation = useMarkMessageRead()

  const messages = tab === 'inbox' ? inboxData?.results || [] : sentData?.results || []
  const isLoading = tab === 'inbox' ? inboxLoading : sentLoading
  const error = tab === 'inbox' ? inboxError : sentError

  const handleMarkRead = async (messageId: string) => {
    try {
      await markReadMutation.mutateAsync(messageId)
      toast.success('Message marked as read')
    } catch (err) {
      toast.error('Failed to mark message as read')
    }
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Messages</h1>
            <p className="text-muted-foreground">View and manage your messages</p>
          </div>
          <button
            onClick={() => toast.info('Compose message modal coming soon')}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Compose Message
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-4 border-b border-border">
          <button
            onClick={() => setTab('inbox')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
              tab === 'inbox'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Inbox className="w-4 h-4" />
            Inbox
            {inboxData && inboxData.count > 0 && (
              <span className="px-2 py-0.5 text-xs bg-primary/10 text-primary rounded-full">
                {inboxData.count}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('sent')}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
              tab === 'sent'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Send className="w-4 h-4" />
            Sent
            {sentData && sentData.count > 0 && (
              <span className="px-2 py-0.5 text-xs bg-muted text-muted-foreground rounded-full">
                {sentData.count}
              </span>
            )}
          </button>
        </div>

        {/* Search */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search messages..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" />
              <p className="text-sm text-destructive">Failed to load messages</p>
            </div>
          </div>
        )}

        {/* Messages List */}
        <div className="space-y-2">
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-lg border border-border p-4">
                  <div className="space-y-2 animate-pulse">
                    <div className="h-5 bg-muted rounded w-3/4" />
                    <div className="h-4 bg-muted rounded w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="bg-white rounded-lg border border-border p-12 text-center">
              <Mail className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No messages found</h3>
              <p className="text-sm text-muted-foreground">
                {tab === 'inbox' ? 'Your inbox is empty' : 'No sent messages'}
              </p>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`bg-white rounded-lg border border-border p-4 hover:shadow-md transition-shadow cursor-pointer ${
                  !message.is_read && tab === 'inbox' ? 'bg-blue-50/30' : ''
                }`}
                onClick={() => {
                  if (!message.is_read && tab === 'inbox') {
                    handleMarkRead(message.id)
                  }
                }}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    {tab === 'inbox' ? (
                      message.is_read ? (
                        <MailOpen className="w-5 h-5 text-muted-foreground" />
                      ) : (
                        <Mail className="w-5 h-5 text-primary" />
                      )
                    ) : (
                      <Send className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3
                        className={`text-sm font-semibold truncate ${
                          !message.is_read && tab === 'inbox'
                            ? 'text-foreground'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {message.subject}
                      </h3>
                      {!message.is_read && tab === 'inbox' && (
                        <span className="px-2 py-0.5 text-xs font-medium bg-primary text-primary-foreground rounded-full">
                          New
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                      {message.content}
                    </p>

                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        {tab === 'inbox' ? message.sender_name : message.recipient_name}
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(message.created_at).toLocaleDateString(intlLocale())}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminLayout>
  )
}

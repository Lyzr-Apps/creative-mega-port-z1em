'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Label } from '@/components/ui/label'
import { FiSend, FiSearch, FiSettings, FiPlus, FiX, FiZap, FiFileText, FiCheck, FiCheckCircle, FiChevronLeft, FiMessageSquare } from 'react-icons/fi'

// ===================== TYPES =====================

const AGENT_ID = '699d9365bb917835c88b20f1'

interface Contact {
  id: string
  name: string
  avatar: string
  status: 'online' | 'offline' | 'away'
  statusMessage?: string
}

interface Message {
  id: string
  senderId: string
  text: string
  timestamp: Date
  status: 'sent' | 'delivered' | 'read'
}

interface Conversation {
  id: string
  contact: Contact
  messages: Message[]
  unreadCount: number
  lastActivity: Date
}

interface SmartReplySuggestion {
  text: string
  tone: string
}

interface UserProfile {
  name: string
  statusMessage: string
  notifications: boolean
}

// ===================== MOCK DATA =====================

function createMockData(): Conversation[] {
  const contacts: Contact[] = [
    { id: 'c1', name: 'Sarah Chen', avatar: 'SC', status: 'online', statusMessage: 'Working on the project' },
    { id: 'c2', name: 'James Wilson', avatar: 'JW', status: 'online', statusMessage: 'Available' },
    { id: 'c3', name: 'Maria Garcia', avatar: 'MG', status: 'offline' },
    { id: 'c4', name: 'Alex Thompson', avatar: 'AT', status: 'away', statusMessage: 'In a meeting' },
    { id: 'c5', name: 'Emma Roberts', avatar: 'ER', status: 'online', statusMessage: 'Hey there!' },
    { id: 'c6', name: 'David Kim', avatar: 'DK', status: 'offline' },
    { id: 'c7', name: 'Lisa Park', avatar: 'LP', status: 'online' },
    { id: 'c8', name: 'Ryan Foster', avatar: 'RF', status: 'away', statusMessage: 'On vacation' },
  ]

  const now = new Date(2026, 1, 24, 14, 30, 0)

  const conversations: Conversation[] = [
    {
      id: 'conv1',
      contact: contacts[0],
      unreadCount: 2,
      lastActivity: new Date(now.getTime() - 5 * 60000),
      messages: [
        { id: 'm1', senderId: 'c1', text: 'Hey! Have you seen the latest design mockups?', timestamp: new Date(now.getTime() - 120 * 60000), status: 'read' },
        { id: 'm2', senderId: 'me', text: 'Not yet, can you share the link?', timestamp: new Date(now.getTime() - 118 * 60000), status: 'read' },
        { id: 'm3', senderId: 'c1', text: 'Sure! I just uploaded them to the shared drive. The navigation redesign looks amazing.', timestamp: new Date(now.getTime() - 115 * 60000), status: 'read' },
        { id: 'm4', senderId: 'me', text: 'Awesome, I will take a look right away!', timestamp: new Date(now.getTime() - 110 * 60000), status: 'read' },
        { id: 'm5', senderId: 'c1', text: 'Let me know what you think about the color scheme. I went with a minimal white theme.', timestamp: new Date(now.getTime() - 60 * 60000), status: 'read' },
        { id: 'm6', senderId: 'me', text: 'The white theme is clean. Maybe we could add some subtle accent colors?', timestamp: new Date(now.getTime() - 55 * 60000), status: 'read' },
        { id: 'm7', senderId: 'c1', text: 'Great idea! I was thinking a soft blue or teal accent.', timestamp: new Date(now.getTime() - 30 * 60000), status: 'read' },
        { id: 'm8', senderId: 'me', text: 'Teal would be perfect. It adds warmth without being too bold.', timestamp: new Date(now.getTime() - 25 * 60000), status: 'read' },
        { id: 'm9', senderId: 'c1', text: 'I will update the mockups tonight. Also, the client wants to review by Friday.', timestamp: new Date(now.getTime() - 10 * 60000), status: 'read' },
        { id: 'm10', senderId: 'c1', text: 'Can we schedule a quick sync tomorrow morning?', timestamp: new Date(now.getTime() - 5 * 60000), status: 'delivered' },
      ],
    },
    {
      id: 'conv2',
      contact: contacts[1],
      unreadCount: 0,
      lastActivity: new Date(now.getTime() - 30 * 60000),
      messages: [
        { id: 'm11', senderId: 'me', text: 'James, did you finish the API integration?', timestamp: new Date(now.getTime() - 180 * 60000), status: 'read' },
        { id: 'm12', senderId: 'c2', text: 'Almost done! Just working on the error handling.', timestamp: new Date(now.getTime() - 175 * 60000), status: 'read' },
        { id: 'm13', senderId: 'me', text: 'Make sure to add retry logic for network failures.', timestamp: new Date(now.getTime() - 170 * 60000), status: 'read' },
        { id: 'm14', senderId: 'c2', text: 'Already on it. I added exponential backoff with a max of 3 retries.', timestamp: new Date(now.getTime() - 160 * 60000), status: 'read' },
        { id: 'm15', senderId: 'me', text: 'Perfect. What about the rate limiting?', timestamp: new Date(now.getTime() - 150 * 60000), status: 'read' },
        { id: 'm16', senderId: 'c2', text: 'I implemented a token bucket algorithm. Should handle the load well.', timestamp: new Date(now.getTime() - 140 * 60000), status: 'read' },
        { id: 'm17', senderId: 'me', text: 'Great work! Can you push the changes for code review?', timestamp: new Date(now.getTime() - 90 * 60000), status: 'read' },
        { id: 'm18', senderId: 'c2', text: 'Just pushed! PR is ready for review.', timestamp: new Date(now.getTime() - 30 * 60000), status: 'read' },
      ],
    },
    {
      id: 'conv3',
      contact: contacts[2],
      unreadCount: 3,
      lastActivity: new Date(now.getTime() - 15 * 60000),
      messages: [
        { id: 'm19', senderId: 'c3', text: 'Hi! I wanted to discuss the marketing strategy for Q2.', timestamp: new Date(now.getTime() - 240 * 60000), status: 'read' },
        { id: 'm20', senderId: 'me', text: 'Sure, what did you have in mind?', timestamp: new Date(now.getTime() - 235 * 60000), status: 'read' },
        { id: 'm21', senderId: 'c3', text: 'I think we should focus more on content marketing and SEO this quarter.', timestamp: new Date(now.getTime() - 230 * 60000), status: 'read' },
        { id: 'm22', senderId: 'me', text: 'Agreed. Our blog traffic has been growing steadily.', timestamp: new Date(now.getTime() - 225 * 60000), status: 'read' },
        { id: 'm23', senderId: 'c3', text: 'Exactly! I prepared a content calendar. Want me to share it?', timestamp: new Date(now.getTime() - 220 * 60000), status: 'read' },
        { id: 'm24', senderId: 'me', text: 'Yes please, that would be helpful.', timestamp: new Date(now.getTime() - 215 * 60000), status: 'read' },
        { id: 'm25', senderId: 'c3', text: 'Sent! Also, I think we should increase our social media posting frequency.', timestamp: new Date(now.getTime() - 60 * 60000), status: 'read' },
        { id: 'm26', senderId: 'c3', text: 'Maybe 3-4 posts per week on LinkedIn and Twitter?', timestamp: new Date(now.getTime() - 30 * 60000), status: 'delivered' },
        { id: 'm27', senderId: 'c3', text: 'What do you think about starting a podcast too?', timestamp: new Date(now.getTime() - 15 * 60000), status: 'delivered' },
      ],
    },
    {
      id: 'conv4',
      contact: contacts[3],
      unreadCount: 0,
      lastActivity: new Date(now.getTime() - 60 * 60000),
      messages: [
        { id: 'm28', senderId: 'c4', text: 'The client demo went really well today!', timestamp: new Date(now.getTime() - 300 * 60000), status: 'read' },
        { id: 'm29', senderId: 'me', text: 'That is fantastic news! What was their feedback?', timestamp: new Date(now.getTime() - 295 * 60000), status: 'read' },
        { id: 'm30', senderId: 'c4', text: 'They loved the dashboard and the real-time analytics features.', timestamp: new Date(now.getTime() - 290 * 60000), status: 'read' },
        { id: 'm31', senderId: 'me', text: 'Did they have any concerns?', timestamp: new Date(now.getTime() - 280 * 60000), status: 'read' },
        { id: 'm32', senderId: 'c4', text: 'They asked about mobile responsiveness and offline support.', timestamp: new Date(now.getTime() - 270 * 60000), status: 'read' },
        { id: 'm33', senderId: 'me', text: 'We can definitely add PWA support. I will look into it.', timestamp: new Date(now.getTime() - 265 * 60000), status: 'read' },
        { id: 'm34', senderId: 'c4', text: 'Perfect! They want to sign for 12 months. Meeting again next week.', timestamp: new Date(now.getTime() - 60 * 60000), status: 'read' },
      ],
    },
    {
      id: 'conv5',
      contact: contacts[4],
      unreadCount: 1,
      lastActivity: new Date(now.getTime() - 45 * 60000),
      messages: [
        { id: 'm35', senderId: 'me', text: 'Emma, are we still on for the team lunch on Friday?', timestamp: new Date(now.getTime() - 360 * 60000), status: 'read' },
        { id: 'm36', senderId: 'c5', text: 'Absolutely! I was thinking we could try that new Italian place downtown.', timestamp: new Date(now.getTime() - 355 * 60000), status: 'read' },
        { id: 'm37', senderId: 'me', text: 'Sounds great! I will make a reservation for 8 people.', timestamp: new Date(now.getTime() - 350 * 60000), status: 'read' },
        { id: 'm38', senderId: 'c5', text: 'Make sure to mention Sarah is vegetarian and David has a nut allergy.', timestamp: new Date(now.getTime() - 345 * 60000), status: 'read' },
        { id: 'm39', senderId: 'me', text: 'Good call, I will note that when booking.', timestamp: new Date(now.getTime() - 340 * 60000), status: 'read' },
        { id: 'm40', senderId: 'c5', text: 'Also, I wanted to ask about the new onboarding flow. Have you had time to review it?', timestamp: new Date(now.getTime() - 45 * 60000), status: 'delivered' },
      ],
    },
    {
      id: 'conv6',
      contact: contacts[5],
      unreadCount: 0,
      lastActivity: new Date(now.getTime() - 120 * 60000),
      messages: [
        { id: 'm41', senderId: 'c6', text: 'Hey, the deployment to staging is complete.', timestamp: new Date(now.getTime() - 180 * 60000), status: 'read' },
        { id: 'm42', senderId: 'me', text: 'Any issues during the deployment?', timestamp: new Date(now.getTime() - 175 * 60000), status: 'read' },
        { id: 'm43', senderId: 'c6', text: 'Nope, all green! Tests passed and the build is stable.', timestamp: new Date(now.getTime() - 170 * 60000), status: 'read' },
        { id: 'm44', senderId: 'me', text: 'Excellent. Let us schedule production deployment for Wednesday.', timestamp: new Date(now.getTime() - 120 * 60000), status: 'read' },
      ],
    },
    {
      id: 'conv7',
      contact: contacts[6],
      unreadCount: 0,
      lastActivity: new Date(now.getTime() - 240 * 60000),
      messages: [
        { id: 'm45', senderId: 'me', text: 'Lisa, can you review the user research findings?', timestamp: new Date(now.getTime() - 480 * 60000), status: 'read' },
        { id: 'm46', senderId: 'c7', text: 'Already reviewed! The key insight is that users want simpler onboarding.', timestamp: new Date(now.getTime() - 470 * 60000), status: 'read' },
        { id: 'm47', senderId: 'me', text: 'That aligns with what I have been hearing too. Any specific pain points?', timestamp: new Date(now.getTime() - 460 * 60000), status: 'read' },
        { id: 'm48', senderId: 'c7', text: 'Too many steps in the signup flow. We should cut it to 3 steps max.', timestamp: new Date(now.getTime() - 240 * 60000), status: 'read' },
      ],
    },
    {
      id: 'conv8',
      contact: contacts[7],
      unreadCount: 0,
      lastActivity: new Date(now.getTime() - 1440 * 60000),
      messages: [
        { id: 'm49', senderId: 'c8', text: 'Just landed in Tokyo! The conference starts tomorrow.', timestamp: new Date(now.getTime() - 2880 * 60000), status: 'read' },
        { id: 'm50', senderId: 'me', text: 'Have a great time! Take lots of notes for us.', timestamp: new Date(now.getTime() - 2870 * 60000), status: 'read' },
        { id: 'm51', senderId: 'c8', text: 'Will do! I will present our case study on Day 2.', timestamp: new Date(now.getTime() - 1440 * 60000), status: 'read' },
      ],
    },
  ]

  return conversations
}

const SAMPLE_REPLIES: SmartReplySuggestion[] = [
  { text: 'Sure, let me check my calendar and get back to you!', tone: 'friendly' },
  { text: 'That sounds great, count me in!', tone: 'enthusiastic' },
  { text: 'I will look into this and follow up shortly.', tone: 'professional' },
]

const SIMULATED_RESPONSES: Record<string, string[]> = {
  default: [
    'Got it, thanks for letting me know!',
    'That makes sense. I will keep that in mind.',
    'Sounds good! Let me know if anything changes.',
    'Perfect, I appreciate the update.',
    'Great idea! Let us discuss this more tomorrow.',
  ],
}

// ===================== HELPERS =====================

function formatTime(date: Date): string {
  const hours = date.getHours()
  const minutes = date.getMinutes()
  const ampm = hours >= 12 ? 'PM' : 'AM'
  const displayHours = hours % 12 || 12
  return `${displayHours}:${minutes.toString().padStart(2, '0')} ${ampm}`
}

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'now'
  if (diffMins < 60) return `${diffMins}m`
  if (diffHours < 24) return `${diffHours}h`
  if (diffDays < 7) return `${diffDays}d`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ===================== ERROR BOUNDARY =====================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ===================== INLINE COMPONENTS =====================

function StatusDot({ status }: { status: 'online' | 'offline' | 'away' }) {
  const colorClass = status === 'online' ? 'bg-emerald-500' : status === 'away' ? 'bg-amber-400' : 'bg-gray-300'
  return <span className={cn('absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background', colorClass)} />
}

function AvatarCircle({ initials, size = 'md', status }: { initials: string; size?: 'sm' | 'md' | 'lg'; status?: 'online' | 'offline' | 'away' }) {
  const sizeClass = size === 'sm' ? 'w-9 h-9 text-xs' : size === 'lg' ? 'w-16 h-16 text-xl' : 'w-11 h-11 text-sm'
  return (
    <div className="relative inline-flex shrink-0">
      <div className={cn('rounded-full bg-primary/10 text-primary font-semibold flex items-center justify-center', sizeClass)}>
        {initials}
      </div>
      {status && <StatusDot status={status} />}
    </div>
  )
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      <div className="flex items-end gap-1">
        <AvatarCircle initials="" size="sm" />
        <div className="bg-muted rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  )
}

function MessageBubble({ message, isMe }: { message: Message; isMe: boolean }) {
  return (
    <div className={cn('flex w-full px-4 py-0.5', isMe ? 'justify-end' : 'justify-start')}>
      <div className={cn('max-w-[75%] group')}>
        <div className={cn('px-4 py-2.5 text-sm leading-relaxed', isMe ? 'bg-primary text-primary-foreground rounded-2xl rounded-br-sm' : 'bg-muted text-foreground rounded-2xl rounded-bl-sm')}>
          {message.text}
        </div>
        <div className={cn('flex items-center gap-1 mt-0.5 px-1', isMe ? 'justify-end' : 'justify-start')}>
          <span className="text-[10px] text-muted-foreground/60">{formatTime(message.timestamp)}</span>
          {isMe && (
            <span className="text-[10px] text-muted-foreground/60">
              {message.status === 'read' ? <FiCheckCircle className="w-3 h-3 text-primary" /> : message.status === 'delivered' ? <FiCheck className="w-3 h-3" /> : <FiCheck className="w-3 h-3 opacity-50" />}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function EmptyChatState() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center max-w-sm px-6">
        <div className="w-20 h-20 rounded-full bg-primary/5 flex items-center justify-center mx-auto mb-6">
          <FiMessageSquare className="w-9 h-9 text-primary/40" />
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">Start a Conversation</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">Select a chat from the sidebar or start a new conversation to begin messaging.</p>
      </div>
    </div>
  )
}

// ===================== MAIN PAGE =====================

export default function Page() {
  // State
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConvId, setActiveConvId] = useState<string | null>(null)
  const [inputText, setInputText] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [showSampleData, setShowSampleData] = useState(false)
  const [showSidebar, setShowSidebar] = useState(true)
  const [isTyping, setIsTyping] = useState(false)
  const [smartReplies, setSmartReplies] = useState<SmartReplySuggestion[]>([])
  const [loadingSmartReply, setLoadingSmartReply] = useState(false)
  const [showSummary, setShowSummary] = useState(false)
  const [summaryText, setSummaryText] = useState('')
  const [loadingSummary, setLoadingSummary] = useState(false)
  const [summaryError, setSummaryError] = useState('')
  const [smartReplyError, setSmartReplyError] = useState('')
  const [showNewChat, setShowNewChat] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [profile, setProfile] = useState<UserProfile>({ name: 'You', statusMessage: 'Available', notifications: true })

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Sample data toggle
  useEffect(() => {
    if (showSampleData) {
      setConversations(createMockData())
    } else {
      setConversations([])
      setActiveConvId(null)
      setSmartReplies([])
      setSummaryText('')
      setShowSummary(false)
    }
  }, [showSampleData])

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversations, activeConvId, isTyping])

  // Focus input when conversation changes
  useEffect(() => {
    if (activeConvId) {
      inputRef.current?.focus()
    }
  }, [activeConvId])

  const activeConversation = conversations.find(c => c.id === activeConvId) ?? null

  const filteredConversations = conversations.filter(c =>
    c.contact.name.toLowerCase().includes(searchQuery.toLowerCase())
  ).sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime())

  // Send message
  const handleSend = useCallback(() => {
    if (!inputText.trim() || !activeConvId) return

    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      senderId: 'me',
      text: inputText.trim(),
      timestamp: new Date(),
      status: 'sent',
    }

    setConversations(prev => prev.map(conv => {
      if (conv.id !== activeConvId) return conv
      return {
        ...conv,
        messages: [...conv.messages, newMsg],
        lastActivity: new Date(),
      }
    }))

    setInputText('')
    setSmartReplies([])

    // Simulate typing and response
    setIsTyping(true)
    const delay = 1200 + Math.floor(Math.random() * 1500)
    setTimeout(() => {
      setIsTyping(false)
      const responses = SIMULATED_RESPONSES.default
      const replyText = responses[Math.floor(Math.random() * responses.length)]
      const replyMsg: Message = {
        id: `msg-${Date.now()}-reply`,
        senderId: activeConversation?.contact.id ?? 'unknown',
        text: replyText,
        timestamp: new Date(),
        status: 'delivered',
      }
      setConversations(prev => prev.map(conv => {
        if (conv.id !== activeConvId) return conv
        return {
          ...conv,
          messages: [...conv.messages, replyMsg],
          lastActivity: new Date(),
        }
      }))
    }, delay)
  }, [inputText, activeConvId, activeConversation?.contact.id])

  // Smart Reply
  const handleSmartReply = useCallback(async () => {
    if (!activeConversation) return
    setLoadingSmartReply(true)
    setSmartReplyError('')
    setSmartReplies([])
    setActiveAgentId(AGENT_ID)

    const recentMessages = activeConversation.messages.slice(-8)
    const contextLines = recentMessages.map(m => {
      const sender = m.senderId === 'me' ? 'Me' : activeConversation.contact.name
      return `${sender}: ${m.text}`
    }).join('\n')

    const message = `Here is the recent conversation between me and ${activeConversation.contact.name}:\n\n${contextLines}\n\nGenerate smart reply suggestions for me to respond with. Provide 2-3 suggestions with different tones (friendly, professional, enthusiastic). Return as JSON with reply_suggestions array containing objects with text and tone fields.`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      setActiveAgentId(null)

      if (result.success) {
        let agentData = result?.response?.result
        if (typeof agentData === 'string') {
          agentData = parseLLMJson(agentData)
        }
        const suggestions = Array.isArray(agentData?.reply_suggestions) ? agentData.reply_suggestions : []
        if (suggestions.length > 0) {
          setSmartReplies(suggestions.slice(0, 3))
        } else {
          setSmartReplies(SAMPLE_REPLIES)
        }
      } else {
        setSmartReplyError(result?.error ?? 'Failed to get suggestions')
        setSmartReplies(SAMPLE_REPLIES)
      }
    } catch {
      setSmartReplyError('Failed to connect to AI agent')
      setSmartReplies(SAMPLE_REPLIES)
    }

    setLoadingSmartReply(false)
  }, [activeConversation])

  // Summarize
  const handleSummarize = useCallback(async () => {
    if (!activeConversation) return
    setLoadingSummary(true)
    setSummaryError('')
    setSummaryText('')
    setShowSummary(true)
    setActiveAgentId(AGENT_ID)

    const allMessages = activeConversation.messages
    const contextLines = allMessages.map(m => {
      const sender = m.senderId === 'me' ? 'Me' : activeConversation.contact.name
      return `${sender}: ${m.text}`
    }).join('\n')

    const message = `Summarize this conversation between me and ${activeConversation.contact.name}:\n\n${contextLines}\n\nProvide a concise summary highlighting the key points, decisions made, and any action items. Return as JSON with a summary field.`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      setActiveAgentId(null)

      if (result.success) {
        let agentData = result?.response?.result
        if (typeof agentData === 'string') {
          agentData = parseLLMJson(agentData)
        }
        const summary = typeof agentData?.summary === 'string' ? agentData.summary : ''
        const composedMessage = typeof agentData?.composed_message === 'string' ? agentData.composed_message : ''
        setSummaryText(summary || composedMessage || 'No summary available.')
      } else {
        setSummaryError(result?.error ?? 'Failed to generate summary')
      }
    } catch {
      setSummaryError('Failed to connect to AI agent')
    }

    setLoadingSummary(false)
  }, [activeConversation])

  // Select conversation
  const selectConversation = useCallback((convId: string) => {
    setActiveConvId(convId)
    setSmartReplies([])
    setSummaryText('')
    setShowSummary(false)
    setSmartReplyError('')
    setSummaryError('')
    // Mark as read
    setConversations(prev => prev.map(c => c.id === convId ? { ...c, unreadCount: 0 } : c))
    // Collapse sidebar on mobile
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setShowSidebar(false)
    }
  }, [])

  // New chat from contact picker
  const handleStartChat = useCallback((contact: Contact) => {
    const existingConv = conversations.find(c => c.contact.id === contact.id)
    if (existingConv) {
      setActiveConvId(existingConv.id)
    } else {
      const newConv: Conversation = {
        id: `conv-${Date.now()}`,
        contact,
        messages: [],
        unreadCount: 0,
        lastActivity: new Date(),
      }
      setConversations(prev => [newConv, ...prev])
      setActiveConvId(newConv.id)
    }
    setShowNewChat(false)
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setShowSidebar(false)
    }
  }, [conversations])

  const allContacts: Contact[] = [
    { id: 'c1', name: 'Sarah Chen', avatar: 'SC', status: 'online' },
    { id: 'c2', name: 'James Wilson', avatar: 'JW', status: 'online' },
    { id: 'c3', name: 'Maria Garcia', avatar: 'MG', status: 'offline' },
    { id: 'c4', name: 'Alex Thompson', avatar: 'AT', status: 'away' },
    { id: 'c5', name: 'Emma Roberts', avatar: 'ER', status: 'online' },
    { id: 'c6', name: 'David Kim', avatar: 'DK', status: 'offline' },
    { id: 'c7', name: 'Lisa Park', avatar: 'LP', status: 'online' },
    { id: 'c8', name: 'Ryan Foster', avatar: 'RF', status: 'away' },
  ]

  const getLastMessagePreview = (conv: Conversation): string => {
    if (conv.messages.length === 0) return 'No messages yet'
    const last = conv.messages[conv.messages.length - 1]
    const prefix = last.senderId === 'me' ? 'You: ' : ''
    const text = `${prefix}${last.text}`
    return text.length > 45 ? text.slice(0, 45) + '...' : text
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen h-screen bg-background text-foreground flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 border-b border-border bg-card flex items-center justify-between px-4 shrink-0 z-20">
          <div className="flex items-center gap-3">
            <button className="md:hidden p-1.5 rounded-lg hover:bg-muted transition-colors" onClick={() => setShowSidebar(!showSidebar)}>
              {showSidebar ? <FiX className="w-5 h-5" /> : <FiMessageSquare className="w-5 h-5" />}
            </button>
            <h1 className="text-lg font-semibold tracking-tight">QuickChat</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
            </div>
            <button onClick={() => setShowProfile(true)} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
              <FiSettings className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <aside className={cn('w-80 border-r border-border bg-card flex flex-col shrink-0 transition-all duration-300 z-10', 'absolute md:relative h-[calc(100vh-3.5rem)] md:h-auto', showSidebar ? 'translate-x-0' : '-translate-x-full md:translate-x-0')}>
            {/* Search */}
            <div className="p-3 border-b border-border">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search conversations..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 h-9 bg-muted/50 border-transparent focus:border-border text-sm" />
              </div>
            </div>

            {/* Conversation List */}
            <ScrollArea className="flex-1">
              <div className="py-1">
                {filteredConversations.length === 0 && (
                  <div className="px-4 py-12 text-center">
                    <FiMessageSquare className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">{showSampleData ? 'No matching conversations' : 'No conversations yet'}</p>
                    <p className="text-xs text-muted-foreground/60 mt-1">{showSampleData ? 'Try a different search' : 'Enable Sample Data to explore'}</p>
                  </div>
                )}
                {filteredConversations.map(conv => (
                  <button key={conv.id} onClick={() => selectConversation(conv.id)} className={cn('w-full flex items-center gap-3 px-3 py-3 hover:bg-muted/50 transition-colors text-left', activeConvId === conv.id && 'bg-muted')}>
                    <AvatarCircle initials={conv.contact.avatar} status={conv.contact.status} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium truncate">{conv.contact.name}</span>
                        <span className="text-[10px] text-muted-foreground shrink-0 ml-2">{formatRelativeTime(conv.lastActivity)}</span>
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <p className="text-xs text-muted-foreground truncate pr-2">{getLastMessagePreview(conv)}</p>
                        {conv.unreadCount > 0 && (
                          <Badge className="h-5 min-w-[20px] text-[10px] px-1.5 shrink-0">{conv.unreadCount}</Badge>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>

            {/* New Chat FAB */}
            <div className="p-3 border-t border-border">
              <Button onClick={() => setShowNewChat(true)} className="w-full h-9 gap-2 text-sm" size="sm">
                <FiPlus className="w-4 h-4" />
                New Chat
              </Button>
            </div>
          </aside>

          {/* Chat Area */}
          <main className="flex-1 flex flex-col min-w-0 relative">
            {!activeConversation ? (
              <EmptyChatState />
            ) : (
              <>
                {/* Chat Header */}
                <div className="h-14 border-b border-border bg-card flex items-center justify-between px-4 shrink-0">
                  <div className="flex items-center gap-3">
                    <button className="md:hidden p-1 rounded-lg hover:bg-muted transition-colors" onClick={() => { setShowSidebar(true); setActiveConvId(null) }}>
                      <FiChevronLeft className="w-5 h-5" />
                    </button>
                    <AvatarCircle initials={activeConversation.contact.avatar} size="sm" status={activeConversation.contact.status} />
                    <div>
                      <h2 className="text-sm font-semibold leading-tight">{activeConversation.contact.name}</h2>
                      <p className="text-[11px] text-muted-foreground leading-tight">
                        {activeConversation.contact.status === 'online' ? 'Online' : activeConversation.contact.status === 'away' ? 'Away' : 'Offline'}
                        {activeConversation.contact.statusMessage ? ` - ${activeConversation.contact.statusMessage}` : ''}
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleSummarize} disabled={loadingSummary || activeConversation.messages.length === 0} className="h-8 text-xs gap-1.5">
                    {loadingSummary ? (
                      <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <FiFileText className="w-3.5 h-3.5" />
                    )}
                    Summarize
                  </Button>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1">
                  <div className="py-4 space-y-0.5">
                    {activeConversation.messages.length === 0 && (
                      <div className="flex items-center justify-center py-20">
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground">No messages yet</p>
                          <p className="text-xs text-muted-foreground/60 mt-1">Say hello to start the conversation!</p>
                        </div>
                      </div>
                    )}
                    {activeConversation.messages.map(msg => (
                      <MessageBubble key={msg.id} message={msg} isMe={msg.senderId === 'me'} />
                    ))}
                    {isTyping && <TypingDots />}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>

                {/* Smart Reply Chips */}
                {(smartReplies.length > 0 || loadingSmartReply || smartReplyError) && (
                  <div className="border-t border-border bg-muted/30 px-4 py-2.5">
                    {loadingSmartReply ? (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        Generating smart replies...
                      </div>
                    ) : smartReplyError ? (
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-destructive">{smartReplyError}</p>
                        <button onClick={() => setSmartReplyError('')} className="text-xs text-muted-foreground hover:text-foreground"><FiX className="w-3.5 h-3.5" /></button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {smartReplies.map((reply, idx) => (
                          <button key={idx} onClick={() => { setInputText(reply.text); setSmartReplies([]); inputRef.current?.focus() }} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border rounded-full text-xs hover:bg-primary/5 hover:border-primary/30 transition-colors">
                            <span className="text-foreground">{reply.text}</span>
                            {reply.tone && <Badge variant="secondary" className="text-[9px] px-1.5 py-0">{reply.tone}</Badge>}
                          </button>
                        ))}
                        <button onClick={() => setSmartReplies([])} className="p-1.5 rounded-full hover:bg-muted transition-colors">
                          <FiX className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Input Bar */}
                <div className="border-t border-border bg-card p-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={handleSmartReply} disabled={loadingSmartReply || activeConversation.messages.length === 0} className="h-9 w-9 p-0 shrink-0" title="Smart Reply">
                      <FiZap className={cn('w-4 h-4', loadingSmartReply ? 'animate-pulse text-primary' : 'text-muted-foreground')} />
                    </Button>
                    <Input ref={inputRef} placeholder="Type a message..." value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }} className="flex-1 h-9 bg-muted/50 border-transparent focus:border-border text-sm" />
                    <Button size="sm" onClick={handleSend} disabled={!inputText.trim()} className="h-9 w-9 p-0 shrink-0">
                      <FiSend className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </main>
        </div>

        {/* Summary Overlay */}
        <Sheet open={showSummary} onOpenChange={setShowSummary}>
          <SheetContent side="right" className="w-full sm:w-[400px]">
            <SheetHeader>
              <SheetTitle>Conversation Summary</SheetTitle>
              <SheetDescription>
                {activeConversation ? `Summary of your chat with ${activeConversation.contact.name}` : 'AI-generated conversation summary'}
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6">
              {loadingSummary ? (
                <div className="space-y-3">
                  <div className="h-4 bg-muted rounded animate-pulse w-full" />
                  <div className="h-4 bg-muted rounded animate-pulse w-5/6" />
                  <div className="h-4 bg-muted rounded animate-pulse w-4/6" />
                  <div className="h-4 bg-muted rounded animate-pulse w-full" />
                  <div className="h-4 bg-muted rounded animate-pulse w-3/4" />
                </div>
              ) : summaryError ? (
                <div className="p-4 bg-destructive/5 border border-destructive/20 rounded-xl">
                  <p className="text-sm text-destructive">{summaryError}</p>
                  <Button variant="outline" size="sm" onClick={handleSummarize} className="mt-3 text-xs">
                    Retry
                  </Button>
                </div>
              ) : summaryText ? (
                <div className="p-4 bg-muted/50 rounded-xl border border-border">
                  {renderMarkdown(summaryText)}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No summary available.</p>
              )}
            </div>
          </SheetContent>
        </Sheet>

        {/* New Chat Modal */}
        <Dialog open={showNewChat} onOpenChange={setShowNewChat}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>New Conversation</DialogTitle>
              <DialogDescription>Select a contact to start a new chat.</DialogDescription>
            </DialogHeader>
            <div className="mt-2 space-y-1 max-h-[300px] overflow-y-auto">
              {allContacts.map(contact => (
                <button key={contact.id} onClick={() => handleStartChat(contact)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-muted transition-colors text-left">
                  <AvatarCircle initials={contact.avatar} size="sm" status={contact.status} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{contact.name}</p>
                    <p className="text-[11px] text-muted-foreground capitalize">{contact.status}</p>
                  </div>
                </button>
              ))}
            </div>
          </DialogContent>
        </Dialog>

        {/* Profile Settings Sheet */}
        <Sheet open={showProfile} onOpenChange={setShowProfile}>
          <SheetContent side="right" className="w-full sm:w-[380px]">
            <SheetHeader>
              <SheetTitle>Profile & Settings</SheetTitle>
              <SheetDescription>Manage your profile and preferences.</SheetDescription>
            </SheetHeader>
            <div className="mt-6 space-y-6">
              {/* Avatar */}
              <div className="flex flex-col items-center gap-3">
                <AvatarCircle initials={profile.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'U'} size="lg" status="online" />
                <p className="text-sm font-medium">{profile.name}</p>
              </div>

              <Separator />

              {/* Display Name */}
              <div className="space-y-2">
                <Label htmlFor="display-name" className="text-xs font-medium text-muted-foreground">Display Name</Label>
                <Input id="display-name" value={profile.name} onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))} className="h-9 text-sm" />
              </div>

              {/* Status Message */}
              <div className="space-y-2">
                <Label htmlFor="status-msg" className="text-xs font-medium text-muted-foreground">Status Message</Label>
                <Input id="status-msg" value={profile.statusMessage} onChange={(e) => setProfile(prev => ({ ...prev, statusMessage: e.target.value }))} placeholder="What are you up to?" className="h-9 text-sm" />
              </div>

              {/* Notifications */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Notifications</Label>
                  <p className="text-xs text-muted-foreground">Receive message notifications</p>
                </div>
                <Switch checked={profile.notifications} onCheckedChange={(checked) => setProfile(prev => ({ ...prev, notifications: checked }))} />
              </div>

              <Separator />

              {/* Agent Info */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">AI Agent</h4>
                <div className="p-3 bg-muted/50 rounded-xl border border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">Chat Assistant Agent</span>
                    <div className="flex items-center gap-1.5">
                      <span className={cn('w-2 h-2 rounded-full', activeAgentId === AGENT_ID ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500')} />
                      <span className="text-[10px] text-muted-foreground">{activeAgentId === AGENT_ID ? 'Active' : 'Ready'}</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground font-mono">{AGENT_ID}</p>
                  <p className="text-xs text-muted-foreground">Provides smart reply suggestions and conversation summaries.</p>
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>

        {/* Agent Status Bar (bottom) */}
        <div className="h-8 border-t border-border bg-card flex items-center justify-between px-4 shrink-0">
          <div className="flex items-center gap-2">
            <span className={cn('w-2 h-2 rounded-full', activeAgentId ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500')} />
            <span className="text-[10px] text-muted-foreground">
              {activeAgentId ? 'AI Agent processing...' : 'Chat Assistant Agent ready'}
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground font-mono">{AGENT_ID.slice(0, 8)}...</span>
        </div>
      </div>
    </ErrorBoundary>
  )
}

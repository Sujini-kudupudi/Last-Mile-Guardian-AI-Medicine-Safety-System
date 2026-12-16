'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Bot,
  BookOpen,
  CalendarClock,
  HeartPulse,
  Info,
  Loader2,
  Pill,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { apiFetch } from '@/lib/client'
import { cn } from '@/lib/utils'
import type { ChatMessage, ChatSource } from '@/lib/types'

interface HistoryResponse {
  messages: ChatMessage[]
  aiConfigured: boolean
  disclaimer: string
}

interface SendResponse {
  userMessage: ChatMessage
  assistantMessage: ChatMessage
  mode: 'openai' | 'local'
}

const SUGGESTIONS = [
  { icon: CalendarClock, title: 'Today’s schedule', question: 'What is my medicine schedule today?' },
  { icon: HeartPulse, title: 'My adherence', question: 'How is my adherence this week?' },
  { icon: Pill, title: 'Missed a dose', question: 'I missed a dose. What should I do?' },
  { icon: ShieldCheck, title: 'Check a combination', question: 'Do my medicines interact with each other?' },
]

function MessageContent({ content }: { content: string }) {
  return (
    <div className="prose-chat whitespace-pre-wrap">
      {content.split('\n').map((line, index) => {
        if (line === '') return <div key={index} className="h-2.5" aria-hidden="true" />
        if (/^-\s+/.test(line)) {
          return (
            <div key={index} className="mb-1 flex gap-2">
              <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-teal" aria-hidden="true" />
              <span>{line.replace(/^-\s+/, '')}</span>
            </div>
          )
        }
        const headingMatch = line.match(/^(MAJOR|MODERATE|MINOR|DO NOT COMBINE|COULD NOT VERIFY)\b/i)
        if (headingMatch) {
          return (
            <p key={index} className="mt-1 mb-1 font-bold text-navy">
              {line}
            </p>
          )
        }
        return <p key={index}>{line}</p>
      })}
    </div>
  )
}

function Sources({ sources }: { sources: ChatSource[] }) {
  if (sources.length === 0) return null
  return (
    <details className="mt-3 rounded-xl border border-border bg-[#f8fafc] group">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-xs font-bold text-navy marker:hidden [&::-webkit-details-marker]:hidden">
        <BookOpen className="size-3.5 text-teal-dark" />
        Sources ({sources.length})
        <span className="ml-auto text-muted-foreground transition-transform group-open:rotate-180">▾</span>
      </summary>
      <ol className="space-y-2 border-t border-border px-3 py-3">
        {sources.map((source, index) => (
          <li key={index} className="text-xs leading-relaxed text-muted-foreground">
            <span className="font-bold text-navy">[{index + 1}] {source.title}</span>
            {source.detail ? <span> — {source.detail}</span> : null}
          </li>
        ))}
      </ol>
    </details>
  )
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastFailed, setLastFailed] = useState<string | null>(null)
  const [aiConfigured, setAiConfigured] = useState(false)
  const [disclaimer, setDisclaimer] = useState(
    'Answers come from your saved medicine data and a small verified dataset. This assistant does not diagnose or prescribe. Always confirm with your doctor or pharmacist.'
  )
  const [modeById, setModeById] = useState<Record<string, 'openai' | 'local'>>({})
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const loadHistory = useCallback(async () => {
    setError(null)
    try {
      const data = await apiFetch<HistoryResponse>('/api/assistant')
      setMessages(data.messages)
      setAiConfigured(data.aiConfigured)
      setDisclaimer(data.disclaimer)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load chat history.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadHistory()
  }, [loadHistory])

  useEffect(() => {
    const node = scrollRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages, sending])

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim()
    if (!text || sending) return
    setError(null)
    setLastFailed(null)
    setSending(true)
    setInput('')
    // Show the user's message straight away, then replace it with the saved pair when the reply arrives.
    const optimistic: ChatMessage = {
      id: `pending-${Date.now()}`,
      role: 'user',
      content: text,
      sources: [],
      createdAt: new Date().toISOString(),
    }
    setMessages((current) => [...current, optimistic])
    try {
      const data = await apiFetch<SendResponse>('/api/assistant', {
        method: 'POST',
        body: JSON.stringify({ message: text }),
      })
      setMessages((current) => [
        ...current.filter((message) => message.id !== optimistic.id),
        data.userMessage,
        data.assistantMessage,
      ])
      setModeById((current) => ({ ...current, [data.assistantMessage.id]: data.mode }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'The assistant could not answer right now.'
      setError(message)
      setLastFailed(text)
      setMessages((current) => current.filter((item) => item.id !== optimistic.id))
      setInput(text)
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    void sendMessage(input)
  }

  const clearChat = async () => {
    if (clearing || sending) return
    setClearing(true)
    setError(null)
    try {
      await apiFetch<{ ok: boolean }>('/api/assistant', { method: 'DELETE' })
      setMessages([])
      setModeById({})
      toast.success('Chat history cleared')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not clear chat history.')
    } finally {
      setClearing(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Intro row */}
      <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-navy sm:text-3xl">Ask your medicine assistant</h2>
          <p className="mt-2 max-w-2xl text-[0.98rem] leading-relaxed text-muted-foreground">
            Get plain-language answers about your schedule, missed doses, adherence, and medicine combinations.
            Every answer shows where it came from.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold', aiConfigured ? 'bg-teal-soft text-teal-dark' : 'bg-[#eaf1f5] text-navy')}>
            <span className={cn('size-1.5 rounded-full', aiConfigured ? 'bg-teal' : 'bg-slate-500')} />
            {aiConfigured ? 'OpenAI connected' : 'Local answers mode'}
          </span>
          {messages.length > 0 && (
            <Button type="button" variant="outline" onClick={clearChat} disabled={clearing || sending} className="h-9 rounded-xl px-3 text-xs font-bold text-muted-foreground">
              {clearing ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />} Clear chat
            </Button>
          )}
        </div>
      </section>

      {/* Chat panel */}
      <section className="surface-card flex h-[calc(100dvh-16rem)] min-h-[540px] flex-col overflow-hidden" aria-label="Chat with the medicine assistant">
        <div ref={scrollRef} className="scrollbar-thin flex-1 space-y-5 overflow-y-auto bg-[#f8fafc] p-4 sm:p-6" aria-live="polite">
          {loading ? (
            <div className="space-y-4" aria-busy="true">
              <div className="h-20 w-3/4 animate-pulse rounded-2xl bg-white" />
              <div className="ml-auto h-16 w-1/2 animate-pulse rounded-2xl bg-white" />
              <div className="h-24 w-4/5 animate-pulse rounded-2xl bg-white" />
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto flex max-w-2xl flex-col items-center py-6 text-center sm:py-10">
              <span className="flex size-16 items-center justify-center rounded-3xl bg-navy text-teal-soft shadow-[0_16px_30px_-16px_rgba(16,36,58,0.6)]">
                <Bot className="size-8" />
              </span>
              <h3 className="mt-5 font-display text-2xl font-extrabold text-navy">How can I help with your medicines?</h3>
              <p className="mt-2 max-w-lg text-[0.97rem] leading-relaxed text-muted-foreground">
                I read your saved medicine plan and dose records when I answer. I will never guess about a medicine
                combination that is not in the verified dataset.
              </p>
              <div className="mt-7 grid w-full gap-3 sm:grid-cols-2">
                {SUGGESTIONS.map((item) => (
                  <button
                    key={item.question}
                    type="button"
                    onClick={() => void sendMessage(item.question)}
                    disabled={sending}
                    className="flex items-start gap-3 rounded-2xl border border-border bg-white p-4 text-left transition-colors hover:border-teal/50 hover:bg-teal-soft/40 disabled:opacity-60"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal-dark"><item.icon className="size-4.5" /></span>
                    <span>
                      <span className="block text-sm font-bold text-navy">{item.title}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{item.question}</span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
                {aiConfigured
                  ? 'General health questions are sent to OpenAI. Personal facts come from your saved records.'
                  : 'No OpenAI key is configured, so general questions get a clear “I cannot verify” answer instead of a guess.'}
              </p>
            </div>
          ) : (
            messages.map((message) => {
              const isUser = message.role === 'user'
              return (
                <div key={message.id} className={cn('flex gap-3', isUser ? 'justify-end' : 'justify-start')}>
                  {!isUser && (
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-navy text-teal-soft"><Bot className="size-4.5" /></span>
                  )}
                  <div className={cn('max-w-[88%] sm:max-w-[78%]', isUser && 'flex flex-col items-end')}>
                    <div
                      className={cn(
                        'rounded-2xl px-4 py-3.5 shadow-sm sm:px-5',
                        isUser
                          ? 'rounded-br-md bg-navy text-white'
                          : 'rounded-bl-md border border-border bg-white text-foreground'
                      )}
                    >
                      {isUser ? <p className="prose-chat whitespace-pre-wrap font-medium">{message.content}</p> : <MessageContent content={message.content} />}
                    </div>
                    {!isUser && (
                      <div className="mt-1.5 w-full">
                        <Sources sources={message.sources} />
                        <p className="mt-1 text-[0.68rem] font-medium text-muted-foreground">
                          {modeById[message.id] === 'openai'
                            ? 'Answered with OpenAI from your records and cited sources. Not a diagnosis.'
                            : 'Answered from your saved records and the verified dataset. Not a diagnosis.'}
                        </p>
                      </div>
                    )}
                  </div>
                  {isUser && (
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-white text-navy"><UserRound className="size-4.5" /></span>
                  )}
                </div>
              )
            })
          )}

          {sending && (
            <div className="flex gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-navy text-teal-soft"><Bot className="size-4.5" /></span>
              <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-border bg-white px-4 py-3.5 shadow-sm" role="status" aria-label="Assistant is typing">
                <span className="flex gap-1">
                  <span className="size-2 animate-bounce rounded-full bg-teal [animation-delay:-0.3s]" />
                  <span className="size-2 animate-bounce rounded-full bg-teal [animation-delay:-0.15s]" />
                  <span className="size-2 animate-bounce rounded-full bg-teal" />
                </span>
                <span className="text-sm font-semibold text-muted-foreground">Checking your records…</span>
              </div>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 border-t border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 sm:px-6">
            <span>{error}</span>
            {lastFailed && (
              <button type="button" onClick={() => void sendMessage(lastFailed)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-red-800 hover:bg-red-100">
                <RotateCcw className="size-3.5" /> Try again
              </button>
            )}
          </div>
        )}

        {/* Composer */}
        <form onSubmit={handleSubmit} className="border-t border-border bg-white p-3 sm:p-4">
          <div className="flex items-end gap-2 rounded-2xl border border-input bg-[#f8fafc] p-2 focus-within:border-teal focus-within:ring-3 focus-within:ring-teal/15">
            <label htmlFor="chat-input" className="sr-only">Type your medicine question</label>
            <textarea
              id="chat-input"
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  if (!sending && input.trim()) void sendMessage(input)
                }
              }}
              rows={1}
              maxLength={1500}
              disabled={sending || loading}
              placeholder="Ask about your medicines…"
              className="max-h-36 min-h-11 flex-1 resize-none bg-transparent px-2.5 py-2.5 text-base text-foreground outline-none placeholder:text-muted-foreground/75 disabled:opacity-60"
            />
            <Button
              type="submit"
              disabled={sending || loading || !input.trim()}
              className="h-11 shrink-0 rounded-xl bg-teal px-4 text-sm font-bold text-white hover:bg-teal-dark sm:px-5"
              aria-label="Send message"
            >
              {sending ? <Loader2 className="size-4.5 animate-spin" /> : <Send className="size-4.5" />}
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1">
            <p className="flex items-start gap-1.5 text-[0.72rem] leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" /> {disclaimer}
            </p>
            <span className="text-[0.68rem] font-semibold text-muted-foreground/80">Enter to send · Shift+Enter for a new line</span>
          </div>
        </form>
      </section>

      {messages.length === 0 && !loading && (
        <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-muted-foreground">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-teal-dark" />
          For emergencies, call your local emergency number. The assistant cannot help with an emergency.
        </p>
      )}
    </div>
  )
}

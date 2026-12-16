'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, Square, Volume2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface VoiceReaderProps {
  getEnglishText: () => string
  getTeluguText: () => string
  defaultLanguage?: 'en' | 'te'
  rate?: number
  className?: string
  compact?: boolean
}

export function VoiceReader({
  getEnglishText,
  getTeluguText,
  defaultLanguage = 'en',
  rate = 0.9,
  className,
  compact = false,
}: VoiceReaderProps) {
  const [language, setLanguage] = useState<'en' | 'te'>(defaultLanguage)
  const [speaking, setSpeaking] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const languageRef = useRef(language)

  useEffect(() => {
    languageRef.current = language
  }, [language])

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const stop = () => {
    window.speechSynthesis.cancel()
    setSpeaking(false)
    setStarting(false)
  }

  const speak = () => {
    setNotice(null)
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setNotice('Voice reading is not supported in this browser. Try Chrome, Edge, or Safari.')
      return
    }
    if (speaking || starting) {
      stop()
      return
    }
    const synth = window.speechSynthesis
    const voices = synth.getVoices()
    let useLanguage = language
    let text = language === 'te' ? getTeluguText() : getEnglishText()

    if (language === 'te') {
      const teluguVoice = voices.find((voice) => voice.lang.toLowerCase().startsWith('te'))
      if (!teluguVoice) {
        useLanguage = 'en'
        text = getEnglishText()
        setNotice('No Telugu voice was found on this device, so the instructions will be read in English.')
      }
    }

    if (!text.trim()) {
      setNotice('There are no instructions to read yet.')
      return
    }

    synth.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    const prefix = useLanguage === 'te' ? 'te' : 'en'
    const voice = voices.find((item) => item.lang.toLowerCase().startsWith(prefix))
    if (voice) utterance.voice = voice
    utterance.lang = voice?.lang || (useLanguage === 'te' ? 'te-IN' : 'en-US')
    utterance.rate = rate
    utterance.onstart = () => {
      setStarting(false)
      setSpeaking(true)
    }
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = (event) => {
      setSpeaking(false)
      setStarting(false)
      if (event.error !== 'interrupted' && event.error !== 'canceled') {
        setNotice('The voice reader could not start. Please check your device sound and try again.')
      }
    }
    setStarting(true)
    synth.speak(utterance)
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-xl border border-border bg-white p-1" role="group" aria-label="Voice language">
          {(['en', 'te'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                if (speaking) stop()
                setLanguage(code)
                setNotice(null)
              }}
              aria-pressed={language === code}
              className={cn(
                'rounded-lg px-3.5 text-sm font-bold transition-colors',
                compact ? 'py-2' : 'py-2.5',
                language === code ? 'bg-navy text-white' : 'text-muted-foreground hover:text-navy'
              )}
            >
              {code === 'en' ? 'English' : 'తెలుగు'}
            </button>
          ))}
        </div>
        <Button
          type="button"
          onClick={speak}
          size="lg"
          variant={speaking ? 'destructive' : 'default'}
          className={cn(
            'rounded-xl font-bold text-white',
            compact ? 'h-11 px-4 text-sm' : 'h-12 px-5 text-base',
            !speaking && 'bg-teal hover:bg-teal-dark'
          )}
          aria-live="polite"
        >
          {starting ? <Loader2 className="size-4.5 animate-spin" /> : speaking ? <Square className="size-4 fill-current" /> : <Volume2 className="size-5" />}
          {speaking ? 'Stop reading' : starting ? 'Starting…' : compact ? 'Read aloud' : 'Read instructions aloud'}
        </Button>
      </div>
      {notice && (
        <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
          {notice}
        </p>
      )}
    </div>
  )
}

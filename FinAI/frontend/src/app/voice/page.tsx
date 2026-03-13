'use client'
import { useState, useRef } from 'react'
import { useMutation } from '@tanstack/react-query'
import { AppShell } from '@/components/layout/AppShell'
import { voiceApi, apiError } from '@/lib/api'

export default function VoicePage() {
  const [recording, setRecording] = useState(false)
  const [result, setResult]       = useState<any>(null)
  const mediaRef = useRef<MediaRecorder | null>(null)
  const chunks   = useRef<Blob[]>([])

  const transcribeMut = useMutation({
    mutationFn: (audio: Blob) => voiceApi.transcribe(audio),
    onSuccess: (d) => setResult(d),
  })

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      chunks.current = []
      mr.ondataavailable = e => chunks.current.push(e.data)
      mr.onstop = () => {
        const blob = new Blob(chunks.current, { type: 'audio/webm' })
        transcribeMut.mutate(blob)
        stream.getTracks().forEach(t => t.stop())
      }
      mr.start()
      mediaRef.current = mr
      setRecording(true)
    } catch (e) { alert('Microphone access denied') }
  }

  const stopRecording = () => { mediaRef.current?.stop(); setRecording(false) }

  return (
    <AppShell>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Voice Expense Entry</h1>
      <p className="text-slate-500 text-sm mb-6">Say "I spent 500 rupees at Swiggy" to add a transaction</p>

      <div className="card p-8 flex flex-col items-center gap-4 mb-6">
        <div className={`w-24 h-24 rounded-full flex items-center justify-center text-4xl transition-all ${recording ? 'bg-red-100 animate-pulse' : 'bg-indigo-50'}`}>
          🎙️
        </div>
        <p className="text-slate-600 font-medium">
          {recording ? '🔴 Recording…' : transcribeMut.isPending ? '⏳ Transcribing…' : 'Ready to record'}
        </p>
        {!recording ? (
          <button onClick={startRecording} disabled={transcribeMut.isPending} className="btn-primary px-8">Start Recording</button>
        ) : (
          <button onClick={stopRecording} className="bg-red-600 text-white px-8 py-2 rounded-lg font-medium hover:bg-red-700">Stop Recording</button>
        )}
      </div>

      {transcribeMut.error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">{apiError(transcribeMut.error)}</div>}

      {result && (
        <div className="card p-5">
          <h3 className="font-semibold text-slate-800 mb-3">📝 Transcript</h3>
          <p className="text-slate-600 bg-slate-50 rounded-lg p-3 text-sm mb-4">"{result.text}"</p>
          {result.transaction && (
            <>
              <h3 className="font-semibold text-slate-800 mb-2">✅ Parsed Transaction</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {Object.entries(result.transaction).map(([k, v]: any) => v && (
                  <div key={k} className="bg-slate-50 rounded p-2">
                    <p className="text-slate-400 text-xs capitalize">{k}</p>
                    <p className="text-slate-700 font-medium">{String(v)}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </AppShell>
  )
}

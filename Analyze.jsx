import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { feedbackAPI } from '../utils/api'
import { Zap, Upload, CheckCircle, XCircle, MinusCircle, Tag, UploadCloud } from 'lucide-react'
import toast from 'react-hot-toast'

const SOURCES = ['Manual Input', 'Google Reviews', 'Survey', 'App Store', 'Twitter', 'Email', 'Other']

export default function Analyze() {
  const [text,   setText]   = useState('')
  const [source, setSource] = useState('Manual Input')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [bulkLoading, setBulkLoading] = useState(false)
  const [bulkResults, setBulkResults] = useState([])

  const analyze = async () => {
    if (!text.trim()) return toast.error('Please enter some feedback text')
    setLoading(true)
    setResult(null)
    try {
      const { data } = await feedbackAPI.analyze(text, source)
      setResult(data)
    } catch {
      toast.error('Analysis failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const onDrop = useCallback(async (files) => {
    if (!files[0]) return
    setBulkLoading(true)
    setBulkResults([])
    try {
      const { data } = await feedbackAPI.bulkUpload(files[0])
      setBulkResults(data)
      toast.success(`Analyzed ${data.length} feedback entries!`)
    } catch {
      toast.error('Bulk upload failed. Ensure CSV has a "text" column.')
    } finally {
      setBulkLoading(false)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'text/csv': ['.csv'] }, multiple: false
  })

  return (
    <div className="space-y-8 animate-fade-up max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold text-cream">Analyze Feedback</h1>
        <p className="text-cream/40 text-sm font-body mt-1">Paste text or upload a CSV to detect sentiment</p>
      </div>

      {/* Manual Input Card */}
      <div className="card space-y-4">
        <h2 className="font-display text-lg font-semibold text-cream">Single Analysis</h2>

        <div>
          <label className="block text-sm text-cream/60 font-body mb-1.5">Source</label>
          <select value={source} onChange={e => setSource(e.target.value)} className="input-field">
            {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm text-cream/60 font-body mb-1.5">Customer Feedback</label>
          <textarea
            rows={5}
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Paste or type customer feedback here… e.g. 'The product quality was amazing but delivery was slow.'"
            className="input-field resize-none"
          />
          <p className="text-xs text-cream/25 font-mono mt-1">{text.length} characters</p>
        </div>

        <button onClick={analyze} disabled={loading || !text.trim()} className="btn-primary flex items-center gap-2">
          {loading
            ? <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Analyzing…</>
            : <><Zap size={16} /> Analyze Sentiment</>
          }
        </button>

        {/* Result */}
        {result && <SentimentResult result={result} />}
      </div>

      {/* Bulk Upload Card */}
      <div className="card space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-cream">Bulk Upload</h2>
          <p className="text-cream/40 text-xs font-body mt-0.5">CSV file with a <span className="font-mono text-ink-300">text</span> column (optionally <span className="font-mono text-ink-300">source</span>)</p>
        </div>

        <div {...getRootProps()} className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200
          ${isDragActive ? 'border-ink-400 bg-ink-500/10' : 'border-white/10 hover:border-white/20 hover:bg-white/3'}`}>
          <input {...getInputProps()} />
          <UploadCloud size={28} className={`mx-auto mb-3 ${isDragActive ? 'text-ink-300' : 'text-cream/20'}`} />
          <p className="text-sm font-body text-cream/50">
            {isDragActive ? 'Drop your CSV here' : 'Drag & drop a CSV, or click to select'}
          </p>
          <p className="text-xs text-cream/25 font-mono mt-1">Max 5MB · .csv only</p>
        </div>

        {bulkLoading && (
          <div className="flex items-center gap-3 text-sm text-cream/50 font-body">
            <div className="w-4 h-4 border-2 border-ink-500 border-t-transparent rounded-full animate-spin" />
            Processing your file…
          </div>
        )}

        {bulkResults.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-body text-cream/50">{bulkResults.length} entries analyzed</p>
            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {bulkResults.map(fb => (
                <div key={fb.id} className="flex items-start gap-3 p-3 glass rounded-xl">
                  <SentimentBadge s={fb.sentiment} />
                  <p className="text-sm text-cream/70 font-body line-clamp-1 flex-1">{fb.text}</p>
                  <span className="text-xs font-mono text-cream/30">{fb.score.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function SentimentResult({ result }) {
  const map = {
    positive: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', label: 'Positive' },
    negative: { icon: XCircle,     color: 'text-rose-400',    bg: 'bg-rose-500/10 border-rose-500/20',       label: 'Negative' },
    neutral:  { icon: MinusCircle, color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/20',     label: 'Neutral'  },
  }
  const { icon: Icon, color, bg, label } = map[result.sentiment]
  const pct = Math.round(Math.abs(result.score) * 100)

  return (
    <div className={`rounded-2xl border p-5 space-y-4 animate-slide-in ${bg}`}>
      <div className="flex items-center gap-3">
        <Icon size={22} className={color} />
        <span className={`font-display text-xl font-bold ${color}`}>{label}</span>
        <span className="ml-auto font-mono text-sm text-cream/40">score: {result.score.toFixed(3)}</span>
      </div>

      {/* Score bar */}
      <div>
        <div className="flex justify-between text-xs text-cream/30 font-mono mb-1">
          <span>Negative</span><span>Neutral</span><span>Positive</span>
        </div>
        <div className="h-2 bg-white/5 rounded-full relative">
          <div className="absolute inset-y-0 left-1/2 w-px bg-white/10" />
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              result.sentiment === 'positive' ? 'bg-emerald-400' :
              result.sentiment === 'negative' ? 'bg-rose-400' : 'bg-amber-400'
            }`}
            style={{
              width: `${pct}%`,
              marginLeft: result.sentiment === 'positive' ? '50%' :
                          result.sentiment === 'negative' ? `${50 - pct}%` : '45%',
            }}
          />
        </div>
      </div>

      {/* Keywords */}
      {result.keywords?.length > 0 && (
        <div>
          <p className="text-xs text-cream/40 font-body flex items-center gap-1 mb-2">
            <Tag size={12} /> Keywords
          </p>
          <div className="flex flex-wrap gap-2">
            {result.keywords.map(kw => (
              <span key={kw} className="text-xs font-mono bg-white/5 border border-white/10 text-cream/60 px-2.5 py-1 rounded-lg">
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function SentimentBadge({ s }) {
  return (
    <span className={`text-xs font-mono px-2 py-0.5 rounded-lg flex-shrink-0 capitalize ${
      s === 'positive' ? 'sentiment-positive' :
      s === 'negative' ? 'sentiment-negative' : 'sentiment-neutral'
    }`}>{s}</span>
  )
}

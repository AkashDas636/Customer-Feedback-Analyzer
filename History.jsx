import { useEffect, useState } from 'react'
import { feedbackAPI } from '../utils/api'
import { format } from 'date-fns'
import { Trash2, Filter, Download, Search } from 'lucide-react'
import toast from 'react-hot-toast'

const SENTIMENTS = ['all', 'positive', 'negative', 'neutral']

export default function History() {
  const [feedback, setFeedback]     = useState([])
  const [loading, setLoading]       = useState(true)
  const [filter, setFilter]         = useState('all')
  const [search, setSearch]         = useState('')
  const [deleting, setDeleting]     = useState(null)

  const load = async (s) => {
    setLoading(true)
    try {
      const params = {}
      if (s && s !== 'all') params.sentiment_filter = s
      const { data } = await feedbackAPI.getAll(params)
      setFeedback(data)
    } catch { toast.error('Failed to load history') }
    finally { setLoading(false) }
  }

  useEffect(() => { load(filter) }, [filter])

  const handleDelete = async (id) => {
    setDeleting(id)
    try {
      await feedbackAPI.delete(id)
      setFeedback(p => p.filter(f => f.id !== id))
      toast.success('Deleted')
    } catch { toast.error('Delete failed') }
    finally { setDeleting(null) }
  }

  const exportCSV = () => {
    const rows = [['ID', 'Text', 'Source', 'Sentiment', 'Score', 'Keywords', 'Date']]
    filtered.forEach(f => rows.push([
      f.id, `"${f.text.replace(/"/g, '""')}"`, f.source,
      f.sentiment, f.score, f.keywords.join(';'),
      format(new Date(f.created_at), 'yyyy-MM-dd HH:mm')
    ]))
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = 'feedback-export.csv'; a.click()
    URL.revokeObjectURL(url)
    toast.success('Exported!')
  }

  const filtered = feedback.filter(f =>
    search ? f.text.toLowerCase().includes(search.toLowerCase()) : true
  )

  const counts = {
    all: feedback.length,
    positive: feedback.filter(f => f.sentiment === 'positive').length,
    negative: feedback.filter(f => f.sentiment === 'negative').length,
    neutral:  feedback.filter(f => f.sentiment === 'neutral').length,
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-cream">History</h1>
          <p className="text-cream/40 text-sm font-body mt-1">Browse and manage all analyzed feedback</p>
        </div>
        <button onClick={exportCSV} disabled={filtered.length === 0}
          className="btn-primary flex items-center gap-2 disabled:opacity-40">
          <Download size={16} /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Sentiment filter tabs */}
        <div className="flex gap-1 glass rounded-xl p-1">
          {SENTIMENTS.map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-sm font-body font-medium capitalize transition-all duration-200 flex items-center gap-1.5
                ${filter === s ? 'bg-ink-500/30 text-ink-200 border border-ink-500/40' : 'text-cream/40 hover:text-cream/70'}`}>
              {s}
              <span className="text-xs font-mono opacity-60">{counts[s]}</span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-cream/25" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search feedback text…"
            className="input-field pl-9 py-2" />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-7 h-7 border-2 border-ink-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-16">
          <Filter size={32} className="mx-auto text-cream/15 mb-3" />
          <p className="text-cream/30 font-body text-sm">No feedback found</p>
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          {/* Table header */}
          <div className="grid grid-cols-[80px_1fr_100px_70px_80px_40px] gap-3 px-5 py-3 border-b border-white/5">
            {['Sentiment', 'Text', 'Source', 'Score', 'Date', ''].map(h => (
              <span key={h} className="text-xs font-mono text-cream/25 uppercase tracking-wider">{h}</span>
            ))}
          </div>

          <div className="divide-y divide-white/5">
            {filtered.map(fb => (
              <div key={fb.id}
                className="grid grid-cols-[80px_1fr_100px_70px_80px_40px] gap-3 px-5 py-3.5 items-center hover:bg-white/2 transition-colors group">
                <span className={`text-xs font-mono px-2 py-0.5 rounded-lg text-center capitalize ${
                  fb.sentiment === 'positive' ? 'sentiment-positive' :
                  fb.sentiment === 'negative' ? 'sentiment-negative' : 'sentiment-neutral'
                }`}>{fb.sentiment}</span>

                <div>
                  <p className="text-sm text-cream/80 font-body line-clamp-1">{fb.text}</p>
                  {fb.keywords?.length > 0 && (
                    <div className="flex gap-1 mt-1 flex-wrap">
                      {fb.keywords.slice(0, 3).map(kw => (
                        <span key={kw} className="text-xs font-mono text-cream/25 bg-white/3 px-1.5 rounded">{kw}</span>
                      ))}
                    </div>
                  )}
                </div>

                <span className="text-xs text-cream/40 font-body truncate">{fb.source}</span>

                <span className={`text-xs font-mono ${
                  fb.score > 0.1 ? 'text-emerald-400' :
                  fb.score < -0.1 ? 'text-rose-400' : 'text-amber-400'
                }`}>{fb.score.toFixed(3)}</span>

                <span className="text-xs text-cream/25 font-mono">
                  {format(new Date(fb.created_at), 'MMM d')}
                </span>

                <button onClick={() => handleDelete(fb.id)} disabled={deleting === fb.id}
                  className="opacity-0 group-hover:opacity-100 text-rose-400/60 hover:text-rose-400 transition-all p-1 rounded-lg hover:bg-rose-500/10">
                  {deleting === fb.id
                    ? <div className="w-3.5 h-3.5 border border-rose-400/40 border-t-rose-400 rounded-full animate-spin" />
                    : <Trash2 size={14} />
                  }
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

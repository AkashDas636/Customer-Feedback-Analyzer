import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { feedbackAPI } from '../utils/api'
import { useAuth } from '../context/AuthContext'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'
import { TrendingUp, TrendingDown, Minus, MessageSquare, ArrowRight, Zap } from 'lucide-react'
import { format } from 'date-fns'

const COLORS = { positive: '#34d399', negative: '#f43f5e', neutral: '#fbbf24' }

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats]     = useState(null)
  const [recent, setRecent]   = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([feedbackAPI.getStats(), feedbackAPI.getAll({ limit: 10 })])
      .then(([s, r]) => { setStats(s.data); setRecent(r.data) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-ink-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const pieData = stats ? [
    { name: 'Positive', value: stats.positive },
    { name: 'Negative', value: stats.negative },
    { name: 'Neutral',  value: stats.neutral  },
  ] : []

  // Build last-7-days bar chart from recent
  const dayMap = {}
  recent.forEach(f => {
    const d = format(new Date(f.created_at), 'MMM d')
    if (!dayMap[d]) dayMap[d] = { date: d, positive: 0, negative: 0, neutral: 0 }
    dayMap[d][f.sentiment]++
  })
  const barData = Object.values(dayMap).slice(-7)

  const statCards = [
    { label: 'Total Feedback', value: stats?.total ?? 0, icon: MessageSquare, color: 'text-ink-300', bg: 'bg-ink-500/20' },
    { label: 'Positive', value: `${stats?.positive_pct ?? 0}%`, icon: TrendingUp,   color: 'text-emerald-400', bg: 'bg-emerald-500/15' },
    { label: 'Negative', value: `${stats?.negative_pct ?? 0}%`, icon: TrendingDown, color: 'text-rose-400',    bg: 'bg-rose-500/15'    },
    { label: 'Neutral',  value: `${stats?.neutral_pct  ?? 0}%`, icon: Minus,        color: 'text-amber-400',  bg: 'bg-amber-500/15'   },
  ]

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-cream">
            Good {getGreeting()}, <span className="text-ink-300">{user?.name?.split(' ')[0]}</span> 👋
          </h1>
          <p className="text-cream/40 font-body mt-1 text-sm">Here's your sentiment overview</p>
        </div>
        <Link to="/analyze" className="btn-primary flex items-center gap-2">
          <Zap size={16} /> Analyze Feedback
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="card glass-hover">
            <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-3`}>
              <Icon size={18} className={color} />
            </div>
            <p className="text-2xl font-display font-bold text-cream">{value}</p>
            <p className="text-xs text-cream/40 font-body mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie */}
        <div className="card">
          <h2 className="font-display text-lg font-semibold text-cream mb-6">Sentiment Distribution</h2>
          {stats?.total === 0 ? (
            <EmptyChart />
          ) : (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="60%" height={180}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                    paddingAngle={3} dataKey="value">
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={COLORS[entry.name.toLowerCase()]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: '#1a1a3e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fdf9f3', fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3">
                {pieData.map(entry => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[entry.name.toLowerCase()] }} />
                    <span className="text-sm text-cream/60">{entry.name}</span>
                    <span className="text-sm font-medium text-cream ml-auto">{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bar */}
        <div className="card">
          <h2 className="font-display text-lg font-semibold text-cream mb-6">Recent Activity</h2>
          {barData.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={barData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fill: 'rgba(253,249,243,0.4)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'rgba(253,249,243,0.4)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: '#1a1a3e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fdf9f3', fontSize: 12 }}
                />
                <Bar dataKey="positive" stackId="a" fill="#34d399" radius={[0,0,0,0]} />
                <Bar dataKey="neutral"  stackId="a" fill="#fbbf24" />
                <Bar dataKey="negative" stackId="a" fill="#f43f5e" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent Table */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-lg font-semibold text-cream">Recent Feedback</h2>
          <Link to="/history" className="text-sm text-ink-300 hover:text-ink-200 flex items-center gap-1 transition-colors">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="text-center text-cream/30 font-body py-8 text-sm">
            No feedback yet. <Link to="/analyze" className="text-ink-300 hover:underline">Analyze your first one →</Link>
          </p>
        ) : (
          <div className="space-y-2">
            {recent.slice(0, 6).map(fb => (
              <div key={fb.id} className="flex items-start gap-4 p-3 rounded-xl hover:bg-white/3 transition-colors">
                <span className={`text-xs font-mono px-2.5 py-1 rounded-lg flex-shrink-0 capitalize ${
                  fb.sentiment === 'positive' ? 'sentiment-positive' :
                  fb.sentiment === 'negative' ? 'sentiment-negative' : 'sentiment-neutral'
                }`}>
                  {fb.sentiment}
                </span>
                <p className="text-sm text-cream/70 font-body line-clamp-1 flex-1">{fb.text}</p>
                <span className="text-xs text-cream/25 flex-shrink-0 font-mono">
                  {format(new Date(fb.created_at), 'MMM d')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function EmptyChart() {
  return (
    <div className="h-44 flex items-center justify-center text-cream/20 text-sm font-body">
      No data yet — start analyzing feedback
    </div>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}

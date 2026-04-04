import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { Loader2 } from 'lucide-react'

const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£' }
const COLORS_EXPENSE = ['#7c3aed', '#6366f1', '#3b82f6', '#06b6d4', '#0ea5e9', '#8b5cf6', '#a78bfa', '#93c5fd', '#67e8f9']
const COLORS_INCOME = ['#10b981', '#059669', '#34d399', '#6ee7b7', '#a7f3d0', '#4ade80']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const cardStyle = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1rem' }
const inputStyle = { backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '0.75rem', padding: '0.5rem 0.75rem', fontSize: '0.875rem', outline: 'none' }

const Reports = () => {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [currency, setCurrency] = useState('INR')
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [txRes, settingsRes] = await Promise.all([
      supabase.from('transactions').select('*').eq('user_id', user.id),
      supabase.from('settings').select('currency').eq('user_id', user.id).single()
    ])
    if (txRes.data) setTransactions(txRes.data)
    if (settingsRes.data) setCurrency(settingsRes.data.currency || 'INR')
    setLoading(false)
  }, [user.id])

  useEffect(() => { fetchData() }, [fetchData])

  const now = new Date()
  const last6Months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
    return { month: d.getMonth(), year: d.getFullYear(), label: MONTHS[d.getMonth()] }
  })

  const monthlyData = last6Months.map(({ month, year, label }) => {
    const txs = transactions.filter(t => { const d = new Date(t.date); return d.getMonth() === month && d.getFullYear() === year })
    return {
      name: label,
      Income: txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0),
      Expenses: txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    }
  })

  const monthTxs = transactions.filter(t => { const d = new Date(t.date); return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear })
  const expenseByCategory = Object.entries(monthTxs.filter(t => t.type === 'expense').reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + Number(t.amount); return acc }, {})).map(([name, value]) => ({ name, value }))
  const incomeByCategory = Object.entries(monthTxs.filter(t => t.type === 'income').reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + Number(t.amount); return acc }, {})).map(([name, value]) => ({ name, value }))

  const sym = CURRENCY_SYMBOLS[currency] || '₹'
  const years = [...new Set(transactions.map(t => new Date(t.date).getFullYear()))]
  if (!years.includes(new Date().getFullYear())) years.push(new Date().getFullYear())
  years.sort((a, b) => b - a)

  const tooltipStyle = { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 12, fontSize: 12 }

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-violet-500" /></div>

  if (transactions.length === 0) return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Reports 📊</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Why am I Broke?? — let the charts explain</p>
      </div>
      <div className="flex items-center justify-center py-24 text-center" style={cardStyle}>
        <div>
          <p className="text-5xl mb-4">😅</p>
          <p className="font-medium text-lg" style={{ color: 'var(--text-primary)' }}>No data found.</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Your wallet is as empty as this chart</p>
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Reports 📊</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Why am I Broke?? — let the charts explain</p>
      </div>

      <div style={cardStyle} className="p-5 shadow-sm">
        <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Monthly Overview (Last 6 Months)</h2>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={monthlyData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false}
              tickFormatter={v => `${sym}${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
            <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: 'var(--text-secondary)' }} itemStyle={{ color: 'var(--text-primary)' }} />
            <Legend formatter={v => <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{v}</span>} />
            <Bar dataKey="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center gap-3">
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 4 }}>Month</label>
          <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))} style={inputStyle}>
            {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 4 }}>Year</label>
          <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} style={inputStyle}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { title: 'Expenses by Category', data: expenseByCategory, colors: COLORS_EXPENSE, empty: 'No expense data' },
          { title: 'Income by Category', data: incomeByCategory, colors: COLORS_INCOME, empty: 'No income data 😬' }
        ].map(({ title, data, colors, empty }) => (
          <div key={title} style={cardStyle} className="p-5 shadow-sm">
            <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>{title}</h2>
            {data.length === 0 ? (
              <div className="flex items-center justify-center h-40 text-sm" style={{ color: 'var(--text-muted)' }}>{empty}</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={data} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" paddingAngle={3}>
                      {data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
                    </Pie>
                    <Tooltip formatter={v => [`${sym}${Number(v).toLocaleString()}`, 'Amount']}
                      contentStyle={tooltipStyle} labelStyle={{ color: 'var(--text-secondary)' }} itemStyle={{ color: 'var(--text-primary)' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 grid grid-cols-2 gap-1">
                  {data.map((item, i) => (
                    <div key={item.name} className="flex items-center gap-2 text-xs">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: colors[i % colors.length] }} />
                      <span className="truncate" style={{ color: 'var(--text-muted)' }}>{item.name}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default Reports

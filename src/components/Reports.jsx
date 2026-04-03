import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, ResponsiveContainer
} from 'recharts'
import { Loader2 } from 'lucide-react'

const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£' }

const COLORS_EXPENSE = ['#7c3aed', '#6366f1', '#3b82f6', '#06b6d4', '#0ea5e9', '#8b5cf6', '#a78bfa', '#93c5fd', '#67e8f9']
const COLORS_INCOME = ['#10b981', '#059669', '#34d399', '#6ee7b7', '#a7f3d0', '#4ade80']

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const CustomTooltip = ({ active, payload, label, currency }) => {
  if (!active || !payload?.length) return null
  const sym = CURRENCY_SYMBOLS[currency] || '₹'
  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 shadow-xl text-xs">
      <p className="text-slate-400 mb-1 font-medium">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }} className="font-semibold">
          {p.name}: {sym}{Number(p.value).toLocaleString()}
        </p>
      ))}
    </div>
  )
}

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
    const txs = transactions.filter(t => {
      const d = new Date(t.date)
      return d.getMonth() === month && d.getFullYear() === year
    })
    return {
      name: label,
      Income: txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0),
      Expenses: txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    }
  })

  const monthTxs = transactions.filter(t => {
    const d = new Date(t.date)
    return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear
  })

  const expenseByCategory = Object.entries(
    monthTxs.filter(t => t.type === 'expense').reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + Number(t.amount)
      return acc
    }, {})
  ).map(([name, value]) => ({ name, value }))

  const incomeByCategory = Object.entries(
    monthTxs.filter(t => t.type === 'income').reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + Number(t.amount)
      return acc
    }, {})
  ).map(([name, value]) => ({ name, value }))

  const sym = CURRENCY_SYMBOLS[currency] || '₹'

  const years = Array.from(new Set(transactions.map(t => new Date(t.date).getFullYear())))
  if (!years.includes(new Date().getFullYear())) years.push(new Date().getFullYear())
  years.sort((a, b) => b - a)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
      </div>
    )
  }

  const noData = transactions.length === 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Reports 📊</h1>
        <p className="text-slate-400 text-sm mt-0.5">Why am I Broke?? — let the charts explain</p>
      </div>

      {noData ? (
        <div className="flex items-center justify-center py-24 text-center bg-slate-800/60 border border-slate-700/50 rounded-2xl">
          <div>
            <p className="text-5xl mb-4">😅</p>
            <p className="text-white font-medium text-lg">No data found.</p>
            <p className="text-slate-500 text-sm mt-1">Your wallet is as empty as this chart</p>
          </div>
        </div>
      ) : (
        <>
          <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-white mb-4">Monthly Overview (Last 6 Months)</h2>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthlyData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false}
                  tickFormatter={v => `${sym}${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                <Tooltip content={<CustomTooltip currency={currency} />} />
                <Legend formatter={v => <span style={{ color: '#94a3b8', fontSize: 12 }}>{v}</span>} />
                <Bar dataKey="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Month</label>
              <select
                value={selectedMonth}
                onChange={e => setSelectedMonth(Number(e.target.value))}
                className="bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
              >
                {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Year</label>
              <select
                value={selectedYear}
                onChange={e => setSelectedYear(Number(e.target.value))}
                className="bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
              >
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5">
              <h2 className="text-sm font-semibold text-white mb-4">Expenses by Category</h2>
              {expenseByCategory.length === 0 ? (
                <div className="flex items-center justify-center h-40 text-slate-500 text-sm">No expense data</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={expenseByCategory} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                        dataKey="value" paddingAngle={3}>
                        {expenseByCategory.map((_, i) => (
                          <Cell key={i} fill={COLORS_EXPENSE[i % COLORS_EXPENSE.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => [`${sym}${Number(v).toLocaleString()}`, 'Amount']}
                        contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, fontSize: 12 }}
                        labelStyle={{ color: '#94a3b8' }} itemStyle={{ color: '#e2e8f0' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-2 grid grid-cols-2 gap-1">
                    {expenseByCategory.map((item, i) => (
                      <div key={item.name} className="flex items-center gap-2 text-xs">
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: COLORS_EXPENSE[i % COLORS_EXPENSE.length] }} />
                        <span className="text-slate-400 truncate">{item.name}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5">
              <h2 className="text-sm font-semibold text-white mb-4">Income by Category</h2>
              {incomeByCategory.length === 0 ? (
                <div className="flex items-center justify-center h-40 text-slate-500 text-sm">No income data 😬</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={incomeByCategory} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                        dataKey="value" paddingAngle={3}>
                        {incomeByCategory.map((_, i) => (
                          <Cell key={i} fill={COLORS_INCOME[i % COLORS_INCOME.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => [`${sym}${Number(v).toLocaleString()}`, 'Amount']}
                        contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, fontSize: 12 }}
                        labelStyle={{ color: '#94a3b8' }} itemStyle={{ color: '#e2e8f0' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-2 grid grid-cols-2 gap-1">
                    {incomeByCategory.map((item, i) => (
                      <div key={item.name} className="flex items-center gap-2 text-xs">
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: COLORS_INCOME[i % COLORS_INCOME.length] }} />
                        <span className="text-slate-400 truncate">{item.name}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default Reports

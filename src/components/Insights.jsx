import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { TrendingUp, TrendingDown, Lightbulb, Bell, CheckCircle, AlertTriangle, Info, Loader2 } from 'lucide-react'

const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£' }
const CATEGORY_ICONS = {
  Food: '🍔', Transport: '🚗', Shopping: '🛍️', Bills: '💡',
  Health: '💊', Education: '📚', Entertainment: '🎮', Rent: '🏠',
  Salary: '💼', Freelance: '💻', Investment: '📈', Business: '🏢',
  Gift: '🎁', Other: '💰'
}

const cardStyle = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1rem' }

const formatAmount = (amount, currency = 'INR') =>
  `${CURRENCY_SYMBOLS[currency] || '₹'}${Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

const Insights = () => {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [settings, setSettings] = useState({ currency: 'INR' })
  const [budget, setBudget] = useState(0)
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [txRes, settingsRes, budgetRes] = await Promise.all([
      supabase.from('transactions').select('*').eq('user_id', user.id),
      supabase.from('settings').select('*').eq('user_id', user.id).single(),
      supabase.from('budgets').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1)
    ])
    if (txRes.data) setTransactions(txRes.data)
    if (settingsRes.data) setSettings(settingsRes.data)
    if (budgetRes.data?.[0]) setBudget(budgetRes.data[0].amount)
    setLoading(false)
  }, [user.id])

  useEffect(() => { fetchData() }, [fetchData])

  const now = new Date()
  const currency = settings.currency || 'INR'

  const thisMonthTx = transactions.filter(t => {
    const d = new Date(t.date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const prevMonthTx = transactions.filter(t => {
    const d = new Date(t.date)
    return d.getMonth() === now.getMonth() - 1 && d.getFullYear() === now.getFullYear()
  })

  const thisIncome = thisMonthTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
  const thisExpenses = thisMonthTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
  const prevExpenses = prevMonthTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
  const savingsRate = thisIncome > 0 ? ((thisIncome - thisExpenses) / thisIncome) * 100 : 0
  const budgetPercent = budget > 0 ? (thisExpenses / budget) * 100 : 0

  const categorySpend = thisMonthTx.filter(t => t.type === 'expense').reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + Number(t.amount); return acc
  }, {})
  const prevCategorySpend = prevMonthTx.filter(t => t.type === 'expense').reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + Number(t.amount); return acc
  }, {})

  const topCategories = Object.entries(categorySpend).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const totalSpend = Object.values(categorySpend).reduce((s, v) => s + v, 0)

  // Generate notifications
  const notifications = []
  if (budget > 0 && budgetPercent >= 100)
    notifications.push({ type: 'danger', icon: '🚨', title: 'Budget exceeded!', desc: `You've spent ${formatAmount(thisExpenses, currency)} — ${Math.round(budgetPercent - 100)}% over your ${formatAmount(budget, currency)} budget.` })
  else if (budget > 0 && budgetPercent >= 80)
    notifications.push({ type: 'warning', icon: '⚠️', title: 'Budget alert', desc: `You've used ${Math.round(budgetPercent)}% of your monthly budget. Slow down!` })
  else if (budget > 0)
    notifications.push({ type: 'success', icon: '✅', title: 'On track!', desc: `You've used ${Math.round(budgetPercent)}% of your budget. Keep it up!` })

  if (savingsRate > 30)
    notifications.push({ type: 'success', icon: '🎉', title: 'Excellent savings!', desc: `You saved ${Math.round(savingsRate)}% of your income this month. Future you is proud!` })
  else if (savingsRate < 0 && thisIncome > 0)
    notifications.push({ type: 'danger', icon: '😱', title: 'Overspending!', desc: `You spent ${formatAmount(thisExpenses - thisIncome, currency)} more than you earned this month!` })

  if (prevExpenses > 0 && thisExpenses > prevExpenses * 1.2)
    notifications.push({ type: 'warning', icon: '📊', title: 'Spending up this month', desc: `Your expenses are ${Math.round(((thisExpenses - prevExpenses) / prevExpenses) * 100)}% higher than last month.` })

  Object.entries(categorySpend).forEach(([cat, amount]) => {
    const prev = prevCategorySpend[cat] || 0
    if (prev > 0 && amount > prev * 1.5)
      notifications.push({ type: 'info', icon: CATEGORY_ICONS[cat] || '💰', title: `${cat} spending spiked`, desc: `You spent ${Math.round(((amount - prev) / prev) * 100)}% more on ${cat} vs last month.` })
  })

  // Generate insights
  const insights = []
  if (topCategories.length > 0)
    insights.push({ icon: CATEGORY_ICONS[topCategories[0][0]] || '💰', title: 'Top spending category', desc: `${topCategories[0][0]} takes up ${Math.round((topCategories[0][1] / totalSpend) * 100)}% of your expenses this month.`, color: '#7c3aed' })

  if (thisIncome > 0 && thisExpenses > 0) {
    const ratio = thisExpenses / thisIncome
    if (ratio < 0.5) insights.push({ icon: '🌟', title: 'Financial superstar!', desc: `You're spending only ${Math.round(ratio * 100)}% of your income. Amazing discipline!`, color: '#10b981' })
    else if (ratio > 0.9) insights.push({ icon: '😰', title: 'Living on the edge', desc: `You're spending ${Math.round(ratio * 100)}% of your income. Consider cutting back.`, color: '#ef4444' })
  }

  if (transactions.length >= 10) {
    const avgExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0) / transactions.filter(t => t.type === 'expense').length
    insights.push({ icon: '📊', title: 'Average expense', desc: `Your average transaction expense is ${formatAmount(avgExpense, currency)}.`, color: '#3b82f6' })
  }

  const notifColors = {
    danger: { bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.25)', text: '#ef4444' },
    warning: { bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.25)', text: '#f59e0b' },
    success: { bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.25)', text: '#10b981' },
    info: { bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.25)', text: '#3b82f6' },
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
    </div>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Insights & Alerts 💡</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Smart analysis of your spending habits</p>
      </div>

      {transactions.length === 0 ? (
        <div className="flex items-center justify-center py-24 text-center" style={cardStyle}>
          <div>
            <p className="text-5xl mb-4">🔍</p>
            <p className="font-medium text-lg" style={{ color: 'var(--text-primary)' }}>No data to analyse yet</p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Add some transactions first and we'll roast your spending habits 😄</p>
          </div>
        </div>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'This Month Income', value: formatAmount(thisIncome, currency), color: '#10b981', bg: 'rgba(16,185,129,0.1)', icon: TrendingUp },
              { label: 'This Month Expenses', value: formatAmount(thisExpenses, currency), color: '#ef4444', bg: 'rgba(239,68,68,0.1)', icon: TrendingDown },
              { label: 'Savings Rate', value: `${Math.round(savingsRate)}%`, color: savingsRate >= 0 ? '#7c3aed' : '#ef4444', bg: savingsRate >= 0 ? 'rgba(124,58,237,0.1)' : 'rgba(239,68,68,0.1)', icon: savingsRate >= 0 ? TrendingUp : TrendingDown },
              { label: 'Budget Used', value: budget > 0 ? `${Math.round(budgetPercent)}%` : 'No budget set', color: '#3b82f6', bg: 'rgba(59,130,246,0.1)', icon: Info },
            ].map(({ label, value, color, bg, icon: Icon }) => (
              <div key={label} style={cardStyle} className="p-4 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{label}</p>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: bg }}>
                    <Icon className="w-3.5 h-3.5" style={{ color }} />
                  </div>
                </div>
                <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{value}</p>
              </div>
            ))}
          </div>

          {/* Notifications */}
          <div style={cardStyle} className="p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-4 h-4 text-violet-500" />
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Notifications</h2>
              {notifications.length > 0 && (
                <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-500 font-medium">
                  {notifications.length}
                </span>
              )}
            </div>
            {notifications.length === 0 ? (
              <div className="flex items-center gap-3 p-3 rounded-xl" style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)' }}>
                <CheckCircle className="w-5 h-5 text-emerald-500" />
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>All clear! No alerts right now. You're doing great! 🎉</p>
              </div>
            ) : (
              <div className="space-y-2">
                {notifications.map((n, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-xl"
                    style={{ backgroundColor: notifColors[n.type].bg, border: `1px solid ${notifColors[n.type].border}` }}>
                    <span className="text-lg flex-shrink-0 mt-0.5">{n.icon}</span>
                    <div>
                      <p className="text-sm font-semibold" style={{ color: notifColors[n.type].text }}>{n.title}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{n.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Spending Insights */}
          <div style={cardStyle} className="p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Lightbulb className="w-4 h-4 text-violet-500" />
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Spending Insights</h2>
            </div>
            <div className="space-y-2">
              {insights.map((insight, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-xl"
                  style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)' }}>
                  <span className="text-lg flex-shrink-0">{insight.icon}</span>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: insight.color }}>{insight.title}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{insight.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Category Breakdown */}
          <div style={cardStyle} className="p-5 shadow-sm">
            <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Category Breakdown (This Month)</h2>
            {topCategories.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No expenses this month yet!</p>
            ) : (
              <div className="space-y-3">
                {topCategories.map(([cat, amount]) => {
                  const pct = totalSpend > 0 ? (amount / totalSpend) * 100 : 0
                  return (
                    <div key={cat}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-base">{CATEGORY_ICONS[cat] || '💰'}</span>
                          <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{cat}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{Math.round(pct)}%</span>
                          <span className="text-sm font-semibold text-red-500">{formatAmount(amount, currency)}</span>
                        </div>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border-color)' }}>
                        <div className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #7c3aed, #3b82f6)' }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default Insights

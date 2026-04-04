import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { TrendingUp, TrendingDown, Wallet, Calendar, Plus, AlertTriangle, Loader2 } from 'lucide-react'

const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Business', 'Gift', 'Other']
const EXPENSE_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Education', 'Entertainment', 'Rent', 'Other']
const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£' }
const CATEGORY_ICONS = {
  Food: '🍔', Transport: '🚗', Shopping: '🛍️', Bills: '💡',
  Health: '💊', Education: '📚', Entertainment: '🎮', Rent: '🏠',
  Salary: '💼', Freelance: '💻', Investment: '📈', Business: '🏢',
  Gift: '🎁', Other: '💰'
}

// Animated number counter hook
const useCountUp = (target, duration = 1000, decimals = 0) => {
  const [value, setValue] = useState(0)
  const startTime = useRef(null)
  const rafRef = useRef(null)

  useEffect(() => {
    if (target === 0) { setValue(0); return }
    startTime.current = null
    const animate = (timestamp) => {
      if (!startTime.current) startTime.current = timestamp
      const progress = Math.min((timestamp - startTime.current) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(parseFloat((eased * target).toFixed(decimals)))
      if (progress < 1) rafRef.current = requestAnimationFrame(animate)
    }
    rafRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafRef.current)
  }, [target, duration, decimals])

  return value
}

const formatAmount = (amount, currency = 'INR') => {
  const symbol = CURRENCY_SYMBOLS[currency] || '₹'
  return `${symbol}${Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

// Animated stat card
const StatCard = ({ label, rawValue, icon: Icon, color, bg, budget, budgetPercent, delay = 0 }) => {
  const [visible, setVisible] = useState(false)
  const counted = useCountUp(visible ? rawValue : 0, 1200, 2)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay)
    return () => clearTimeout(t)
  }, [delay])

  const symbol = rawValue < 0 ? '-' : ''

  return (
    <div
      className="p-4 shadow-sm transition-all duration-500"
      style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: '1rem',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(20px)',
        transitionDelay: `${delay}ms`
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{label}</p>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: bg }}>
          <Icon className="w-4 h-4" style={{ color }} />
        </div>
      </div>
      <p className="text-xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
        {CURRENCY_SYMBOLS['INR']}{symbol}{Math.abs(counted).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
      </p>
      {budget && budgetPercent > 0 && (
        <div className="mt-3">
          <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
            <span>Budget</span><span>{Math.round(budgetPercent)}%</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border-color)' }}>
            <div className="h-full rounded-full transition-all duration-1000"
              style={{
                width: visible ? `${Math.min(budgetPercent, 100)}%` : '0%',
                backgroundColor: budgetPercent >= 100 ? '#ef4444' : budgetPercent >= 75 ? '#f59e0b' : '#7c3aed',
                transitionDelay: `${delay + 400}ms`
              }} />
          </div>
        </div>
      )}
    </div>
  )
}

// Confetti
const Confetti = ({ active }) => {
  const canvasRef = useRef(null)
  const animRef = useRef(null)

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const pieces = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      w: Math.random() * 10 + 5,
      h: Math.random() * 6 + 3,
      color: ['#7c3aed','#3b82f6','#10b981','#f59e0b','#ec4899','#06b6d4'][Math.floor(Math.random() * 6)],
      speed: Math.random() * 4 + 2,
      angle: Math.random() * 360,
      spin: Math.random() * 4 - 2,
      opacity: 1
    }))

    let frame = 0
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      pieces.forEach(p => {
        p.y += p.speed; p.angle += p.spin
        p.opacity = Math.max(0, 1 - frame / 120)
        ctx.save(); ctx.globalAlpha = p.opacity
        ctx.translate(p.x, p.y); ctx.rotate(p.angle * Math.PI / 180)
        ctx.fillStyle = p.color; ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h)
        ctx.restore()
      })
      frame++
      if (frame < 140) animRef.current = requestAnimationFrame(draw)
      else ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    draw()
    return () => cancelAnimationFrame(animRef.current)
  }, [active])

  if (!active) return null
  return <canvas ref={canvasRef} className="fixed inset-0 z-50 pointer-events-none" />
}

const Toast = ({ message, type, onClose }) => {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t) }, [onClose])
  return (
    <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl text-sm font-medium text-white
      ${type === 'success' ? 'bg-violet-600' : 'bg-red-500'}`}>
      {message}
    </div>
  )
}

const cardStyle = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1rem' }
const inputStyle = { backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '0.75rem', padding: '0.5rem 0.75rem', fontSize: '0.875rem', width: '100%', outline: 'none' }
const labelStyle = { display: 'block', fontSize: '0.75rem', marginBottom: '0.25rem', color: 'var(--text-muted)' }

const Dashboard = () => {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [settings, setSettings] = useState({ currency: 'INR' })
  const [budget, setBudget] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState(null)
  const [confetti, setConfetti] = useState(false)
  const [pageVisible, setPageVisible] = useState(false)
  const [form, setForm] = useState({
    type: 'expense', amount: '', category: 'Food', description: '',
    date: new Date().toISOString().split('T')[0]
  })

  const showToast = (message, type = 'success') => setToast({ message, type })

  const fireConfetti = () => {
    setConfetti(false)
    setTimeout(() => setConfetti(true), 10)
    setTimeout(() => setConfetti(false), 2000)
  }

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [txRes, settingsRes, budgetRes] = await Promise.all([
      supabase.from('transactions').select('*').eq('user_id', user.id).order('date', { ascending: false }),
      supabase.from('settings').select('*').eq('user_id', user.id).single(),
      supabase.from('budgets').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1)
    ])
    if (txRes.data) setTransactions(txRes.data)
    if (settingsRes.data) setSettings(settingsRes.data)
    if (budgetRes.data?.[0]) setBudget(budgetRes.data[0].amount)
    setLoading(false)
    setTimeout(() => setPageVisible(true), 50)
  }, [user.id])

  useEffect(() => { fetchData() }, [fetchData])

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
  const balance = totalIncome - totalExpenses
  const now = new Date()
  const thisMonthExpenses = transactions.filter(t => {
    const d = new Date(t.date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && t.type === 'expense'
  }).reduce((s, t) => s + Number(t.amount), 0)
  const budgetPercent = budget > 0 ? Math.min((thisMonthExpenses / budget) * 100, 100) : 0
  const budgetExceeded = budget > 0 && thisMonthExpenses > budget

  const handleFormChange = (field, value) => {
    setForm(prev => {
      const updated = { ...prev, [field]: value }
      if (field === 'type') updated.category = value === 'income' ? 'Salary' : 'Food'
      return updated
    })
  }

  const handleAddTransaction = async (e) => {
    e.preventDefault()
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) { showToast('Please enter a valid amount', 'error'); return }
    setSubmitting(true)
    const { error } = await supabase.from('transactions').insert({
      user_id: user.id, type: form.type, amount: Number(form.amount),
      category: form.category, description: form.description, date: form.date
    })
    if (error) {
      showToast('Something went wrong 😬', 'error')
    } else {
      if (form.type === 'income') { fireConfetti(); showToast("Money in! Don't spend it all at once 😅") }
      else showToast('Oof. Another expense. 💸')
      setForm({ type: 'expense', amount: '', category: 'Food', description: '', date: new Date().toISOString().split('T')[0] })
      fetchData()
    }
    setSubmitting(false)
  }

  // Spending insights
  const getInsights = () => {
    const insights = []
    if (transactions.length < 2) return insights
    const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const thisMonthTx = transactions.filter(t => { const d = new Date(t.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() })
    const prevMonthTx = transactions.filter(t => { const d = new Date(t.date); return d.getMonth() === prevMonth.getMonth() && d.getFullYear() === prevMonth.getFullYear() })
    const catSpend = (txList) => txList.filter(t => t.type === 'expense').reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + Number(t.amount); return acc }, {})
    const thisSpend = catSpend(thisMonthTx)
    const prevSpend = catSpend(prevMonthTx)
    const topCat = Object.entries(thisSpend).sort((a, b) => b[1] - a[1])[0]
    if (topCat) insights.push({ icon: CATEGORY_ICONS[topCat[0]] || '💰', text: `Your biggest expense this month is ${topCat[0]}`, color: '#7c3aed' })
    Object.entries(thisSpend).forEach(([cat, amount]) => {
      const prev = prevSpend[cat] || 0
      if (prev > 0) {
        const diff = ((amount - prev) / prev) * 100
        if (diff > 30) insights.push({ icon: '📈', text: `${cat} spending up ${Math.round(diff)}% vs last month`, color: '#ef4444' })
        if (diff < -20) insights.push({ icon: '📉', text: `${cat} spending down ${Math.round(Math.abs(diff))}% vs last month`, color: '#10b981' })
      }
    })
    const thisIncome = thisMonthTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const thisExp = thisMonthTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    if (thisIncome > 0) {
      const savingsRate = ((thisIncome - thisExp) / thisIncome) * 100
      if (savingsRate > 20) insights.push({ icon: '🎉', text: `Great job! You saved ${Math.round(savingsRate)}% of income this month`, color: '#10b981' })
      else if (savingsRate < 0) insights.push({ icon: '😬', text: `You spent more than you earned this month!`, color: '#ef4444' })
    }
    return insights.slice(0, 3)
  }

  const insights = getInsights()
  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <Loader2 className="w-8 h-8 animate-spin text-violet-500 mx-auto mb-2" />
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Calculating your damage...</p>
      </div>
    </div>
  )

  return (
    <div
      className="space-y-6 transition-all duration-500"
      style={{ opacity: pageVisible ? 1 : 0, transform: pageVisible ? 'translateY(0)' : 'translateY(16px)' }}
    >
      <Confetti active={confetti} />
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header */}
      <div style={{ opacity: pageVisible ? 1 : 0, transform: pageVisible ? 'translateY(0)' : 'translateY(12px)', transition: 'all 0.4s ease', transitionDelay: '0ms' }}>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Why am I Broke?? 💸</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Your financial reality check</p>
      </div>

      {budgetExceeded && (
        <div className="flex items-center gap-3 p-4 rounded-2xl" style={{ backgroundColor: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)' }}>
          <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0" />
          <p className="text-sm font-medium text-amber-600 dark:text-amber-300">⚠️ You're broke! Time to stop spending!</p>
        </div>
      )}

      {/* Spending Insights */}
      {insights.length > 0 && (
        <div style={{ ...cardStyle, opacity: pageVisible ? 1 : 0, transform: pageVisible ? 'translateY(0)' : 'translateY(16px)', transition: 'all 0.5s ease', transitionDelay: '100ms' }} className="p-5 shadow-sm">
          <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>💡 Spending Insights</h2>
          <div className="space-y-2">
            {insights.map((insight, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl"
                style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)' }}>
                <span className="text-lg">{insight.icon}</span>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{insight.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Animated Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Balance" rawValue={Math.abs(balance)} icon={Wallet}
          color={balance >= 0 ? '#7c3aed' : '#ef4444'} bg={balance >= 0 ? 'rgba(124,58,237,0.1)' : 'rgba(239,68,68,0.1)'} delay={100} />
        <StatCard label="Total Income" rawValue={totalIncome} icon={TrendingUp}
          color="#10b981" bg="rgba(16,185,129,0.1)" delay={200} />
        <StatCard label="Total Expenses" rawValue={totalExpenses} icon={TrendingDown}
          color="#ef4444" bg="rgba(239,68,68,0.1)" delay={300} />
        <StatCard label="This Month" rawValue={thisMonthExpenses} icon={Calendar}
          color="#3b82f6" bg="rgba(59,130,246,0.1)" budget budgetPercent={budgetPercent} delay={400} />
      </div>

      {/* Forms and Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Add Transaction */}
        <div style={{ ...cardStyle, opacity: pageVisible ? 1 : 0, transform: pageVisible ? 'translateY(0)' : 'translateY(20px)', transition: 'all 0.5s ease', transitionDelay: '500ms' }} className="p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Plus className="w-4 h-4 text-violet-500" />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Quick Add Transaction</h2>
          </div>
          <form onSubmit={handleAddTransaction} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label style={labelStyle}>Type</label>
                <select value={form.type} onChange={e => handleFormChange('type', e.target.value)} style={inputStyle}>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Amount</label>
                <input type="number" value={form.amount} onChange={e => handleFormChange('amount', e.target.value)}
                  placeholder="0.00" step="0.01" min="0" style={inputStyle} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label style={labelStyle}>Category</label>
                <select value={form.category} onChange={e => handleFormChange('category', e.target.value)} style={inputStyle}>
                  {categories.map(c => <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Date</label>
                <input type="date" value={form.date} onChange={e => handleFormChange('date', e.target.value)} style={inputStyle} />
              </div>
            </div>
            <div>
              <label style={labelStyle}>Description (optional)</label>
              <input type="text" value={form.description} onChange={e => handleFormChange('description', e.target.value)}
                placeholder="What did you waste money on?" style={inputStyle} />
            </div>
            <button type="submit" disabled={submitting}
              className="w-full bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-semibold py-2.5 rounded-xl transition-all duration-200 shadow-lg shadow-violet-500/20 disabled:opacity-50 text-sm active:scale-95">
              {submitting ? 'Adding...' : 'Add Transaction'}
            </button>
          </form>
        </div>

        {/* Recent Transactions */}
        <div style={{ ...cardStyle, opacity: pageVisible ? 1 : 0, transform: pageVisible ? 'translateY(0)' : 'translateY(20px)', transition: 'all 0.5s ease', transitionDelay: '600ms' }} className="p-5 shadow-sm">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Recent Transactions</h2>
          {transactions.slice(0, 5).length === 0 ? (
            <div className="flex items-center justify-center h-40 text-center">
              <div>
                <p className="text-3xl mb-2">😂</p>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>You're so broke you don't even have transactions yet</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {transactions.slice(0, 5).map((tx, i) => (
                <div key={tx.id}
                  className="flex items-center justify-between p-3 rounded-xl transition-all duration-300 hover:scale-[1.01]"
                  style={{
                    backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)',
                    opacity: pageVisible ? 1 : 0,
                    transform: pageVisible ? 'translateX(0)' : 'translateX(20px)',
                    transitionDelay: `${650 + i * 80}ms`
                  }}>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg"
                      style={{ backgroundColor: tx.type === 'income' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)' }}>
                      {CATEGORY_ICONS[tx.category] || '💰'}
                    </div>
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{tx.category}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tx.description || tx.date}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold" style={{ color: tx.type === 'income' ? '#10b981' : '#ef4444' }}>
                    {tx.type === 'income' ? '+' : '-'}{formatAmount(tx.amount, settings.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard

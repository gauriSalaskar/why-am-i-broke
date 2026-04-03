import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import {
  TrendingUp, TrendingDown, Wallet, Calendar,
  Plus, AlertTriangle, Loader2
} from 'lucide-react'

const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Business', 'Gift', 'Other']
const EXPENSE_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Education', 'Entertainment', 'Rent', 'Other']

const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£' }

const formatAmount = (amount, currency = 'INR') => {
  const symbol = CURRENCY_SYMBOLS[currency] || '₹'
  return `${symbol}${Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const t = setTimeout(onClose, 3500)
    return () => clearTimeout(t)
  }, [onClose])

  return (
    <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl text-sm font-medium transition-all
      ${type === 'success' ? 'bg-violet-600 text-white' : 'bg-red-600 text-white'}`}>
      {message}
    </div>
  )
}

const Dashboard = ({ darkMode }) => {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [settings, setSettings] = useState({ currency: 'INR' })
  const [budget, setBudget] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState(null)

  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    category: 'Food',
    description: '',
    date: new Date().toISOString().split('T')[0]
  })

  const showToast = (message, type = 'success') => setToast({ message, type })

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
  }, [user.id])

  useEffect(() => { fetchData() }, [fetchData])

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
  const balance = totalIncome - totalExpenses

  const now = new Date()
  const thisMonthTx = transactions.filter(t => {
    const d = new Date(t.date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const thisMonthExpenses = thisMonthTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
  const budgetPercent = budget > 0 ? Math.min((thisMonthExpenses / budget) * 100, 100) : 0
  const budgetExceeded = budget > 0 && thisMonthExpenses > budget

  const handleFormChange = (field, value) => {
    setForm(prev => {
      const updated = { ...prev, [field]: value }
      if (field === 'type') {
        updated.category = value === 'income' ? 'Salary' : 'Food'
      }
      return updated
    })
  }

  const handleAddTransaction = async (e) => {
    e.preventDefault()
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) {
      showToast('Please enter a valid amount', 'error')
      return
    }
    setSubmitting(true)
    const { error } = await supabase.from('transactions').insert({
      user_id: user.id,
      type: form.type,
      amount: Number(form.amount),
      category: form.category,
      description: form.description,
      date: form.date
    })
    if (error) {
      showToast('Something went wrong 😬', 'error')
    } else {
      const msg = form.type === 'expense'
        ? 'Oof. Another expense. 💸'
        : "Money in! Don't spend it all at once 😅"
      showToast(msg)
      setForm({ type: 'expense', amount: '', category: 'Food', description: '', date: new Date().toISOString().split('T')[0] })
      fetchData()
    }
    setSubmitting(false)
  }

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
  const recentTx = transactions.slice(0, 5)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500 mx-auto mb-2" />
          <p className="text-slate-400 text-sm">Calculating your damage...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div>
        <h1 className="text-2xl font-bold text-white">Why am I Broke?? 💸</h1>
        <p className="text-slate-400 text-sm mt-0.5">Your financial reality check</p>
      </div>

      {budgetExceeded && (
        <div className="flex items-center gap-3 p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl">
          <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
          <p className="text-amber-300 text-sm font-medium">⚠️ You're broke! Time to stop spending!</p>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Balance', value: formatAmount(balance, settings.currency), icon: Wallet, color: balance >= 0 ? 'violet' : 'red' },
          { label: 'Total Income', value: formatAmount(totalIncome, settings.currency), icon: TrendingUp, color: 'emerald' },
          { label: 'Total Expenses', value: formatAmount(totalExpenses, settings.currency), icon: TrendingDown, color: 'red' },
          { label: 'This Month', value: formatAmount(thisMonthExpenses, settings.currency), icon: Calendar, color: 'blue', budget: true }
        ].map(({ label, value, icon: Icon, color, budget: showBudget }) => (
          <div key={label} className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-slate-400 font-medium">{label}</p>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center
                ${color === 'violet' ? 'bg-violet-500/20' : ''}
                ${color === 'emerald' ? 'bg-emerald-500/20' : ''}
                ${color === 'red' ? 'bg-red-500/20' : ''}
                ${color === 'blue' ? 'bg-blue-500/20' : ''}
              `}>
                <Icon className={`w-4 h-4
                  ${color === 'violet' ? 'text-violet-400' : ''}
                  ${color === 'emerald' ? 'text-emerald-400' : ''}
                  ${color === 'red' ? 'text-red-400' : ''}
                  ${color === 'blue' ? 'text-blue-400' : ''}
                `} />
              </div>
            </div>
            <p className="text-xl font-bold text-white">{value}</p>
            {showBudget && budget > 0 && (
              <div className="mt-3">
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Budget</span>
                  <span>{Math.round(budgetPercent)}%</span>
                </div>
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${budgetPercent >= 100 ? 'bg-red-500' : budgetPercent >= 75 ? 'bg-amber-500' : 'bg-violet-500'}`}
                    style={{ width: `${budgetPercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Plus className="w-4 h-4 text-violet-400" />
            <h2 className="text-sm font-semibold text-white">Quick Add Transaction</h2>
          </div>

          <form onSubmit={handleAddTransaction} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Type</label>
                <select
                  value={form.type}
                  onChange={e => handleFormChange('type', e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-violet-500 transition-all"
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Amount</label>
                <input
                  type="number"
                  value={form.amount}
                  onChange={e => handleFormChange('amount', e.target.value)}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-violet-500 transition-all placeholder-slate-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={e => handleFormChange('category', e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-violet-500 transition-all"
                >
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={e => handleFormChange('date', e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-violet-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Description (optional)</label>
              <input
                type="text"
                value={form.description}
                onChange={e => handleFormChange('description', e.target.value)}
                placeholder="What did you waste money on?"
                className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-violet-500 transition-all placeholder-slate-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-semibold py-2.5 rounded-xl transition-all duration-200 shadow-lg shadow-violet-500/20 disabled:opacity-50 text-sm"
            >
              {submitting ? 'Adding...' : 'Add Transaction'}
            </button>
          </form>
        </div>

        <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Recent Transactions</h2>

          {recentTx.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-center">
              <div>
                <p className="text-3xl mb-2">😂</p>
                <p className="text-slate-400 text-sm">You're so broke you don't even have transactions yet</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {recentTx.map(tx => (
                <div key={tx.id} className="flex items-center justify-between p-3 bg-slate-700/40 rounded-xl hover:bg-slate-700/60 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold
                      ${tx.type === 'income' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                      {tx.category[0]}
                    </div>
                    <div>
                      <p className="text-sm text-white font-medium">{tx.category}</p>
                      <p className="text-xs text-slate-500">{tx.description || tx.date}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-semibold ${tx.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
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

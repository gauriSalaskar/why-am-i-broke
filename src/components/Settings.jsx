import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Save, Loader2, Trash2 } from 'lucide-react'

const CURRENCIES = [
  { code: 'INR', label: '₹ Indian Rupee' },
  { code: 'USD', label: '$ US Dollar' },
  { code: 'EUR', label: '€ Euro' },
  { code: 'GBP', label: '£ British Pound' },
]

const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const t = setTimeout(onClose, 3500)
    return () => clearTimeout(t)
  }, [onClose])
  return (
    <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl text-sm font-medium
      ${type === 'success' ? 'bg-violet-600 text-white' : 'bg-red-600 text-white'}`}>
      {message}
    </div>
  )
}

const Settings = () => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [displayName, setDisplayName] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [budget, setBudget] = useState('')
  const [budgetId, setBudgetId] = useState(null)

  const showToast = (msg, type = 'success') => setToast({ message: msg, type })

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [settingsRes, budgetRes] = await Promise.all([
      supabase.from('settings').select('*').eq('user_id', user.id).single(),
      supabase.from('budgets').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1)
    ])
    if (settingsRes.data) {
      setDisplayName(settingsRes.data.display_name || '')
      setCurrency(settingsRes.data.currency || 'INR')
    }
    if (budgetRes.data?.[0]) {
      setBudget(budgetRes.data[0].amount || '')
      setBudgetId(budgetRes.data[0].id)
    }
    setLoading(false)
  }, [user.id])

  useEffect(() => { fetchData() }, [fetchData])

  const handleSaveProfile = async () => {
    setSaving(true)
    const { error } = await supabase.from('settings')
      .upsert({ user_id: user.id, display_name: displayName, currency }, { onConflict: 'user_id' })
    setSaving(false)
    if (error) showToast('Failed to save 😬', 'error')
    else showToast('Settings saved! Now go save some money too 😂')
  }

  const handleSaveBudget = async () => {
    setSaving(true)
    const amount = Number(budget) || 0
    if (budgetId) {
      await supabase.from('budgets').update({ amount }).eq('id', budgetId)
    } else {
      const { data } = await supabase.from('budgets').insert({ user_id: user.id, amount }).select().single()
      if (data) setBudgetId(data.id)
    }
    setSaving(false)
    showToast('Budget updated! Try to stick to it 🤞')
  }

  const handleRemoveBudget = async () => {
    if (!budgetId) return
    setSaving(true)
    await supabase.from('budgets').delete().eq('id', budgetId)
    setBudget('')
    setBudgetId(null)
    setSaving(false)
    showToast('Budget removed. Living dangerously 😎')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div>
        <h1 className="text-2xl font-bold text-white">Settings ⚙️</h1>
        <p className="text-slate-400 text-sm mt-0.5">Customize your broke experience</p>
      </div>

      <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-white">Profile</h2>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Display Name</label>
          <input
            type="text"
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            placeholder="Broke McBrokeface"
            className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/20 transition-all placeholder-slate-500"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Currency</label>
          <select
            value={currency}
            onChange={e => setCurrency(e.target.value)}
            className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500 transition-all"
          >
            {CURRENCIES.map(c => (
              <option key={c.code} value={c.code}>{c.label}</option>
            ))}
          </select>
        </div>

        <button
          onClick={handleSaveProfile}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white rounded-xl text-sm font-medium transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          Save Profile
        </button>
      </div>

      <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-white">Monthly Budget</h2>
        <p className="text-xs text-slate-500">Set a spending limit to get alerts when you're about to go broke (again)</p>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Budget Amount</label>
          <input
            type="number"
            value={budget}
            onChange={e => setBudget(e.target.value)}
            placeholder="e.g. 50000"
            min="0"
            step="100"
            className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/20 transition-all placeholder-slate-500"
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleSaveBudget}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white rounded-xl text-sm font-medium transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            Save Budget
          </button>
          {budgetId && (
            <button
              onClick={handleRemoveBudget}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2.5 bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
              Remove Budget
            </button>
          )}
        </div>
      </div>

      <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-white mb-2">Account</h2>
        <p className="text-xs text-slate-500 mb-1">Signed in as</p>
        <p className="text-sm text-slate-300">{user?.email}</p>
      </div>
    </div>
  )
}

export default Settings

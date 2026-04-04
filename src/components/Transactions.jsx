import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Search, Download, Edit2, Trash2, X, Loader2, Filter } from 'lucide-react'

const CATEGORY_ICONS = {
  Food: "🍔", Transport: "🚗", Shopping: "🛍️", Bills: "💡",
  Health: "💊", Education: "📚", Entertainment: "🎮", Rent: "🏠",
  Salary: "💼", Freelance: "💻", Investment: "📈", Business: "🏢",
  Gift: "🎁", Other: "💰"
}

const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Business', 'Gift', 'Other']
const EXPENSE_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Education', 'Entertainment', 'Rent', 'Other']
const ALL_CATEGORIES = [...new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES])]
const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£' }
const formatAmount = (amount, currency = 'INR') => `${CURRENCY_SYMBOLS[currency] || '₹'}${Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

const cardStyle = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1rem' }
const inputStyle = { backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '0.75rem', padding: '0.5rem 0.75rem', fontSize: '0.875rem', width: '100%', outline: 'none' }

const Toast = ({ message, type, onClose }) => {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t) }, [onClose])
  return (
    <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl text-sm font-medium text-white
      ${type === 'success' ? 'bg-violet-600' : 'bg-red-500'}`}>{message}</div>
  )
}

const EditModal = ({ tx, currency, onClose, onSave }) => {
  const [form, setForm] = useState({ type: tx.type, amount: tx.amount, category: tx.category, description: tx.description || '', date: tx.date })
  const [saving, setSaving] = useState(false)
  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  const handleSave = async () => {
    setSaving(true)
    const { error } = await supabase.from('transactions').update({ ...form, amount: Number(form.amount) }).eq('id', tx.id)
    setSaving(false)
    if (!error) onSave(); else alert('Failed to update')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div style={{ ...cardStyle, maxWidth: 440, width: '100%' }} className="p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Edit Transaction</h3>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }}><X className="w-5 h-5" /></button>
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Type</label>
              <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value, category: e.target.value === 'income' ? 'Salary' : 'Food' }))} style={inputStyle}>
                <option value="expense">Expense</option><option value="income">Income</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Amount</label>
              <input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} style={inputStyle} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Category</label>
              <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} style={inputStyle}>
                {categories.map(c => <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Date</label>
              <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} style={inputStyle} />
            </div>
          </div>
          <div>
            <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Description</label>
            <input type="text" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} style={inputStyle} />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm transition-all"
            style={{ border: '1px solid var(--border-color)', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-input)' }}>Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white text-sm font-medium hover:from-violet-500 hover:to-blue-500 transition-all disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

const Transactions = () => {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [currency, setCurrency] = useState('INR')
  const [loading, setLoading] = useState(true)
  const [editTx, setEditTx] = useState(null)
  const [toast, setToast] = useState(null)
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const showToast = (msg, type = 'success') => setToast({ message: msg, type })

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [txRes, settingsRes] = await Promise.all([
      supabase.from('transactions').select('*').eq('user_id', user.id).order('date', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('settings').select('currency').eq('user_id', user.id).single()
    ])
    if (txRes.data) setTransactions(txRes.data)
    if (settingsRes.data) setCurrency(settingsRes.data.currency || 'INR')
    setLoading(false)
  }, [user.id])

  useEffect(() => { fetchData() }, [fetchData])

  const filtered = transactions.filter(tx => {
    if (filterType !== 'all' && tx.type !== filterType) return false
    if (filterCategory !== 'all' && tx.category !== filterCategory) return false
    if (dateFrom && tx.date < dateFrom) return false
    if (dateTo && tx.date > dateTo) return false
    if (search && !tx.category.toLowerCase().includes(search.toLowerCase()) && !(tx.description || '').toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const handleDelete = async (id) => {
    if (!confirm('Delete this transaction?')) return
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (!error) { showToast('Gone. Just like your savings 🗑️'); fetchData() }
  }

  const exportCSV = () => {
    const headers = ['Date', 'Type', 'Category', 'Description', 'Amount']
    const rows = filtered.map(t => [t.date, t.type, t.category, t.description || '', t.amount])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `why-am-i-broke_${new Date().toISOString().split('T')[0]}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-violet-500" /></div>

  const hasFilters = search || filterType !== 'all' || filterCategory !== 'all' || dateFrom || dateTo

  return (
    <div className="space-y-5">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {editTx && <EditModal tx={editTx} currency={currency} onClose={() => setEditTx(null)} onSave={() => { setEditTx(null); fetchData(); showToast('Updated! ✨') }} />}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Transactions</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>All your financial decisions, laid bare</p>
        </div>
        <button onClick={exportCSV} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm transition-all"
          style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div style={cardStyle} className="p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Filters</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
            <input type="text" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ ...inputStyle, paddingLeft: '2rem' }} />
          </div>
          <select value={filterType} onChange={e => setFilterType(e.target.value)} style={inputStyle}>
            <option value="all">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} style={inputStyle}>
            <option value="all">All Categories</option>
            {ALL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={inputStyle} />
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={inputStyle} />
        </div>
        {hasFilters && (
          <button onClick={() => { setSearch(''); setFilterType('all'); setFilterCategory('all'); setDateFrom(''); setDateTo('') }}
            className="mt-3 text-xs flex items-center gap-1 transition-colors text-violet-500 hover:text-violet-600">
            <X className="w-3 h-3" /> Clear filters
          </button>
        )}
      </div>

      {/* List */}
      <div style={cardStyle} className="overflow-hidden shadow-sm">
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-center">
            <div>
              <p className="text-4xl mb-3">🤷</p>
              <p className="font-medium" style={{ color: 'var(--text-primary)' }}>No transactions found.</p>
              <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Either you're rich or you forgot to add them</p>
            </div>
          </div>
        ) : (
          <div style={{ borderRadius: '1rem', overflow: 'hidden' }}>
            {filtered.map((tx, i) => (
              <div key={tx.id} className="flex items-center gap-3 px-5 py-3.5 transition-colors"
                style={{
                  borderBottom: i < filtered.length - 1 ? '1px solid var(--border-color)' : 'none',
                }}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0"
                  style={{ backgroundColor: tx.type === 'income' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)', color: tx.type === 'income' ? '#10b981' : '#ef4444' }}>
                  {CATEGORY_ICONS[tx.category] || "💰"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{tx.category}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{tx.description || '—'} · {tx.date}</p>
                </div>
                <span className="text-sm font-semibold flex-shrink-0" style={{ color: tx.type === 'income' ? '#10b981' : '#ef4444' }}>
                  {tx.type === 'income' ? '+' : '-'}{formatAmount(tx.amount, currency)}
                </span>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button onClick={() => setEditTx(tx)} className="p-1.5 rounded-lg transition-all hover:bg-violet-100 dark:hover:bg-violet-500/10"
                    style={{ color: 'var(--text-muted)' }}><Edit2 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => handleDelete(tx.id)} className="p-1.5 rounded-lg transition-all hover:bg-red-100 dark:hover:bg-red-500/10"
                    style={{ color: 'var(--text-muted)' }}><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <p className="text-xs text-right" style={{ color: 'var(--text-muted)' }}>{filtered.length} transaction{filtered.length !== 1 ? 's' : ''} shown</p>
    </div>
  )
}

export default Transactions

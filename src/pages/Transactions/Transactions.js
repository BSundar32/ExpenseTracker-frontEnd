import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTransactions, addTransaction, updateTransaction, deleteTransaction } from '../../features/transactionSlice';
import axios from '../../utils/axiosConfig';
import toast from 'react-hot-toast';
import './Transactions.css';

const EXPENSE_CATS = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Entertainment', 'Education', 'Other'];
const INCOME_CATS = ['Salary', 'Freelance', 'Investment', 'Gift', 'Other'];
const BLANK = { type: 'expense', category: 'Food', amount: '', description: '', date: new Date().toISOString().split('T')[0] };

export default function Transactions() {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);
  const { items, loading } = useSelector(s => s.transactions);
  const [form, setForm] = useState(BLANK);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [filterType, setFilterType] = useState('');
  const [budgets, setBudgets] = useState([]);
  const [budgetForm, setBudgetForm] = useState({ category: 'Food', limit: '' });
  const [showBudget, setShowBudget] = useState(false);

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const token = user.token;

  useEffect(() => {
    dispatch(fetchTransactions({ token, params: { month, year } }));
    axios.get(`/api/budgets?month=${month}&year=${year}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => setBudgets(r.data));
  }, [dispatch, token]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.amount || !form.date) { toast.error('Fill all required fields'); return; }
    const data = { ...form, amount: Number(form.amount) };
    if (editId) {
      dispatch(updateTransaction({ id: editId, data, token }));
      toast.success('Transaction updated');
    } else {
      dispatch(addTransaction({ data, token }));
      toast.success('Transaction added');
    }
    setForm(BLANK); setEditId(null); setShowForm(false);
  };

  const handleEdit = (tx) => {
    setForm({ type: tx.type, category: tx.category, amount: tx.amount, description: tx.description || '', date: tx.date.split('T')[0] });
    setEditId(tx._id); setShowForm(true); window.scrollTo(0, 0);
  };

  const handleDelete = (id) => {
    if (window.confirm('Delete this transaction?')) {
      dispatch(deleteTransaction({ id, token }));
      toast.success('Deleted');
    }
  };

  const handleSetBudget = async (e) => {
    e.preventDefault();
    if (!budgetForm.limit) { toast.error('Enter a limit'); return; }
    const res = await axios.post('/api/budgets', { ...budgetForm, limit: Number(budgetForm.limit), month, year }, { headers: { Authorization: `Bearer ${token}` } });
    setBudgets(prev => { const i = prev.findIndex(b => b.category === budgetForm.category); return i !== -1 ? prev.map((b, idx) => idx === i ? res.data : b) : [...prev, res.data]; });
    toast.success('Budget saved');
    setBudgetForm({ category: 'Food', limit: '' }); setShowBudget(false);
  };

  const filtered = filterType ? items.filter(t => t.type === filterType) : items;
  const cats = form.type === 'income' ? INCOME_CATS : EXPENSE_CATS;

  return (
    <div className="page-wrap">
      <div className="container">
        <div className="tx-header">
          <h1 className="page-title" style={{ marginBottom: 0 }}>Transactions</h1>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button className="btn btn-outline btn-sm" onClick={() => { setShowBudget(!showBudget); setShowForm(false); }}>⚙ Budget</button>
            <button className="btn btn-primary btn-sm" onClick={() => { setShowForm(!showForm); setShowBudget(false); setForm(BLANK); setEditId(null); }}>
              {showForm ? 'Cancel' : '+ Add Transaction'}
            </button>
          </div>
        </div>

        {/* Transaction Form */}
        {showForm && (
          <div className="card tx-form-card">
            <h3 style={{ marginBottom: '1.25rem', fontFamily: 'Sora', color: 'var(--navy)' }}>{editId ? 'Edit Transaction' : 'New Transaction'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>Type *</label>
                  <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value, category: e.target.value === 'income' ? 'Salary' : 'Food' })}>
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Category *</label>
                  <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                    {cats.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Amount (₹) *</label>
                  <input type="number" placeholder="0" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Date *</label>
                  <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <input type="text" placeholder="Optional note..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <button className="btn btn-primary" type="submit">{editId ? 'Update' : 'Add Transaction'}</button>
            </form>
          </div>
        )}

        {/* Budget Form */}
        {showBudget && (
          <div className="card tx-form-card">
            <h3 style={{ marginBottom: '1.25rem', fontFamily: 'Sora', color: 'var(--navy)' }}>Set Monthly Budget</h3>
            <form onSubmit={handleSetBudget}>
              <div className="form-row">
                <div className="form-group">
                  <label>Category</label>
                  <select value={budgetForm.category} onChange={e => setBudgetForm({ ...budgetForm, category: e.target.value })}>
                    {EXPENSE_CATS.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Monthly Limit (₹)</label>
                  <input type="number" placeholder="5000" value={budgetForm.limit} onChange={e => setBudgetForm({ ...budgetForm, limit: e.target.value })} />
                </div>
              </div>
              <button className="btn btn-success" type="submit">Save Budget</button>
            </form>
            {budgets.length > 0 && (
              <div className="budget-chips">
                {budgets.map(b => (
                  <span key={b._id} className="budget-chip">{b.category}: ₹{b.limit.toLocaleString()}</span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Filter */}
        <div className="filter-row">
          {['', 'income', 'expense'].map(t => (
            <button key={t} className={`filter-btn ${filterType === t ? 'active' : ''}`} onClick={() => setFilterType(t)}>
              {t === '' ? 'All' : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
          <span className="tx-count">{filtered.length} transactions</span>
        </div>

        {/* Table */}
        {loading ? <div className="spinner" /> : (
          <div className="card tx-table-wrap">
            <table className="tx-table">
              <thead>
                <tr><th>Date</th><th>Category</th><th>Description</th><th>Type</th><th>Amount</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--muted)' }}>No transactions found</td></tr>
                ) : filtered.map(tx => (
                  <tr key={tx._id}>
                    <td className="td-date">{new Date(tx.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td><span className="cat-chip">{tx.category}</span></td>
                    <td className="td-desc">{tx.description || '—'}</td>
                    <td><span className={`badge ${tx.type === 'income' ? 'badge-income' : 'badge-expense'}`}>{tx.type}</span></td>
                    <td className={`td-amount ${tx.type}`}>{tx.type === 'income' ? '+' : '-'}₹{tx.amount.toLocaleString()}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => handleEdit(tx)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(tx._id)}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

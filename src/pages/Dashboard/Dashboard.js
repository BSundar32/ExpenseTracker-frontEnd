import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import axios from '../../utils/axiosConfig';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import './Dashboard.css';

const COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#f97316'];

export default function Dashboard() {
  const { user } = useSelector(s => s.auth);
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [recentTx, setRecentTx] = useState([]);
  const [loading, setLoading] = useState(true);

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const h = { headers: { Authorization: `Bearer ${user.token}` } };

  useEffect(() => {
    Promise.all([
      axios.get(`/api/summary/monthly?month=${month}&year=${year}`, h),
      axios.get('/api/summary/trend', h),
      axios.get(`/api/budgets?month=${month}&year=${year}`, h),
      axios.get(`/api/transactions?month=${month}&year=${year}`, h),
    ]).then(([s, t, b, tx]) => {
      setSummary(s.data);
      setTrend(t.data);
      setBudgets(b.data);
      setRecentTx(tx.data.slice(0, 5));
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="spinner" style={{ marginTop: '6rem' }} />;

  const savingsRate = summary?.totalIncome > 0
    ? Math.round(((summary.totalIncome - summary.totalExpense) / summary.totalIncome) * 100)
    : 0;

  return (
    <div className="page-wrap">
      <div className="container">
        <div className="dash-header">
          <div>
            <h1 className="page-title" style={{ marginBottom: '0.25rem' }}>Dashboard</h1>
            <p className="dash-month">{now.toLocaleString('default', { month: 'long', year: 'numeric' })}</p>
          </div>
          <Link to="/transactions" className="btn btn-primary">+ Add Transaction</Link>
        </div>

        {/* Summary Cards */}
        <div className="summary-grid">
          <div className="summary-card income">
            <div className="sc-icon">↑</div>
            <div>
              <p className="sc-label">Total Income</p>
              <p className="sc-value">₹{summary?.totalIncome?.toLocaleString()}</p>
            </div>
          </div>
          <div className="summary-card expense">
            <div className="sc-icon">↓</div>
            <div>
              <p className="sc-label">Total Expenses</p>
              <p className="sc-value">₹{summary?.totalExpense?.toLocaleString()}</p>
            </div>
          </div>
          <div className="summary-card balance">
            <div className="sc-icon">≡</div>
            <div>
              <p className="sc-label">Net Balance</p>
              <p className="sc-value">₹{summary?.balance?.toLocaleString()}</p>
            </div>
          </div>
          <div className="summary-card savings">
            <div className="sc-icon">%</div>
            <div>
              <p className="sc-label">Savings Rate</p>
              <p className="sc-value">{savingsRate}%</p>
            </div>
          </div>
        </div>

        <div className="dash-grid">
          {/* Expense Breakdown Pie */}
          <div className="card chart-card">
            <h3 className="chart-title">Expense Breakdown</h3>
            {summary?.categoryBreakdown?.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={summary.categoryBreakdown} dataKey="amount" nameKey="category" cx="50%" cy="50%" outerRadius={85} label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                      {summary.categoryBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => `₹${v.toLocaleString()}`} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pie-legend">
                  {summary.categoryBreakdown.map((c, i) => (
                    <div key={i} className="pie-legend-item">
                      <span className="pie-dot" style={{ background: COLORS[i % COLORS.length] }} />
                      <span>{c.category}</span>
                      <span className="pie-amt">₹{c.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : <p style={{ color: 'var(--muted)', padding: '2rem', textAlign: 'center' }}>No expense data this month</p>}
          </div>

          {/* Budget Progress */}
          <div className="card chart-card">
            <h3 className="chart-title">Budget Status</h3>
            {budgets.length > 0 ? (
              <div className="budget-list">
                {budgets.map((b) => {
                  const spent = summary?.categoryBreakdown?.find(c => c.category === b.category)?.amount || 0;
                  const pct = Math.min(Math.round((spent / b.limit) * 100), 100);
                  const over = spent > b.limit;
                  return (
                    <div key={b._id} className="budget-item">
                      <div className="budget-top">
                        <span className="budget-cat">{b.category}</span>
                        <span className={over ? 'budget-over' : 'budget-ok'}>
                          ₹{spent.toLocaleString()} / ₹{b.limit.toLocaleString()}
                        </span>
                      </div>
                      <div className="budget-bar-bg">
                        <div className="budget-bar-fill" style={{ width: `${pct}%`, background: over ? 'var(--red)' : pct > 75 ? 'var(--amber)' : 'var(--green)' }} />
                      </div>
                      <p className="budget-pct">{pct}% used {over && '⚠ Over budget!'}</p>
                    </div>
                  );
                })}
              </div>
            ) : <p style={{ color: 'var(--muted)', padding: '2rem', textAlign: 'center' }}>No budgets set. <Link to="/transactions" style={{ color: 'var(--purple)' }}>Set budgets →</Link></p>}
          </div>
        </div>

        {/* 6-Month Trend Bar Chart */}
        <div className="card chart-card" style={{ marginTop: '1.5rem' }}>
          <h3 className="chart-title">6-Month Income vs Expense Trend</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={trend} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v) => `₹${v.toLocaleString()}`} />
              <Legend />
              <Bar dataKey="income" fill="#10b981" name="Income" radius={[4,4,0,0]} />
              <Bar dataKey="expense" fill="#6366f1" name="Expense" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Transactions */}
        <div className="card" style={{ marginTop: '1.5rem', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 className="chart-title" style={{ marginBottom: 0 }}>Recent Transactions</h3>
            <Link to="/transactions" style={{ fontSize: '0.85rem', color: 'var(--purple)', fontWeight: 600 }}>View all →</Link>
          </div>
          {recentTx.length === 0 ? (
            <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '1.5rem' }}>No transactions this month</p>
          ) : (
            recentTx.map(tx => (
              <div key={tx._id} className="recent-tx-row">
                <div className={`tx-icon ${tx.type}`}>{tx.type === 'income' ? '↑' : '↓'}</div>
                <div className="tx-info">
                  <p className="tx-desc">{tx.description || tx.category}</p>
                  <p className="tx-meta">{tx.category} · {new Date(tx.date).toLocaleDateString('en-IN')}</p>
                </div>
                <p className={`tx-amt ${tx.type}`}>{tx.type === 'income' ? '+' : '-'}₹{tx.amount.toLocaleString()}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

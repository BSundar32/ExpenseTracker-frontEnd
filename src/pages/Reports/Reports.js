import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import axios from '../../utils/axiosConfig';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import './Reports.css';

const COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#f97316'];

export default function Reports() {
  const { user } = useSelector(s => s.auth);
  const [trend, setTrend] = useState([]);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const h = { headers: { Authorization: `Bearer ${user.token}` } };

  useEffect(() => {
    axios.get('/api/summary/trend', h).then(r => setTrend(r.data));
  }, []);

  useEffect(() => {
    setLoading(true);
    axios.get(`/api/summary/monthly?month=${month}&year=${year}`, h)
      .then(r => setSummary(r.data))
      .finally(() => setLoading(false));
  }, [month, year]);

  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  return (
    <div className="page-wrap">
      <div className="container">
        <h1 className="page-title">Reports & Analytics</h1>

        {/* 6-Month Bar Chart */}
        <div className="card chart-card" style={{ marginBottom: '1.5rem' }}>
          <h3 className="chart-title">6-Month Income vs Expense</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
              <Legend />
              <Bar dataKey="income" fill="#10b981" name="Income" radius={[4,4,0,0]} />
              <Bar dataKey="expense" fill="#6366f1" name="Expense" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Net Savings Line Chart */}
        <div className="card chart-card" style={{ marginBottom: '1.5rem' }}>
          <h3 className="chart-title">Net Savings Trend</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={trend.map(t => ({ ...t, savings: t.income - t.expense }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
              <Line type="monotone" dataKey="savings" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} name="Net Savings" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Breakdown */}
        <div className="card chart-card">
          <div className="report-month-header">
            <h3 className="chart-title" style={{ marginBottom: 0 }}>Monthly Breakdown</h3>
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <select className="month-select" value={month} onChange={e => setMonth(Number(e.target.value))}>
                {months.map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
              </select>
              <select className="month-select" value={year} onChange={e => setYear(Number(e.target.value))}>
                {[2023,2024,2025,2026].map(y => <option key={y}>{y}</option>)}
              </select>
            </div>
          </div>

          {loading ? <div className="spinner" /> : summary && (
            <div className="breakdown-layout">
              <div className="breakdown-stats">
                <div className="bs-item income"><span>Income</span><strong>₹{summary.totalIncome?.toLocaleString()}</strong></div>
                <div className="bs-item expense"><span>Expenses</span><strong>₹{summary.totalExpense?.toLocaleString()}</strong></div>
                <div className="bs-item balance"><span>Balance</span><strong>₹{summary.balance?.toLocaleString()}</strong></div>
              </div>
              {summary.categoryBreakdown?.length > 0 && (
                <div style={{ display: 'flex', gap: '2rem', alignItems: 'center', marginTop: '1.5rem', flexWrap: 'wrap' }}>
                  <ResponsiveContainer width={220} height={220}>
                    <PieChart>
                      <Pie data={summary.categoryBreakdown} dataKey="amount" nameKey="category" cx="50%" cy="50%" outerRadius={90}>
                        {summary.categoryBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="cat-breakdown-list">
                    {summary.categoryBreakdown.sort((a,b) => b.amount - a.amount).map((c, i) => (
                      <div key={i} className="cat-row">
                        <span className="cat-dot" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="cat-name">{c.category}</span>
                        <div className="cat-bar-bg">
                          <div className="cat-bar-fill" style={{ width: `${Math.round((c.amount / summary.totalExpense) * 100)}%`, background: COLORS[i % COLORS.length] }} />
                        </div>
                        <span className="cat-pct">{Math.round((c.amount / summary.totalExpense) * 100)}%</span>
                        <span className="cat-amt">₹{c.amount.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

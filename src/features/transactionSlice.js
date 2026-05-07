import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from '../utils/axiosConfig';

const h = (token) => ({ headers: { Authorization: `Bearer ${token}` } });

export const fetchTransactions = createAsyncThunk('tx/fetch', async ({ token, params = {} }, { rejectWithValue }) => {
  try {
    const q = new URLSearchParams(params).toString();
    const res = await axios.get(`/api/transactions?${q}`, h(token));
    return res.data;
  } catch (err) { return rejectWithValue(err.response?.data?.message); }
});

export const addTransaction = createAsyncThunk('tx/add', async ({ data, token }, { rejectWithValue }) => {
  try {
    const res = await axios.post('/api/transactions', data, h(token));
    return res.data;
  } catch (err) { return rejectWithValue(err.response?.data?.message); }
});

export const updateTransaction = createAsyncThunk('tx/update', async ({ id, data, token }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`/api/transactions/${id}`, data, h(token));
    return res.data;
  } catch (err) { return rejectWithValue(err.response?.data?.message); }
});

export const deleteTransaction = createAsyncThunk('tx/delete', async ({ id, token }, { rejectWithValue }) => {
  try {
    await axios.delete(`/api/transactions/${id}`, h(token));
    return id;
  } catch (err) { return rejectWithValue(err.response?.data?.message); }
});

const txSlice = createSlice({
  name: 'transactions',
  initialState: { items: [], loading: false, error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchTransactions.pending, (s) => { s.loading = true; })
     .addCase(fetchTransactions.fulfilled, (s, a) => { s.loading = false; s.items = a.payload; })
     .addCase(fetchTransactions.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
     .addCase(addTransaction.fulfilled, (s, a) => { s.items.unshift(a.payload); })
     .addCase(updateTransaction.fulfilled, (s, a) => {
       const i = s.items.findIndex(t => t._id === a.payload._id);
       if (i !== -1) s.items[i] = a.payload;
     })
     .addCase(deleteTransaction.fulfilled, (s, a) => { s.items = s.items.filter(t => t._id !== a.payload); });
  },
});

export default txSlice.reducer;

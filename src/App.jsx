import { useState, useEffect, useMemo } from "react";
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";

const CATEGORIES = ["Food", "Travel", "Bills", "Shopping", "Health", "Others"];
const COLORS = ["#6366f1", "#06b6d4", "#f59e0b", "#ec4899", "#10b981", "#94a3b8"];
const STORAGE_KEY = "expense-tracker-entries";

function loadExpenses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function formatCurrency(n) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n);
}

export default function App() {
  const [expenses, setExpenses] = useState(loadExpenses);
  const [form, setForm] = useState({
    amount: "",
    category: CATEGORIES[0],
    date: new Date().toISOString().slice(0, 10),
    note: "",
  });

  const [filterCategory, setFilterCategory] = useState("All");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("date-desc");
  const [chartType, setChartType] = useState("pie");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  }, [expenses]);

  function addExpense(e) {
    e.preventDefault();
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) return;
    const entry = {
      id: crypto.randomUUID(),
      amount: Number(form.amount),
      category: form.category,
      date: form.date,
      note: form.note.trim(),
    };
    setExpenses((prev) => [entry, ...prev]);
    setForm({ ...form, amount: "", note: "" });
  }

  function deleteExpense(id) {
    setExpenses((prev) => prev.filter((x) => x.id !== id));
  }

  const filtered = useMemo(() => {
    let list = [...expenses];
    if (filterCategory !== "All") list = list.filter((x) => x.category === filterCategory);
    if (filterDateFrom) list = list.filter((x) => x.date >= filterDateFrom);
    if (filterDateTo) list = list.filter((x) => x.date <= filterDateTo);
    if (minAmount) list = list.filter((x) => x.amount >= Number(minAmount));
    if (maxAmount) list = list.filter((x) => x.amount <= Number(maxAmount));
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((x) => x.note.toLowerCase().includes(q) || x.category.toLowerCase().includes(q));
    }
    if (sortBy === "date-desc") list.sort((a, b) => b.date.localeCompare(a.date));
    if (sortBy === "date-asc") list.sort((a, b) => a.date.localeCompare(b.date));
    if (sortBy === "amount-desc") list.sort((a, b) => b.amount - a.amount);
    if (sortBy === "amount-asc") list.sort((a, b) => a.amount - b.amount);
    return list;
  }, [expenses, filterCategory, filterDateFrom, filterDateTo, minAmount, maxAmount, search, sortBy]);

  const totalSpent = useMemo(() => filtered.reduce((s, x) => s + x.amount, 0), [filtered]);

  const categoryTotals = useMemo(() => {
    const map = {};
    CATEGORIES.forEach((c) => (map[c] = 0));
    filtered.forEach((x) => (map[x.category] = (map[x.category] || 0) + x.amount));
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .filter((x) => x.value > 0);
  }, [filtered]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-indigo-600 text-white px-6 py-5 shadow">
        <h1 className="text-2xl font-bold">Smart Expense Tracker</h1>
        <p className="text-indigo-100 text-sm">Track, filter, and visualize your daily spending</p>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6 grid gap-6 lg:grid-cols-3">
        {/* Add Expense */}
        <section className="bg-white rounded-xl shadow p-5 lg:col-span-1 h-fit">
          <h2 className="font-semibold text-lg mb-4">Add Expense</h2>
          <form onSubmit={addExpense} className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">Amount</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                placeholder="e.g. 250"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Note</label>
              <input
                type="text"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                placeholder="Optional note"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded-lg transition"
            >
              Add Expense
            </button>
          </form>

          <div className="mt-6 pt-4 border-t">
            <h3 className="font-semibold mb-2">Category Totals</h3>
            <ul className="space-y-1 text-sm">
              {CATEGORIES.map((c) => {
                const total = expenses.filter((x) => x.category === c).reduce((s, x) => s + x.amount, 0);
                return (
                  <li key={c} className="flex justify-between">
                    <span>{c}</span>
                    <span className="font-medium">{formatCurrency(total)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Filters + List */}
        <section className="bg-white rounded-xl shadow p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-semibold text-lg">Expenses</h2>
            <div className="text-sm bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full font-medium">
              Total: {formatCurrency(totalSpent)}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3 mb-4">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm"
            >
              <option>All</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input
              type="date"
              value={filterDateFrom}
              onChange={(e) => setFilterDateFrom(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm"
              placeholder="From"
            />
            <input
              type="date"
              value={filterDateTo}
              onChange={(e) => setFilterDateTo(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm"
              placeholder="To"
            />
            <input
              type="number"
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm"
              placeholder="Min amount"
            />
            <input
              type="number"
              value={maxAmount}
              onChange={(e) => setMaxAmount(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm"
              placeholder="Max amount"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm"
            >
              <option value="date-desc">Most Recent</option>
              <option value="date-asc">Oldest First</option>
              <option value="amount-desc">Highest Amount</option>
              <option value="amount-asc">Lowest Amount</option>
            </select>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm sm:col-span-2 md:col-span-3"
              placeholder="Search by note or category..."
            />
          </div>

          <div className="max-h-80 overflow-y-auto divide-y border rounded-lg">
            {filtered.length === 0 && (
              <p className="text-center text-slate-400 py-8 text-sm">No expenses found</p>
            )}
            {filtered.map((x) => (
              <div key={x.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="font-medium">
                    {x.category} <span className="text-slate-400 font-normal">· {x.date}</span>
                  </p>
                  {x.note && <p className="text-sm text-slate-500">{x.note}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-indigo-700">{formatCurrency(x.amount)}</span>
                  <button
                    onClick={() => deleteExpense(x.id)}
                    className="text-red-500 hover:text-red-700 text-sm font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">Spending by Category</h3>
              <div className="flex gap-2 text-sm">
                <button
                  onClick={() => setChartType("pie")}
                  className={`px-3 py-1 rounded-full ${chartType === "pie" ? "bg-indigo-600 text-white" : "bg-slate-100"}`}
                >
                  Pie
                </button>
                <button
                  onClick={() => setChartType("bar")}
                  className={`px-3 py-1 rounded-full ${chartType === "bar" ? "bg-indigo-600 text-white" : "bg-slate-100"}`}
                >
                  Bar
                </button>
              </div>
            </div>
            {categoryTotals.length === 0 ? (
              <p className="text-center text-slate-400 py-8 text-sm">No data to display</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                {chartType === "pie" ? (
                  <PieChart>
                    <Pie data={categoryTotals} dataKey="value" nameKey="name" outerRadius={100} label>
                      {categoryTotals.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Legend />
                  </PieChart>
                ) : (
                  <BarChart data={categoryTotals}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Bar dataKey="value" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

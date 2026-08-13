import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { Expense } from "../types";
import { getExpenses, logExpense, exportCSV } from "../lib/api";


export const WalletTab: React.FC = () => {
  const { budget, updateBudget, fetchExpensesList: triggerGlobalBudgetCheck } = useApp();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Connection states
  const [stripeConnected, setStripeConnected] = useState(false);
  
  // Edit Budget state
  const [editingBudget, setEditingBudget] = useState(false);
  const [newBudgetVal, setNewBudgetVal] = useState(String(budget));

  // Add Expense Modal state
  const [showModal, setShowModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState({ name: "Dining", emoji: "🍽️" });
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [description, setDescription] = useState("");
  const [customDate, setCustomDate] = useState(new Date().toISOString().split("T")[0]);

  const categories = [
    { name: "Flight", emoji: "✈️" },
    { name: "Lodging", emoji: "🏨" },
    { name: "Dining", emoji: "🍽️" },
    { name: "Culture", emoji: "🏛️" },
    { name: "Shopping", emoji: "🛍️" },
    { name: "Transportation", emoji: "🚕" },
    { name: "Leisure", emoji: "🎡" },
    { name: "Other", emoji: "🏷️" },
  ];

 const fetchExpensesList = async () => {
  try {
      const list = await getExpenses();
      setExpenses(list);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpensesList();
  }, []);

  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const remaining = Math.max(budget - totalSpent, 0);
  const percentUsed = budget > 0 ? Math.min(Math.round((totalSpent / budget) * 100), 100) : 0;

  const handleConnectStripe = async () => {
    const nextVal = !stripeConnected;
    setStripeConnected(nextVal);
    
    // Save state on server
    await fetch("/api/user/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stripeConnected: nextVal }),
    });

    alert(nextVal ? "Stripe bank accounts connected! Auto transaction fetching is active." : "Stripe accounts disconnected.");
  };

  const handleSaveBudget = () => {
    const parsed = parseInt(newBudgetVal || "2000", 10);
    updateBudget(parsed);
    setEditingBudget(false);
    setTimeout(() => {
      triggerGlobalBudgetCheck();
    }, 100);
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !description) {
      alert("Please fill in the amount and description");
      return;
    }
    try {
      await logExpense({
        category: selectedCategory.name,
        emoji: selectedCategory.emoji,
        description,
        amount: parseFloat(amount),
        currency,
        date: customDate,
      });
      await fetchExpensesList();
      setShowModal(false);
      setAmount("");
      setDescription("");
      triggerGlobalBudgetCheck();
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportCSV = () => {
     exportCSV();
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in pb-24 relative">
        
        {/* Page Title & Actions */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <div>
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block mb-1">Financials</span>
            <h1 className="text-3xl font-display font-black text-slate-800 dark:text-white tracking-tight">Your Wallet & Ledger</h1>
            <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">Configure limits, sync cards and export transactional CSV logs.</p>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowModal(true)}
              className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md cursor-pointer flex items-center gap-1.5 transition-all active:scale-95"
            >
              <span className="material-symbols-outlined text-[16px]">add_circle</span>
              <span>Add Expense</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="border border-slate-200 dark:border-zinc-800 bg-white hover:bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">file_download</span>
              <span>Download CSV</span>
            </button>
          </div>
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Budget configuration card & Stripe Sync card */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Budget Limit Config Card */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-205 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-800 dark:text-zinc-200 text-sm">Monthly Travel Plan Limit</h3>
              <button
                onClick={() => {
                  setEditingBudget(!editingBudget);
                  setNewBudgetVal(String(budget));
                }}
                className="text-emerald-500 text-xs font-bold"
              >
                {editingBudget ? "Cancel" : "Edit Plan"}
              </button>
            </div>

            {editingBudget ? (
              <div className="space-y-3">
                <input
                  type="number"
                  value={newBudgetVal}
                  onChange={(e) => setNewBudgetVal(e.target.value)}
                  className="w-full pl-3 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-800 dark:text-zinc-100 font-bold focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={handleSaveBudget}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2 rounded-xl"
                >
                  Save Limit Changes
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-between items-baseline">
                  <span className="text-3xl font-display font-black text-slate-800 dark:text-white">
                    ${budget.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">USD Allowance</span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Used {percentUsed}%</span>
                    <span>Remaining ${remaining.toLocaleString()}</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${percentUsed}%` }}
                    ></div>
                  </div>
                </div>

                {percentUsed > 80 && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 font-bold text-[10px] rounded-xl flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-sm">warning</span>
                    <span>Caution: You've reached over 80% limit threshold!</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Stripe Bank account sync card */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-205 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">Automated Transaction Sync</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Integrate credit card expenses instantly through Stripe</p>
              </div>
              <span className={`px-2 py-0.5 text-[9px] font-bold rounded-lg ${stripeConnected ? "bg-emerald-500/10 text-emerald-600" : "bg-slate-100 dark:bg-zinc-800 text-slate-400"}`}>
                {stripeConnected ? "Active Sync" : "Inactive"}
              </span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Once linked, Travora listens continuously to your flight purchases, hotel charges, and café dine-ins to auto-populate the ledger.
            </p>

            <button
              onClick={handleConnectStripe}
              className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 flex items-center justify-center gap-2 cursor-pointer ${
                stripeConnected
                  ? "bg-rose-500 hover:bg-rose-600 text-white"
                  : "bg-emerald-500 hover:bg-emerald-600 text-white"
              }`}
            >
              <span className="material-symbols-outlined text-sm">{stripeConnected ? "link_off" : "link"}</span>
              <span>{stripeConnected ? "Disconnect Stripe Accounts" : "Connect with Stripe Secure"}</span>
            </button>
          </div>

        </div>

        {/* RIGHT COLUMN: Ledger history lists */}
        <div className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">Comprehensive Ledger</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Edit or add custom itemizations manually below</p>
            </div>
            
            <button
              onClick={() => setShowModal(true)}
              className="bg-slate-900 hover:bg-slate-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1 shadow-md cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Add Expense</span>
            </button>
          </div>

          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left font-sans border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-zinc-800 text-slate-400 font-semibold uppercase tracking-wider pb-2">
                  <th className="py-2.5">Date</th>
                  <th className="py-2.5">Category</th>
                  <th className="py-2.5">Activity Detail</th>
                  <th className="py-2.5 text-right">Debit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">Loading your transactions...</td>
                  </tr>
                ) : expenses.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">No registered transactions logged. Select 'Logged Expense' or schedule in Chat.</td>
                  </tr>
                ) : (
                  expenses.map((e) => (
                    <tr key={e.id} className="text-slate-700 dark:text-zinc-300 hover:bg-slate-50/50 dark:hover:bg-zinc-800/50">
                      <td className="py-3.5 font-mono text-[10px] text-slate-400">{e.date}</td>
                      <td className="py-3.5">
                        <span className="inline-flex items-center gap-1.5 p-1 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                          <span>{e.emoji}</span>
                          <span className="font-bold text-[10px] text-slate-500 dark:text-zinc-400">{e.category}</span>
                        </span>
                      </td>
                      <td className="py-3.5 font-semibold">{e.description}</td>
                      <td className="py-3.5 text-right font-bold text-slate-800 dark:text-zinc-105">
                        ${e.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Floating Modal block: Add Expense */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-zinc-900 border border-slate-205 dark:border-zinc-800 rounded-3xl p-6 max-w-md w-full shadow-2xl relative overflow-hidden space-y-5">
            
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-800 dark:text-white text-base">New Logged Expense</h3>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-400 flex items-center justify-center cursor-pointer hover:bg-slate-200"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>

            {/* Category selection grid */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Select Category</label>
              <div className="grid grid-cols-4 gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setSelectedCategory({ name: cat.name, emoji: cat.emoji })}
                    className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-between gap-1 ${
                      selectedCategory.name === cat.name
                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 font-bold"
                        : "border-slate-100 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <span className="text-lg">{cat.emoji}</span>
                    <span className="text-[9px] truncate w-full">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {/* Amount */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Debited Amount</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="120.00"
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-100 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-white text-sm focus:outline-none"
                  />
                </div>
                {/* Currency */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Currency Code</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-100 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-white text-sm focus:outline-none"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Activity Description</label>
                <input
                  type="text"
                  required
                  placeholder="Amari Vouliagmeni Lodging"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-100 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-white text-sm focus:outline-none"
                />
              </div>

              {/* Custom Date */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Log Date</label>
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-100 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-white text-sm focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs tracking-wide transition-all uppercase cursor-pointer shadow-md"
              >
                Insert Ledger Entry
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  </div>
  );
};

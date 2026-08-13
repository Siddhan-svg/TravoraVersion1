import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { Expense, HotelOption } from "../types";
import { buildScopedKey, getUserEmail } from "../lib/user";

export const DashboardTab: React.FC = () => {
  const { budget, navigate, fetchExpensesList: triggerGlobalBudgetCheck } = useApp();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [recommendedHotels, setRecommendedHotels] = useState<HotelOption[]>([]);
  const [loadingHotels, setLoadingHotels] = useState(false);
  const [loading, setLoading] = useState(true);

  const onboarding = (() => {
    const userEmail = getUserEmail();
    const stored = localStorage.getItem(buildScopedKey("travora_onboarding", userEmail));
    if (!stored) return null;
    try {
      return JSON.parse(stored) as {
        dreamDestination?: string;
        duration?: string;
        persona?: string;
        interests?: string[];
        budget?: number;
      };
    } catch {
      return null;
    }
  })();

  const destination = onboarding?.dreamDestination || "Your next destination";
  const durationLabel = onboarding?.duration || "Trip";
  const interestsLabel = onboarding?.interests?.length
    ? onboarding?.interests.join(" · ")
    : "Curated for you";
  const heroImage = `https://source.unsplash.com/featured/?${encodeURIComponent(destination)}`;

  const durationDays = (label?: string): number => {
    if (!label) return 7;
    const normalized = label.toLowerCase();
    if (normalized.includes("month")) return 30;
    if (normalized.includes("week")) {
      const num = parseInt(normalized, 10);
      return Number.isNaN(num) ? 14 : num * 7;
    }
    const num = parseInt(normalized, 10);
    return Number.isNaN(num) ? 7 : num;
  };

  const buildHotelSearchPayload = () => {
    const days = durationDays(onboarding?.duration);
    const checkIn = new Date();
    checkIn.setDate(checkIn.getDate() + 30);
    const checkOut = new Date(checkIn);
    checkOut.setDate(checkOut.getDate() + days);
    return {
      destination,
      check_in: checkIn.toISOString().split("T")[0],
      check_out: checkOut.toISOString().split("T")[0],
      guests: 1,
      budget: onboarding?.budget || budget,
    };
  };

  // Fetch recent log expenses
  const fetchExpensesList = async () => {
    try {
      const userEmail = getUserEmail();
      const res = await fetch(`/api/budget/expenses?email=${encodeURIComponent(userEmail)}`);
      const list = await res.json();
      setExpenses(list);
      triggerGlobalBudgetCheck();
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpensesList();
  }, []);

  useEffect(() => {
    if (!onboarding?.dreamDestination) return;
    const userEmail = getUserEmail();
    setLoadingHotels(true);
    fetch("/api/hotels/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem("access_token")}`,
        "X-User-Email": userEmail,
      },
      body: JSON.stringify(buildHotelSearchPayload()),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        const hotels = (data?.hotels || []).slice(0, 2);
        setRecommendedHotels(hotels);
      })
      .catch((err) => console.log(err))
      .finally(() => setLoadingHotels(false));
  }, [onboarding?.dreamDestination]);

  // Calculate totals
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const remaining = Math.max(budget - totalSpent, 0);
  const percentUsed = budget > 0 ? Math.min(Math.round((totalSpent / budget) * 100), 100) : 0;

  // Group by categories
  const categoriesMap: { [key: string]: number } = {
    "Lodging": 0,
    "Transportation": 0,
    "Dining": 0,
    "Culture": 0,
    "Shopping": 0,
  };

  expenses.forEach((e) => {
    const cat = e.category || "Dining";
    if (categoriesMap[cat] !== undefined) {
      categoriesMap[cat] += e.amount;
    } else {
      categoriesMap[cat] = e.amount;
    }
  });

  const categoryEntries = Object.entries(categoriesMap).map(([name, val]) => ({
    name,
    amount: val,
    percent: totalSpent > 0 ? Math.round((val / totalSpent) * 100) : 0,
  })).sort((a, b) => b.amount - a.amount);

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in pb-24">
        
        {/* Top Welcome Title & Pitch */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block mb-1">Overview</span>
          <h1 className="text-3xl font-display font-black text-slate-800 dark:text-white tracking-tight">Your Travel Portal</h1>
          <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">Sleek real-time ledger accounting combined with active AI curation.</p>
        </div>
        <button
          onClick={() => navigate("/dashboard/chat")}
          className="bg-slate-900 border-none hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all active:scale-95 text-center flex items-center justify-center gap-2 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">chat</span>
          <span>Consult AI Planner</span>
        </button>
      </div>

      {/* Grid of 4 cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { title: "Total Budget Limit", value: `$${budget.toLocaleString()}`, color: "text-slate-800 dark:text-white" },
          { title: "Total Amount Spent", value: `$${totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, color: "text-emerald-600" },
          { title: "Remaining Balance", value: `$${remaining.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, color: "text-slate-700 dark:text-zinc-350" },
          { title: "Consolidated Journeys", value: "1 Active", color: "text-teal-600" }
        ].map((card, idx) => (
          <div key={idx} className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-5 shadow-sm space-y-1">
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">{card.title}</p>
            <p className={`text-xl font-bold tracking-tight ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Main Two-Column Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Featured trip card & budget analyzer */}
        <div className="lg:col-span-8 space-y-6">
          {/* Featured Trip Card */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-205 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-sm flex flex-col sm:flex-row">
            <div className="sm:w-1/3 relative min-h-[160px]">
              <img
                src={heroImage}
                alt={destination}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <span className="absolute top-3 left-3 bg-slate-900/40 backdrop-blur-md text-white text-[9px] uppercase font-bold px-2 py-0.5 rounded-md">
                Active Journey
              </span>
            </div>
            <div className="p-6 sm:w-2/3 flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">Active Journey</span>
                <h3 className="text-lg font-bold text-slate-800 dark:text-zinc-100">{destination}</h3>
                <p className="text-xs text-slate-400">{durationLabel} • {interestsLabel}</p>
              </div>

              {/* Progress Bar of budget */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-500 dark:text-zinc-400">Budget Usage ({percentUsed}%)</span>
                  <span className="text-slate-800 dark:text-white font-bold">${totalSpent.toLocaleString()} / ${budget.toLocaleString()}</span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${percentUsed > 80 ? "bg-red-500" : percentUsed > 50 ? "bg-amber-500" : "bg-emerald-500"}`}
                    style={{ width: `${percentUsed}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Ledger Logs Expenses Table */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">Recent Expenses Logged</h3>
              <button
                onClick={() => navigate("/dashboard/wallet")}
                className="text-xs font-bold text-emerald-600 hover:underline"
              >
                Go to Wallet
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-zinc-800 text-slate-400 font-semibold uppercase tracking-wider pb-2">
                    <th className="py-2.5">Date</th>
                    <th className="py-2.5">Category</th>
                    <th className="py-2.5">Expense Description</th>
                    <th className="py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400">Fetching currency logs...</td>
                    </tr>
                  ) : expenses.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400">No logs saved. Book a flight or lodging in Chat tab.</td>
                    </tr>
                  ) : (
                    expenses.slice(0, 5).map((e) => (
                      <tr key={e.id} className="text-slate-700 dark:text-zinc-300 hover:bg-slate-50/50 dark:hover:bg-zinc-800/30">
                        <td className="py-3 font-mono text-[10px] text-slate-400">{e.date}</td>
                        <td className="py-3">
                          <span className="inline-flex items-center gap-1.5 p-1 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                            <span>{e.emoji}</span>
                            <span className="font-bold text-[10px] text-slate-500 dark:text-zinc-400">{e.category}</span>
                          </span>
                        </td>
                        <td className="py-3 font-semibold">{e.description}</td>
                        <td className="py-3 text-right font-bold text-slate-800 dark:text-zinc-100">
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

        {/* RIGHT COLUMN: Budget distribution chart & Recommended Deals */}
        <div className="lg:col-span-4 space-y-6">
          {/* Budget Donut chart Category distribution */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">Category Ledger Breakdown</h3>
            
            <div className="space-y-3.5 pt-2">
              {categoryEntries.map((item, idx) => (
                <div key={idx} className="space-y-1.5 text-xs">
                  <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400">
                    <span className="font-semibold">{item.name}</span>
                    <span className="font-bold text-slate-800 dark:text-white">
                      ${item.amount.toLocaleString()} ({item.percent}%)
                    </span>
                  </div>
                  <div className="w-full h-1 bg-slate-100 dark:bg-zinc-800 rounded-full">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${item.percent}%` }}
                    ></div>
                  </div>
                </div>
              ))}
              {categoryEntries.length === 0 && (
                <p className="text-slate-400 text-xs italic text-center py-6">Your ledger is entirely empty. Enter items in Wallet or Chat tabs.</p>
              )}
            </div>
          </div>

          {/* Recommended Deals For You */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-4">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">Recommended For You</h3>
              <p className="text-[10px] text-slate-400">Top stays in {destination}</p>
            </div>

            <div className="space-y-3">
              {loadingHotels && (
                <div className="text-xs text-slate-400">Loading hotel recommendations...</div>
              )}
              {!loadingHotels && recommendedHotels.length === 0 && (
                <div className="text-xs text-slate-400">No hotel recommendations yet.</div>
              )}
              {recommendedHotels.map((rec, i) => (
                <div key={i} className="flex gap-3 justify-between items-center group cursor-pointer" onClick={() => navigate("/dashboard/chat")}>
                  <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-emerald-500 font-bold text-xs">
                    HTL
                  </div>
                  <div className="flex-grow overflow-hidden text-xs">
                    <p className="font-bold text-slate-800 dark:text-zinc-200 truncate group-hover:text-emerald-500 transition-colors uppercase tracking-tight">{rec.name}</p>
                    <p className="text-[10px] text-slate-400">{rec.area}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black text-rose-500 block">${rec.price}</span>
                    <span className="text-[9px] font-bold text-amber-500 flex items-center gap-0.5 justify-end">
                      <span className="material-symbols-outlined text-[10px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                      {rec.rating}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  </div>
  );
};

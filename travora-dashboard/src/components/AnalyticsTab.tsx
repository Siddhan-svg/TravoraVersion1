import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { Expense } from "../types";
import { getUserEmail } from "../lib/user";

export const AnalyticsTab: React.FC = () => {
  const { budget, updateBudget, fetchExpensesList: triggerGlobalBudgetCheck } = useApp();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Interactive Filter States
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("All");
  const [hoveredPoint, setHoveredPoint] = useState<{ date: string; amount: number; x: number; y: number } | null>(null);
  const [viewMode, setViewMode] = useState<"daily" | "cumulative">("daily");

  const categoriesList = [
    { name: "Flight", emoji: "✈️", color: "bg-blue-500", text: "text-blue-500", stroke: "#3b82f6" },
    { name: "Lodging", emoji: "🏨", color: "bg-purple-500", text: "text-purple-500", stroke: "#a855f7" },
    { name: "Dining", emoji: "🍽️", color: "bg-amber-500", text: "text-amber-500", stroke: "#f59e0b" },
    { name: "Culture", emoji: "🏛️", color: "bg-indigo-500", text: "text-indigo-500", stroke: "#6366f1" },
    { name: "Shopping", emoji: "🛍️", color: "bg-rose-500", text: "text-rose-500", stroke: "#f43f5e" },
    { name: "Transportation", emoji: "🚕", color: "bg-teal-500", text: "text-teal-500", stroke: "#14b8a6" },
    { name: "Leisure", emoji: "🎡", color: "bg-fuchsia-500", text: "text-fuchsia-500", stroke: "#d946ef" },
    { name: "Other", emoji: "🏷️", color: "bg-emerald-500", text: "text-emerald-500", stroke: "#10b981" },
  ];

  const fetchExpensesList = async () => {
    try {
      const userEmail = getUserEmail();
      const res = await fetch(`/api/budget/expenses?email=${encodeURIComponent(userEmail)}`);
      if (res.ok) {
        const list = await res.json();
        setExpenses(list);
        triggerGlobalBudgetCheck();
      }
    } catch (e) {
      console.error("Error loading expenses for analytics:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpensesList();
  }, []);

  // Filtered Expenses
  const filteredExpenses = selectedCategoryFilter === "All" 
    ? expenses 
    : expenses.filter(e => e.category === selectedCategoryFilter);

  // Core Math Calculations
  const totalSpentAll = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalSpentFiltered = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  
  const remainingBudget = Math.max(budget - totalSpentAll, 0);
  const percentSpentAll = budget > 0 ? Math.min(Math.round((totalSpentAll / budget) * 100), 100) : 0;
  
  // Flight + Lodging (pre-booked assets)
  const prebookedSum = expenses
    .filter(e => e.category === "Flight" || e.category === "Lodging")
    .reduce((sum, e) => sum + e.amount, 0);
  const prebookedPercent = totalSpentAll > 0 ? Math.round((prebookedSum / totalSpentAll) * 100) : 0;

  // Group and compile categorical breakdowns
  const categoryTotals = categoriesList.map(cat => {
    const sum = expenses
      .filter(e => e.category === cat.name)
      .reduce((s, e) => s + e.amount, 0);
    return {
      ...cat,
      amount: sum,
      percentageOfSpent: totalSpentAll > 0 ? Math.round((sum / totalSpentAll) * 100) : 0,
      percentageOfBudget: budget > 0 ? Math.round((sum / budget) * 100) : 0,
    };
  }).sort((a, b) => b.amount - a.amount);

  // Group chronologically for line charts
  const dailyDataMap: { [date: string]: number } = {};
  filteredExpenses.forEach(e => {
    const rawDate = e.date || "2026-05-27";
    dailyDataMap[rawDate] = (dailyDataMap[rawDate] || 0) + e.amount;
  });

  const sortedDates = Object.keys(dailyDataMap).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  
  let tempCumulative = 0;
  const chronologicalPoints = sortedDates.map(date => {
    const dailyAmt = dailyDataMap[date];
    tempCumulative += dailyAmt;
    return {
      date,
      displayDate: new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      dailyAmount: dailyAmt,
      cumulativeAmount: tempCumulative,
    };
  });

  // SVG Chart Dimensions & Computations
  const svgWidth = 600;
  const svgHeight = 220;
  const paddingX = 40;
  const paddingY = 25;

  let pointsToRender: { date: string; displayDate: string; amount: number }[] = [];
  if (viewMode === "daily") {
    pointsToRender = chronologicalPoints.map(p => ({ date: p.date, displayDate: p.displayDate, amount: p.dailyAmount }));
  } else {
    pointsToRender = chronologicalPoints.map(p => ({ date: p.date, displayDate: p.displayDate, amount: p.cumulativeAmount }));
  }

  const maxVal = pointsToRender.length > 0 
    ? Math.max(...pointsToRender.map(p => p.amount), 50) 
    : 100;

  // Generate path commands for the line chart
  const coordinatePoints = pointsToRender.map((p, idx) => {
    const x = paddingX + ((svgWidth - 2 * paddingX) / Math.max(pointsToRender.length - 1, 1)) * idx;
    const y = svgHeight - paddingY - ((svgHeight - 2 * paddingY) / maxVal) * p.amount;
    return { x, y, data: p };
  });

  let linePathD = "";
  let areaPathD = "";
  if (coordinatePoints.length > 0) {
    linePathD = `M ${coordinatePoints[0].x} ${coordinatePoints[0].y} ` + 
      coordinatePoints.slice(1).map(pt => `L ${pt.x} ${pt.y}`).join(" ");
      
    areaPathD = `${linePathD} L ${coordinatePoints[coordinatePoints.length - 1].x} ${svgHeight - paddingY} L ${coordinatePoints[0].x} ${svgHeight - paddingY} Z`;
  }

  // Budget Status Diagnostic message
  const getBudgetDiagnostic = () => {
    const ratio = totalSpentAll / budget;
    if (ratio === 0) return { label: "No Spending Tracked", color: "text-slate-400 bg-slate-100 dark:bg-zinc-800", text: "Add flight, accommodation or dine logs to populate active analytical insights." };
    if (ratio < 0.6) return { label: "Highly Conserved", color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30", text: "Outstanding discipline. You are well below your margin with optimal curation buffers." };
    if (ratio <= 0.9) return { label: "Nearing Threshold", color: "text-amber-500 bg-amber-50 dark:bg-amber-950/30", text: "You've exhausted a significant portion of assets. Review optional leisure bookings closely." };
    return { label: "Budget Exceeded", color: "text-rose-500 bg-rose-50 dark:bg-rose-950/30", text: "Inflow parameters bypassed. Consider updating target limit or trimming pending expenses." };
  };

  const diagnostic = getBudgetDiagnostic();

  return (
    <div className="h-full overflow-y-auto" id="analytics-tab-viewport">
      <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in pb-24">
        
        {/* Title Header Section */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4" id="analytics-heading">
          <div>
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block mb-1">DATA ANALYSIS</span>
            <h1 className="text-3xl font-display font-black text-slate-800 dark:text-white tracking-tight">Spent Analytics</h1>
            <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">Live granular breakdowns, chronological outflow plots, and financial safety ratios.</p>
          </div>
          
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-3 shadow-sm flex items-center gap-3">
            <span className="material-symbols-outlined text-emerald-500 text-xl font-bold">payments</span>
            <div className="text-xs">
              <p className="text-slate-400 font-semibold text-[10px] uppercase">Goal Limit</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="font-extrabold text-slate-850 dark:text-zinc-100">${budget.toLocaleString()}</span>
                <span className="text-[10px] text-zinc-400">USD</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Overview Diagnostic Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6" id="analytics-overview-row">
          {/* Card 1: Outflow Ratio & Progress Circle */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-3xl shadow-sm flex items-center justify-between gap-4">
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Total Spent</span>
              <p className="text-2xl font-black text-slate-800 dark:text-white">${totalSpentAll.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
              <p className="text-[11px] text-slate-400">Consuming <strong className="text-emerald-500 font-extrabold">{percentSpentAll}%</strong> of budget limit.</p>
            </div>
            
            {/* SVG Circular Progress Ring */}
            <div className="relative w-16 h-16 shrink-0">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-100 dark:text-zinc-800"
                  strokeWidth="3.5"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className={`${percentSpentAll >= 90 ? "text-rose-500" : percentSpentAll >= 70 ? "text-amber-500" : "text-emerald-500"}`}
                  strokeWidth="3.5"
                  strokeDasharray={`${percentSpentAll}, 100`}
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-[11px] font-black font-mono text-slate-800 dark:text-zinc-200">
                {percentSpentAll}%
              </div>
            </div>
          </div>

          {/* Card 2: Buffer Availability */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-3xl shadow-sm space-y-2">
            <div className="flex justify-between items-start">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Safety Buffer</span>
              <span className="material-symbols-outlined text-teal-500 text-lg">shield_with_heart</span>
            </div>
            <p className={`text-2xl font-black ${remainingBudget > 200 ? "text-slate-800 dark:text-white" : "text-rose-500"}`}>
              ${remainingBudget.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
            <p className="text-[11px] text-slate-400">Remaining reserves secure for destination emergencies.</p>
          </div>

          {/* Card 3: Pre-booked Assets ratio */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-3xl shadow-sm space-y-2">
            <div className="flex justify-between items-start">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Pre-booked Assets</span>
              <span className="text-slate-400 text-[10px] px-1.5 py-0.5 bg-slate-50 dark:bg-zinc-800 rounded font-mono font-bold">{prebookedPercent}% list</span>
            </div>
            <p className="text-2xl font-black text-blue-500">${prebookedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            <p className="text-[11px] text-slate-400">Allocated strictly for Flight & Lodging reservations.</p>
          </div>
        </div>

        {/* Dynamic Budget Diagnostic Advisory Banner */}
        <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center gap-3.5 ${diagnostic.color} border-current/10`} id="budget-diagnostic-banner">
          <span className="material-symbols-outlined text-xl shrink-0">info</span>
          <div className="text-xs">
            <p className="font-bold flex items-center gap-2">
              Budget Diagnostic: <span className="underline">{diagnostic.label}</span>
            </p>
            <p className="text-slate-650 dark:text-zinc-300 mt-0.5">{diagnostic.text}</p>
          </div>
        </div>

        {/* Main analytical displays grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="analytics-displays-grid">
          
          {/* Left Block: Custom Chronological Flow Chart (Y-Axis scaled) */}
          <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-4 flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">Outflow Timeline Graph</h3>
                  <p className="text-[10px] text-slate-450 dark:text-zinc-500 mt-0.5">Chronologically aligned ledger events for tracking trend anomalies.</p>
                </div>
                
                {/* Selectors */}
                <div className="flex bg-slate-100 dark:bg-zinc-800 p-1 rounded-xl text-xs gap-1.5">
                  <button 
                    onClick={() => setViewMode("daily")}
                    className={`px-2.5 py-1 rounded-lg transition-colors font-bold ${viewMode === "daily" ? "bg-white dark:bg-zinc-700 text-slate-800 dark:text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                  >
                    Daily
                  </button>
                  <button 
                    onClick={() => setViewMode("cumulative")}
                    className={`px-2.5 py-1 rounded-lg transition-colors font-bold ${viewMode === "cumulative" ? "bg-white dark:bg-zinc-700 text-slate-800 dark:text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                  >
                    Cumulative
                  </button>
                </div>
              </div>

              {/* Category filters inside graph */}
              <div className="flex flex-wrap gap-1.5 mt-3.5 pb-2 border-b border-slate-100 dark:border-zinc-800/60">
                <button
                  onClick={() => setSelectedCategoryFilter("All")}
                  className={`text-[9.5px] font-bold px-2 py-1 rounded-lg transition-all border ${
                    selectedCategoryFilter === "All"
                      ? "bg-slate-900 text-white border-slate-900 dark:bg-emerald-600 dark:border-emerald-600"
                      : "bg-slate-50 text-slate-500 border-slate-200 dark:bg-zinc-800 dark:border-zinc-700 hover:border-emerald-500"
                  }`}
                >
                  🌐 Show All ({expenses.length})
                </button>
                {categoriesList.map(cat => {
                  const count = expenses.filter(e => e.category === cat.name).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={cat.name}
                      onClick={() => setSelectedCategoryFilter(cat.name)}
                      className={`text-[9.5px] font-bold px-2 py-1 rounded-lg transition-all border flex items-center gap-1 ${
                        selectedCategoryFilter === cat.name
                          ? "bg-slate-900 text-white border-slate-900 dark:bg-emerald-600 dark:border-emerald-600"
                          : "bg-slate-50 text-slate-500 border-slate-200 dark:bg-zinc-800 dark:border-zinc-700 hover:border-emerald-500"
                      }`}
                    >
                      <span>{cat.emoji}</span>
                      <span>{cat.name} ({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive SVG Display Area */}
            <div className="py-4 flex justify-center items-center relative" id="analytics-svg-space">
              {loading ? (
                <div className="h-[220px] flex items-center justify-center text-slate-400 text-xs">Loading analytics charts...</div>
              ) : pointsToRender.length === 0 ? (
                <div className="h-[220px] flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
                  <span className="material-symbols-outlined text-3xl">query_stats</span>
                  <p>No active spend matches are found for "{selectedCategoryFilter}".</p>
                </div>
              ) : (
                <div className="w-full overflow-x-auto">
                  <svg className="w-full max-w-full font-sans text-[9px] text-slate-400" viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
                    {/* Horizontal Guideline Grids */}
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                      const yPos = paddingY + (svgHeight - 2 * paddingY) * ratio;
                      const displayPrice = Math.round(maxVal - (maxVal * ratio));
                      return (
                        <g key={i}>
                          <line
                            x1={paddingX}
                            y1={yPos}
                            x2={svgWidth - paddingX}
                            y2={yPos}
                            stroke="currentColor"
                            strokeWidth="0.5"
                            strokeDasharray="3 3"
                            className="text-slate-100 dark:text-zinc-805"
                          />
                          <text x={paddingX - 6} y={yPos + 3} textAnchor="end" className="fill-slate-400 dark:fill-zinc-400 font-mono">
                            ${displayPrice}
                          </text>
                        </g>
                      );
                    })}

                    {/* Gradient under line shading */}
                    <defs>
                      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.15" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Shadings Area fill */}
                    {areaPathD && (
                      <path d={areaPathD} fill="url(#chartGradient)" />
                    )}

                    {/* Sparkline track */}
                    {linePathD && (
                      <path
                        d={linePathD}
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="stroke-emerald-500 dark:stroke-emerald-400"
                      />
                    )}

                    {/* Dots at peaks */}
                    {coordinatePoints.map((pt, idx) => (
                      <g key={idx}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={hoveredPoint?.date === pt.data.date ? "6.5" : "4.5"}
                          className={`fill-white stroke-2 cursor-pointer transition-all ${
                            hoveredPoint?.date === pt.data.date
                              ? "stroke-rose-500 fill-rose-500/10"
                              : "stroke-emerald-500 dark:stroke-emerald-400"
                          }`}
                          onMouseEnter={() => setHoveredPoint({ date: pt.data.date, amount: pt.data.amount, x: pt.x, y: pt.y })}
                          onMouseLeave={() => setHoveredPoint(null)}
                        />
                        {/* Interactive invisible larger target for easy hovering */}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="15"
                          fill="transparent"
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredPoint({ date: pt.data.date, amount: pt.data.amount, x: pt.x, y: pt.y })}
                          onMouseLeave={() => setHoveredPoint(null)}
                        />
                      </g>
                    ))}

                    {/* Chronological X Axis labels */}
                    {pointsToRender.map((p, idx) => {
                      const x = paddingX + ((svgWidth - 2 * paddingX) / Math.max(pointsToRender.length - 1, 1)) * idx;
                      // Display indices strategically to prevent overlap noise
                      const step = Math.ceil(pointsToRender.length / 5);
                      if (idx % step !== 0 && idx !== pointsToRender.length - 1) return null;
                      return (
                        <text
                          key={idx}
                          x={x}
                          y={svgHeight - 10}
                          textAnchor="middle"
                          className="fill-slate-450 dark:fill-zinc-500 font-mono font-bold"
                        >
                          {p.displayDate}
                        </text>
                      );
                    })}
                  </svg>

                  {/* Dynamic absolute float tooltip context when hovering point */}
                  {hoveredPoint && (
                    <div 
                      className="absolute bg-slate-900 text-white rounded-xl p-2.5 shadow-xl text-[10px] space-y-0.5 pointer-events-none border border-white/10"
                      style={{
                        left: `${(hoveredPoint.x / svgWidth) * 100}%`,
                        top: `${(hoveredPoint.y / svgHeight) * 100 - 32}%`,
                        transform: "translateX(-50%)",
                      }}
                    >
                      <p className="font-mono text-[8px] tracking-wide text-zinc-400 uppercase">{hoveredPoint.date}</p>
                      <p className="font-black text-emerald-400">${hoveredPoint.amount.toFixed(2)}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-400 bg-slate-50 dark:bg-zinc-800 p-3 rounded-2xl select-none">
              <span className="flex items-center gap-1 font-semibold text-slate-500">
                <span className="inline-block w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>
                Interactive Plot Node
              </span>
              <span>Hover circles to view daily totals</span>
            </div>
          </div>

          {/* Right Column: Categorized outflow ranking bar scales */}
          <div className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-5">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">Outflow Weight Rankings</h3>
              <p className="text-[10px] text-slate-450 dark:text-zinc-500 mt-0.5">Calculated proportion index of categories relative to total outflow.</p>
            </div>

            {/* Scale Bars list */}
            <div className="space-y-3.5 flex-grow" id="category-bars-container">
              {categoryTotals.map(cat => {
                const isTarget = selectedCategoryFilter === cat.name || selectedCategoryFilter === "All";
                return (
                  <div 
                    key={cat.name} 
                    onClick={() => setSelectedCategoryFilter(cat.name)}
                    className={`space-y-1 group cursor-pointer transition-all duration-150 p-2 rounded-xl ${
                      selectedCategoryFilter === cat.name ? "bg-slate-50 dark:bg-zinc-800" : "hover:bg-slate-50/50 dark:hover:bg-zinc-800/40"
                    }`}
                  >
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{cat.emoji}</span>
                        <span className="font-bold text-slate-700 dark:text-zinc-200 group-hover:text-emerald-500 transition-colors">{cat.name}</span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[10px]">
                        <span className="text-slate-400">{cat.percentageOfSpent}% spent</span>
                        <span className="font-extrabold text-slate-800 dark:text-zinc-200">${cat.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>

                    {/* Bar background container */}
                    <div className="w-full h-2 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden relative">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${cat.color} ${isTarget ? "opacity-100" : "opacity-30"}`}
                        style={{ width: `${Math.max(cat.percentageOfSpent, cat.amount > 0 ? 3 : 0)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Micro stats diagnostics box */}
            <div className="p-3.5 bg-slate-50 dark:bg-zinc-800 rounded-2xl text-[10px] text-slate-500 dark:text-zinc-400 space-y-2 font-medium">
              <span className="uppercase text-[8.5px] font-black tracking-wider text-slate-400 block pb-1 border-b border-slate-100 dark:border-zinc-700/60 flex justify-between">
                <span>Diagnostic Metrics</span>
                <span className="text-emerald-500 font-extrabold font-mono">EST: {new Date().toLocaleDateString()}</span>
              </span>
              <div className="flex justify-between">
                <span>Tracking Logs Filed:</span>
                <span className="font-bold text-slate-700 dark:text-zinc-250 font-mono">{expenses.length} logs</span>
              </div>
              <div className="flex justify-between">
                <span>Maximum Outflow Point:</span>
                <span className="font-bold text-slate-705 dark:text-zinc-250 font-mono">
                  ${expenses.length > 0 ? Math.max(...expenses.map(e => e.amount)).toLocaleString() : "0.00"}
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

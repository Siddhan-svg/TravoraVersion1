import React, { useState } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import { AuthPage } from "./components/AuthPage";
import { OnboardingFlow } from "./components/OnboardingFlow";
import { DesktopSidebar } from "./components/DesktopSidebar";
import { MobileTabBar } from "./components/MobileTabBar";

// Tabs
import { ChatTab } from "./components/ChatTab";
import { DashboardTab } from "./components/DashboardTab";
import { WalletTab } from "./components/WalletTab";
import { ExploreTab } from "./components/ExploreTab";
import { ProfileTab } from "./components/ProfileTab";
import { AnalyticsTab } from "./components/AnalyticsTab";

const AppContent: React.FC = () => {
  const { currentPath, accessToken, user, theme, toggleTheme, budget, expenses, budgetAlertActive, setBudgetAlertActive, navigate } = useApp();
  const [showNotifications, setShowNotifications] = useState(false);

  // Auth Guard redirections handled reactively in AppProvider context
  if (!accessToken) {
    window.location.href = "http://localhost:3000/auth";
    return null;
  }

  if (currentPath === "/onboarding") {
    return <OnboardingFlow />;
  }

  // Render the current active tab component
  const renderActiveTab = () => {
    switch (currentPath) {
      case "/dashboard/home":
        return <DashboardTab />;
      case "/dashboard/wallet":
        return <WalletTab />;
      case "/dashboard/explore":
        return <ExploreTab />;
      case "/dashboard/profile":
        return <ProfileTab />;
      case "/dashboard/analytics":
        return <AnalyticsTab />;
      case "/dashboard/chat":
      case "/dashboard":
      default:
        return <ChatTab />;
    }
  };

  const currentPathLabel = () => {
    switch (currentPath) {
      case "/dashboard/home":
        return "Dashboard Overview";
      case "/dashboard/wallet":
        return "Budget Ledger / Wallet";
      case "/dashboard/explore":
        return "Global Destination Explorer";
      case "/dashboard/profile":
        return "Intelligence Preferences";
      case "/dashboard/analytics":
        return "Spent Analytics";
      case "/dashboard/chat":
      default:
        return "Travora Curation Agent";
    }
  };

  return (
    <div className="h-screen h-[100dvh] flex overflow-hidden bg-slate-50 dark:bg-zinc-950 transition-colors duration-200">
      
      {/* DESKTOP SIDEBAR FIXED (80px wide) */}
      <DesktopSidebar />

      {/* MAIN CONTAINER WORKSPACE */}
      <div className="lg:pl-20 flex-grow flex flex-col h-screen h-[100dvh] overflow-hidden relative pb-16 lg:pb-0">
        
        {/* DESKTOP TOP BAR (Only visible on desktop/tablet) */}
        <header className="hidden lg:flex items-center justify-between h-16 px-8 bg-white dark:bg-zinc-950 transition-colors shrink-0 shadow-[0_1px_4px_rgba(0,0,0,0.015)]">
          <div className="flex items-center gap-1.5">
            <span className="text-emerald-500 font-bold block text-sm">Dashboard</span>
            <span className="text-slate-400">/</span>
            <span className="font-extrabold text-slate-800 dark:text-zinc-100 text-sm">
              {currentPathLabel()}
            </span>
          </div>

          <div className="flex items-center gap-5">
            
            {/* Dark mode inline toggle */}
            <button
              onClick={toggleTheme}
              className="p-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-400 dark:text-zinc-500 rounded-lg transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
            </button>

            {/* Notification alert bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-400 dark:text-zinc-400 rounded-lg transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">notifications</span>
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500"></span>
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-9 bg-white dark:bg-zinc-900 border border-slate-205 dark:border-zinc-800 rounded-2xl p-4 shadow-xl z-50 text-xs w-64 space-y-2">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-zinc-800">
                    <span className="font-bold text-slate-800 dark:text-white">Advisory Notifications</span>
                    <button onClick={() => setShowNotifications(false)} className="text-slate-350 hover:text-emerald-500">Dismiss</button>
                  </div>
                  <div className="space-y-1 bg-slate-50 dark:bg-zinc-800 p-2 rounded-xl">
                    <p className="font-bold text-slate-700 dark:text-zinc-300">• Flight booked successfully</p>
                    <p className="text-[10px] text-slate-400">Aegean AirlinesATH to JTR logged.</p>
                  </div>
                  <div className="space-y-1 bg-slate-50 dark:bg-zinc-800 p-2 rounded-xl">
                    <p className="font-bold text-slate-700 dark:text-zinc-300">• Budget advisories optimal</p>
                    <p className="text-[10px] text-slate-400">72% of Summer Cyclades target used.</p>
                  </div>
                </div>
              )}
            </div>

            <div className="h-6 w-px bg-slate-200 dark:bg-zinc-800"></div>

            {/* Tiny User summary avatar */}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-xs uppercase">
                {user?.name ? user.name[0] : "R"}
              </div>
              <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">{user?.name}</span>
            </div>
          </div>
        </header>

        {/* Automated Budget Threshold Utilization Banner */}
        {budgetAlertActive && (
          <div className="mx-6 mt-4 p-4 pr-12 bg-rose-500/10 dark:bg-rose-500/5 border border-rose-500/30 text-rose-800 dark:text-rose-300 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative animate-fade-in z-40">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-rose-600 dark:text-rose-400 mt-0.5 animate-pulse text-[20px]">warning</span>
              <div>
                <h4 className="font-bold text-xs">90% Budget Limit Warning</h4>
                <p className="text-[10px] text-rose-700/85 dark:text-rose-300/85 mt-0.5 md:max-w-xl">
                  Your current travel transactions have reached <strong className="font-bold text-rose-600 dark:text-rose-400">{Math.round((expenses.reduce((s, e) => s + e.amount, 0) / budget) * 100)}%</strong> limit authorization (${expenses.reduce((s, e) => s + e.amount, 0).toLocaleString(undefined, { maximumFractionDigits: 1 })} spent of ${budget.toLocaleString()} allocated). Please review or adjust upcoming leisure bookings.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => navigate("/dashboard/wallet")}
                className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-bold rounded-lg transition-transform active:scale-95 cursor-pointer shadow-sm"
              >
                Sync Limits
              </button>
              <button
                onClick={() => setBudgetAlertActive(false)}
                className="px-2.5 py-1.5 border border-rose-400/30 hover:bg-rose-500/10 text-[10px] rounded-lg cursor-pointer"
              >
                Dismiss Advisory
              </button>
            </div>
          </div>
        )}

        {/* DYNAMIC VIEW PAGE WORKSPACE */}
        <main className="flex-grow overflow-hidden relative">
          {renderActiveTab()}
        </main>

        {/* MOBILE BOTTOM TAB BAR (Only visible on mobile screens) */}
        <MobileTabBar />
      </div>

    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

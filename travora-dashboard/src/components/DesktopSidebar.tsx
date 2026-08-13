import React from "react";
import { useApp } from "../context/AppContext";

export const DesktopSidebar: React.FC = () => {
  const { currentPath, navigate, logout, theme, toggleTheme } = useApp();

  const handleNav = (tabPath: string) => {
    navigate(tabPath);
  };

  const isChatActive = currentPath === "/dashboard/chat" || currentPath === "/dashboard" || currentPath === "";
  const isDashboardActive = currentPath === "/dashboard/home";
  const isWalletActive = currentPath === "/dashboard/wallet";
  const isExploreActive = currentPath === "/dashboard/explore";
  const isProfileActive = currentPath === "/dashboard/profile";
  const isAnalyticsActive = currentPath === "/dashboard/analytics";

  return (
    <aside className="fixed hidden lg:flex flex-col justify-between h-screen w-20 left-0 top-0 bg-white dark:bg-zinc-950 py-6 items-center z-50 transition-colors duration-200 shadow-[2px_0_12px_rgba(0,0,0,0.015)] dark:shadow-[2px_0_12px_rgba(0,0,0,0.15)]">
      {/* TOP SECTION: LOGO & SEPARATOR */}
      <div className="flex flex-col items-center w-full">
        {/* Brand Logo - Dark Circle with Cyclone icon */}
        <button
          onClick={() => navigate("/dashboard/home")}
          className="w-11 h-11 rounded-full bg-slate-900 dark:bg-zinc-800 flex items-center justify-center text-white shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer"
          title="Travora Portal"
        >
          <span className="material-symbols-outlined text-[20px] font-bold">cyclone</span>
        </button>

        {/* Thin horizontal line separator - made extremely soft */}
        <div className="w-8 h-[1px] bg-slate-100 dark:bg-zinc-900 my-5"></div>

        {/* MAIN NAVIGATION BUTTONS */}
        <div className="flex flex-col gap-4 w-full items-center">
          
          {/* 1. Purple AI Chat Balloon */}
          <button
            onClick={() => handleNav("/dashboard/chat")}
            className="group relative flex items-center justify-center w-12 h-12 rounded-2xl cursor-pointer transition-all"
            title="Travora Curation AI"
          >
            <div
              className={`w-11 h-11 rounded-2xl flex flex-col items-center justify-center transition-all ${
                isChatActive
                  ? "bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 shadow-inner border border-purple-200/50 dark:border-purple-800/30 font-black"
                  : "bg-transparent text-slate-400 dark:text-zinc-500 hover:bg-slate-50 dark:hover:bg-zinc-900 hover:text-slate-700 dark:hover:text-zinc-300"
              }`}
            >
              <span className="material-symbols-outlined text-[17px] leading-tight">forum</span>
              <span className="text-[7.5px] leading-none font-extrabold tracking-tighter uppercase -mt-0.5">AI</span>
            </div>
            {/* Tooltip */}
            <span className="absolute left-16 bg-slate-800 text-white text-[10px] px-2 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
              AI Chat
            </span>
          </button>

          {/* 2. Global Destination Explorer / Search */}
          <button
            onClick={() => handleNav("/dashboard/explore")}
            className="group relative flex items-center justify-center w-12 h-12 rounded-xl cursor-pointer"
            title="Explore Global Destinations"
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                isExploreActive
                  ? "bg-slate-100 dark:bg-zinc-800 text-slate-850 dark:text-zinc-100 shadow-sm font-bold"
                  : "text-slate-400 dark:text-zinc-500 hover:bg-slate-50 dark:hover:bg-zinc-900 hover:text-slate-700 dark:hover:text-zinc-300"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: isExploreActive ? "'FILL' 1" : "'FILL' 0" }}>search</span>
            </div>
            <span className="absolute left-16 bg-slate-800 text-white text-[10px] px-2 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
              Explore
            </span>
          </button>

          {/* 3. Dashboard Trips Planner / Calendar */}
          <button
            onClick={() => handleNav("/dashboard/home")}
            className="group relative flex items-center justify-center w-12 h-12 rounded-xl cursor-pointer"
            title="Travel Dashboard"
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                isDashboardActive
                  ? "bg-slate-100 dark:bg-zinc-800 text-slate-850 dark:text-zinc-100 shadow-sm font-bold"
                  : "text-slate-400 dark:text-zinc-500 hover:bg-slate-50 dark:hover:bg-zinc-900 hover:text-slate-700 dark:hover:text-zinc-300"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: isDashboardActive ? "'FILL' 1" : "'FILL' 0" }}>space_dashboard</span>
            </div>
            <span className="absolute left-16 bg-slate-800 text-white text-[10px] px-2 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
              Planner
            </span>
          </button>

          {/* 4. Wallet Ledger / Map visualizer representation */}
          <button
            onClick={() => handleNav("/dashboard/wallet")}
            className="group relative flex items-center justify-center w-12 h-12 rounded-xl cursor-pointer"
            title="Finance Wallet"
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                isWalletActive
                  ? "bg-slate-100 dark:bg-zinc-800 text-slate-850 dark:text-zinc-100 shadow-sm font-bold"
                  : "text-slate-400 dark:text-zinc-500 hover:bg-slate-50 dark:hover:bg-zinc-900 hover:text-slate-700 dark:hover:text-zinc-300"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: isWalletActive ? "'FILL' 1" : "'FILL' 0" }}>account_balance_wallet</span>
            </div>
            <span className="absolute left-16 bg-slate-800 text-white text-[10px] px-2 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
              Wallet Ledger
            </span>
          </button>

          {/* 5. Lifestyle Preferences / Heart Likes */}
          <button
            onClick={() => handleNav("/dashboard/profile")}
            className="group relative flex items-center justify-center w-12 h-12 rounded-xl cursor-pointer"
            title="AI Profile Preferences"
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                isProfileActive
                  ? "bg-slate-100 dark:bg-zinc-800 text-slate-850 dark:text-zinc-100 shadow-sm font-bold"
                  : "text-slate-400 dark:text-zinc-500 hover:bg-slate-50 dark:hover:bg-zinc-900 hover:text-slate-700 dark:hover:text-zinc-300"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: isProfileActive ? "'FILL' 1" : "'FILL' 0" }}>favorite</span>
            </div>
            <span className="absolute left-16 bg-slate-800 text-white text-[10px] px-2 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
              Preferences
            </span>
          </button>
        </div>
      </div>

      {/* BOTTOM SECTION: AUX CONTROLS & AVATAR */}
      <div className="flex flex-col items-center w-full gap-4">
        {/* Aux line-art news feed or Analytics button */}
        <button
          onClick={() => handleNav("/dashboard/analytics")}
          className={`group relative w-10 h-10 flex items-center justify-center rounded-xl cursor-pointer transition-colors ${
            isAnalyticsActive
              ? "bg-slate-100 dark:bg-zinc-800 text-slate-850 dark:text-zinc-105 font-bold shadow-sm"
              : "text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-350"
          }`}
        >
          <span className="material-symbols-outlined text-[19px]" style={{ fontVariationSettings: isAnalyticsActive ? "'FILL' 1" : "'FILL' 0" }}>bar_chart</span>
          <span className="absolute left-16 bg-slate-800 text-white text-[10px] px-2 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
            Analytics
          </span>
        </button>

        {/* Theme dynamic toggle light/dark switch */}
        <button
          onClick={toggleTheme}
          className="group relative text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300 w-10 h-10 flex items-center justify-center rounded-xl cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-[19px]">
            {theme === "dark" ? "light_mode" : "dark_mode"}
          </span>
          <span className="absolute left-16 bg-slate-800 text-white text-[10px] px-2 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </span>
        </button>

        {/* Quick logout button */}
        <button
          onClick={logout}
          className="group relative text-slate-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-rose-400 w-10 h-10 flex items-center justify-center rounded-xl cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-[19px]">logout</span>
          <span className="absolute left-16 bg-slate-800 text-white text-[10px] px-2 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
            Logout
          </span>
        </button>

        {/* Thin divider before avatar - made extremely soft */}
        <div className="w-8 h-[1px] bg-slate-50 dark:bg-zinc-900 my-1"></div>

        {/* Warm Smiling Bearded Traveler portrait headshot avatar */}
        <button
          onClick={() => navigate("/dashboard/profile")}
          className="w-[42px] h-[42px] rounded-full overflow-hidden border border-slate-50 dark:border-zinc-900 hover:border-emerald-500 transition-colors shadow-sm cursor-pointer"
          title="Your Preferences Profile"
        >
          <img
            src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=256&auto=format&fit=crop"
            alt="Ronald"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-105"
          />
        </button>
      </div>
    </aside>
  );
};


import React from "react";
import { useApp } from "../context/AppContext";

export const MobileTabBar: React.FC = () => {
  const { currentPath, navigate } = useApp();

  const navItems = [
    { label: "Chat", icon: "chat", path: "/dashboard/chat" },
    { label: "Home", icon: "space_dashboard", path: "/dashboard/home" },
    { label: "Wallet", icon: "account_balance_wallet", path: "/dashboard/wallet" },
    { label: "Explore", icon: "explore", path: "/dashboard/explore" },
    { label: "Analytics", icon: "bar_chart", path: "/dashboard/analytics" },
    { label: "Profile", icon: "person", path: "/dashboard/profile" },
  ];

  return (
    <nav className="fixed lg:hidden bottom-0 left-0 right-0 h-16 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md flex items-center justify-around z-50 px-4 transition-colors duration-200 shadow-[0_-2px_12px_rgba(0,0,0,0.02)] dark:shadow-[0_-2px_12px_rgba(0,0,0,0.15)]">
      {navItems.map((item) => {
        const isActive = currentPath === item.path || (item.path === "/dashboard/chat" && currentPath === "/dashboard");
        return (
          <button
            key={item.label}
            onClick={() => navigate(item.path)}
            className={`flex flex-col items-center gap-0.5 ${
              isActive ? "text-emerald-500 font-bold" : "text-slate-400 dark:text-zinc-500"
            }`}
          >
            <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>
              {item.icon}
            </span>
            <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

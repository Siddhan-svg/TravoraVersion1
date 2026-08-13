import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { Expense } from "../types";
import { getExpenses } from "../lib/api";
import { buildScopedKey, getUserEmail } from "../lib/user";

interface User {
  name: string;
  email: string;
}

interface AppContextType {
  currentPath: string;
  navigate: (path: string) => void;
  accessToken: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  user: User | null;
  budget: number;
  updateBudget: (val: number) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  expenses: Expense[];
  fetchExpensesList: () => Promise<Expense[]>;
  budgetAlertActive: boolean;
  setBudgetAlertActive: (val: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const params = new URLSearchParams(window.location.search);
  const urlToken = params.get("token");
  const urlUser = params.get("user");
  if (urlToken) {
    const previousUserEmail = localStorage.getItem("travora_user_email") || localStorage.getItem("user_email");
    localStorage.setItem("access_token", urlToken);
    if (urlUser) {
      const parsedUser = JSON.parse(decodeURIComponent(urlUser));
      const parsedEmail = parsedUser.email || "default";

      if (previousUserEmail && previousUserEmail !== parsedEmail) {
        sessionStorage.removeItem(buildScopedKey("travora_budget_notified_90", previousUserEmail));
      }

      localStorage.setItem("travora_user", JSON.stringify(parsedUser));
      localStorage.setItem("user_email", parsedUser.email);
      localStorage.setItem("travora_user_email", parsedUser.email);

      const legacyBudget = localStorage.getItem("travora_budget");
      const budgetKey = buildScopedKey("travora_budget", parsedEmail);
      if (legacyBudget && !localStorage.getItem(budgetKey)) {
        localStorage.setItem(budgetKey, legacyBudget);
        localStorage.removeItem("travora_budget");
      }

      const legacyOnboarding = localStorage.getItem("travora_onboarding");
      const onboardingKey = buildScopedKey("travora_onboarding", parsedEmail);
      if (legacyOnboarding && !localStorage.getItem(onboardingKey)) {
        localStorage.setItem(onboardingKey, legacyOnboarding);
        localStorage.removeItem("travora_onboarding");
      }
    }
    window.history.replaceState({}, "", window.location.pathname);
  }

  if (!localStorage.getItem("user_email")) {
    const storedUser = localStorage.getItem("travora_user");
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser) as User;
        if (parsedUser?.email) {
          localStorage.setItem("user_email", parsedUser.email);
          localStorage.setItem("travora_user_email", parsedUser.email);
        }
      } catch {
        localStorage.removeItem("travora_user");
      }
    }
  }

  // Simple state-based router with full browser history backing
  const [currentPath, setCurrentPath] = useState<string>(() => {
    const path = window.location.pathname;
    if (path === "/" || path === "") return "/dashboard/chat";
    return path; // keeps /onboarding, /dashboard/chat etc as-is
  });

  const [accessToken, setAccessToken] = useState<string | null>(() => {
    return localStorage.getItem("access_token");
  });

  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem("travora_user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [budget, setBudgetState] = useState<number>(() => {
    const email = getUserEmail();
    const stored = localStorage.getItem(buildScopedKey("travora_budget", email));
    return parseInt(stored || "2000", 10);
  });

  const [theme, setThemeState] = useState<"light" | "dark">(() => {
    return (localStorage.getItem("travora_theme") as "light" | "dark") || "light";
  });

  // Keep track of back/forward button clicks
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Set the root HTML class for light/dark theme on mount & change
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.add("light");
      root.classList.remove("dark");
    }
    localStorage.setItem("travora_theme", theme);
  }, [theme]);

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgetAlertActive, setBudgetAlertActive] = useState<boolean>(false);

  // Budget status checking & Alerting
  const checkBudgetAndAlert = useCallback((expensesList: Expense[], budgetLimit: number) => {
    if (budgetLimit <= 0) return;
    const totalSpent = expensesList.reduce((sum, e) => sum + e.amount, 0);
    const ratio = totalSpent / budgetLimit;

    if (ratio >= 0.9) {
      // Determine if they already bypassed 90% in this session to prevent duplicate alerts
      const email = getUserEmail();
      const notifyKey = buildScopedKey("travora_budget_notified_90", email);
      const alreadyNotified = sessionStorage.getItem(notifyKey);
      if (!alreadyNotified) {
        sessionStorage.setItem(notifyKey, "true");
        setBudgetAlertActive(true);

        // Native Browser alert (deferred slightly so it doesn't block the React paint thread)
        setTimeout(() => {
          alert(`⚠️ Travora Budget Warning!\n\nYou have consumed ${(ratio * 100).toFixed(0)}% of your available budget ($${totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2 })} of $${budgetLimit.toLocaleString()}).\n\nPlease manage additional bookings cautiously.`);
        }, 300);

        // Standard HTML5 OS Notification
        if ("Notification" in window) {
          if (Notification.permission === "granted") {
            try {
              new Notification("Travora Budget Alert", {
                body: `You have exhausted ${(ratio * 100).toFixed(0)}% of your available budget limit! ($${totalSpent.toLocaleString()} spent)`,
                tag: "travora_budget_90",
              });
            } catch (err) {
              console.warn("Notification construct error", err);
            }
          } else if (Notification.permission !== "denied") {
            Notification.requestPermission().then(permission => {
              if (permission === "granted") {
                try {
                  new Notification("Travora Budget Alert", {
                    body: `You have exhausted ${(ratio * 100).toFixed(0)}% of your available budget limit! ($${totalSpent.toLocaleString()} spent)`,
                    tag: "travora_budget_90",
                  });
                } catch (err) {
                  console.warn("Notification construct error", err);
                }
              }
            });
          }
        }
      }
    } else {
      // If budgets are reset/extended or an expense is deleted, reset the notification trigger
      const email = getUserEmail();
      sessionStorage.removeItem(buildScopedKey("travora_budget_notified_90", email));
      setBudgetAlertActive(false);
    }
  }, []);

  const fetchExpensesList = useCallback(async () => {
    try {
      const list = await getExpenses();
      setExpenses(list);
      checkBudgetAndAlert(list, budget);
      return list;
    } catch (e) {
      console.error("Error fetching expenses in context:", e);
    }
    return [];
  }, [budget, checkBudgetAndAlert]);

  // Handle auto-monitoring of budget data periodically
  useEffect(() => {
    if (accessToken) {
      fetchExpensesList();
      
      const interval = setInterval(() => {
        fetchExpensesList();
      }, 7000);
      
      return () => clearInterval(interval);
    }
  }, [accessToken, budget, fetchExpensesList, currentPath]);

  useEffect(() => {
    if (!accessToken) return;
    const email = getUserEmail();
    const hasBudget = localStorage.getItem(buildScopedKey("travora_budget", email));
    if (!hasBudget && currentPath !== "/onboarding") {
      navigate("/onboarding");
    }
  }, [accessToken, currentPath]);

  // Auth Protection Guider
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token && currentPath !== "/onboarding") {
      window.location.href = "http://localhost:3000/auth";
    }
  }, [currentPath]);

  const navigate = (path: string) => {
    window.history.pushState(null, "", path);
    setCurrentPath(path);
  };

  const login = (token: string, userData: User) => {
    localStorage.setItem("access_token", token);
    localStorage.setItem("travora_user", JSON.stringify(userData));
    localStorage.setItem("user_email", userData.email);
    localStorage.setItem("travora_user_email", userData.email);
    setAccessToken(token);
    setUser(userData);
    
    // Redirect to onboarding if they haven't set a budget yet or are new
    const hasBudget = localStorage.getItem(buildScopedKey("travora_budget", userData.email));
    if (!hasBudget) {
      navigate("/onboarding");
    } else {
      navigate("/dashboard/chat");
    }
  };

  const logout = () => {
    const email = getUserEmail();
    localStorage.removeItem("access_token");
    localStorage.removeItem("travora_user");
    localStorage.removeItem("user_email");
    localStorage.removeItem("travora_user_email");
    localStorage.removeItem("travora_budget");
    localStorage.removeItem("travora_onboarding");
    localStorage.removeItem("travora_chat_sessions");
    localStorage.removeItem("travora_auto_prompt");
    localStorage.removeItem("travora_active_session");
    sessionStorage.removeItem(buildScopedKey("travora_budget_notified_90", email));
    setAccessToken(null);
    setUser(null);
    navigate("/auth");
  };

  const updateBudget = (val: number) => {
    const email = getUserEmail();
    localStorage.setItem(buildScopedKey("travora_budget", email), String(val));
    setBudgetState(val);
  };

  const toggleTheme = () => {
    setThemeState((prev) => (prev === "light" ? "dark" : "light"));
  };

  return (
    <AppContext.Provider
      value={{
        currentPath,
        navigate,
        accessToken,
        login,
        logout,
        user,
        budget,
        updateBudget,
        theme,
        toggleTheme,
        expenses,
        fetchExpensesList,
        budgetAlertActive,
        setBudgetAlertActive,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};

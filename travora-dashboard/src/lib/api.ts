import { getUserEmail } from "./user";

const BACKEND = "http://localhost:3001/api";

function authHeaders() {
  const token = localStorage.getItem("access_token");
  return {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`,
    "X-User-Email": getUserEmail(),
  };
}

// Expenses
export async function getExpenses() {
  const res = await fetch(`${BACKEND}/budget/expenses`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  // Map FastAPI fields → dashboard fields
  return Array.isArray(data) ? data.map((e: any) => ({
    id: e.id || String(Math.random()),
    date: e.spent_at?.split("T")[0] || e.date || "",
    category: e.category || "Other",
    emoji: categoryEmoji(e.category),
    description: e.description || "",
    amount: e.amount_usd || e.amount || 0,
    currency: e.currency || "USD",
  })) : [];
}

export async function logExpense(payload: {
  category: string;
  emoji: string;
  description: string;
  amount: number;
  currency: string;
  date: string;
}) {
  const res = await fetch(`${BACKEND}/budget/log`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      category: payload.category,
      amount_usd: payload.amount,
      description: payload.description,
      currency: payload.currency,
    }),
  });
  return res.json();
}

export async function getBudgetSummary(budget: number) {
  const res = await fetch(`${BACKEND}/budget/summary?budget=${budget}`, {
    headers: authHeaders(),
  });
  return res.json();
}

export async function exportCSV() {
  const token = localStorage.getItem("access_token");
  const anchor = document.createElement("a");
  anchor.href = `${BACKEND}/budget/export/csv`;
  // Can't pass auth header via anchor — fetch and blob instead
  const res = await fetch(`${BACKEND}/budget/export/csv`, {
    headers: { "Authorization": `Bearer ${token}` },
  });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "travora_expenses.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export async function getMemories() {
  const res = await fetch(`${BACKEND}/memory/profile`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  return data.memories || [];
}

export async function getCalendarStatus() {
  const res = await fetch(`${BACKEND}/calendar/status`, {
    headers: authHeaders(),
  });
  return res.json();
}

export async function connectCalendar() {
  const res = await fetch(`${BACKEND}/calendar/connect`, {
    headers: authHeaders(),
  });
  return res.json();
}

// Helper — map category name to emoji
function categoryEmoji(category: string): string {
  const map: Record<string, string> = {
    flight: "✈️",
    transportation: "🚕",
    lodging: "🏨",
    hotel: "🏨",
    dining: "🍽️",
    food: "🍜",
    culture: "🏛️",
    shopping: "🛍️",
    leisure: "🎡",
    other: "🏷️",
  };
  return map[category?.toLowerCase()] || "🏷️";
}
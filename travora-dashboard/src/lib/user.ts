export function getUserEmail(): string {
  const stored = localStorage.getItem("user_email") || localStorage.getItem("travora_user_email");
  return stored && stored.trim() ? stored : "default";
}

export function buildScopedKey(base: string, email?: string): string {
  const safeEmail = (email || getUserEmail()).replace(/\s+/g, "_");
  return `${base}_${safeEmail}`;
}

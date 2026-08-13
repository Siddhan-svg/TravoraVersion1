import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { buildScopedKey, getUserEmail } from "../lib/user";

export const OnboardingFlow: React.FC = () => {
  const { navigate, updateBudget, user } = useApp();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Flow State questions
  const [dreamDestination, setDreamDestination] = useState("Taormina, Sicily");
  const [duration, setDuration] = useState("10 Days");
  const [persona, setPersona] = useState("Mid-range");
  const [interests, setInterests] = useState<string[]>(["Culture & Food", "Tropical"]);
  const [allergies, setAllergies] = useState("Allergic to shellfish");
  const [tempBudget, setTempBudget] = useState("4250");
  const [seatPref, setSeatPref] = useState("Window Seat");

  const toggleInterest = (interest: string) => {
    if (interests.includes(interest)) {
      setInterests(interests.filter((i) => i !== interest));
    } else {
      setInterests([...interests, interest]);
    }
  };

  const handleNext = () => {
    if (step < 7) {
      setStep(step + 1);
    } else {
      completeOnboarding();
    }
  };

  const handlePrev = () => {
    if (step > 1) setStep(step - 1);
  };

  const completeOnboarding = async () => {
    setSaving(true);
    setError(null);
    const userEmail = getUserEmail();
    try {
      const parsedBudget = Number.parseInt(tempBudget || "2000", 10);
      const budgetNum = Number.isFinite(parsedBudget) && parsedBudget > 0 ? parsedBudget : 2000;
      updateBudget(budgetNum);

      // Save memories scoped to user
      const memoryPayloads = [
        { category: "Flight", fact: `Prefers ${seatPref}`, email: userEmail },
        { category: "Travel Style", fact: `${persona} traveler`, email: userEmail },
        { category: "Interests", fact: interests.join(", "), email: userEmail },
        { category: "Budget", fact: `Budget: $${budgetNum}`, email: userEmail },
      ];
      if (allergies) {
        memoryPayloads.push({ category: "Dietary", fact: allergies, email: userEmail });
      }

      for (const payload of memoryPayloads) {
        const response = await fetch("/api/memory/add", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error(`Failed to save ${payload.category.toLowerCase()} preference`);
        }
      }

      // Save onboarding answers to localStorage for chat to use
      localStorage.setItem(buildScopedKey("travora_onboarding", userEmail), JSON.stringify({
        dreamDestination,
        duration,
        persona,
        interests,
        allergies,
        budget: budgetNum,
        seatPref,
      }));

      // Auto-generate first itinerary chat message
      const autoPrompt = `Plan a complete ${duration} trip to ${dreamDestination} for a ${persona.toLowerCase()} traveler. 
      I'm interested in: ${interests.join(", ")}. 
      My total budget is $${budgetNum}.
      ${allergies ? `Dietary note: ${allergies}.` : ""}
      Please suggest flights, hotels, and a day-by-day itinerary.`;

      // Create first chat session with the auto prompt
      const sessionId = "session_" + Date.now();
      const newSession = {
        id: sessionId,
        title: `${dreamDestination} · ${duration}`,
        timestamp: "Just Now",
        messages: [],
      };
      localStorage.setItem(buildScopedKey("travora_chat_sessions", userEmail), JSON.stringify([newSession]));
      localStorage.setItem(buildScopedKey("travora_auto_prompt", userEmail), autoPrompt);
      localStorage.setItem(buildScopedKey("travora_active_session", userEmail), sessionId);

      setSaving(false);
      navigate("/dashboard/chat");
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Unable to finish onboarding right now.");
    } finally {
      setSaving(false);
    }
  };

  const stepsTitle = [
    "Dream Destination",
    "Ideal Trip Duration",
    "Travel Style & Persona",
    "Core Passions & Activities",
    "Dietary Preferences & Seat Selection",
    "Set Monthly Budget",
    "Ready to Flight",
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex flex-col items-center justify-center p-6 transition-colors duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        {/* Subtle decorative background gradient */}
        <div className="absolute right-0 top-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

        {/* Top Header info */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">
              Guided Setup
            </span>
            <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 mt-1">
              Onboarding
            </h1>
          </div>
          <div className="text-xs font-semibold text-slate-400 dark:text-zinc-500">
            Step {step} of 7
          </div>
        </div>

        {/* Progress Bar indicator */}
        <div className="w-full h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full mb-8 overflow-hidden">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-300"
            style={{ width: `${(step / 7) * 100}%` }}
          ></div>
        </div>

        {/* Dynamic Step Content Workspace */}
        <div className="min-h-[220px] mb-8">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2">
            {stepsTitle[step - 1]}
          </h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mb-6">
            Help Travora tailor recommendations specific to you, {user?.name || "Ronald"}.
          </p>

          {step === 1 && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Destination Target
              </label>
              <input
                type="text"
                value={dreamDestination}
                onChange={(e) => setDreamDestination(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-zinc-800 border-none rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder="e.g. Taormina, Sicily or SFO to Patagonia"
              />
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-2 gap-3">
              {["5 Days", "10 Days", "2 Weeks", "Month+"].map((d) => (
                <button
                  key={d}
                  onClick={() => setDuration(d)}
                  className={`p-4 rounded-xl border text-left flex items-center justify-between transition-all ${
                    duration === d
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 font-bold"
                      : "border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800/50"
                  }`}
                >
                  <span>{d}</span>
                  {duration === d && <span className="material-symbols-outlined text-sm">check_circle</span>}
                </button>
              ))}
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-1 gap-2">
              {[
                { tag: "Solo travel", desc: "For exploring the world on your own schedule" },
                { tag: "Luxury", desc: "Top-tier premium flights, boutique hotels & wellness resorts" },
                { tag: "Mid-range", desc: "Balanced premium convenience with high value parameters" },
                { tag: "Budget", desc: "Economic & backpacking friendly deals" },
              ].map(({ tag, desc }) => (
                <button
                  key={tag}
                  onClick={() => setPersona(tag)}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    persona === tag
                      ? "border-emerald-500 bg-emerald-500/5 text-emerald-600 font-bold"
                      : "border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800/50"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-sm">{tag}</span>
                    {persona === tag && <span className="material-symbols-outlined text-emerald-500 text-sm">check_circle</span>}
                  </div>
                  <p className="text-xs font-normal text-slate-400 mt-1">{desc}</p>
                </button>
              ))}
            </div>
          )}

          {step === 4 && (
            <div className="grid grid-cols-2 gap-2">
              {["Culture & Food", "Adventure", "Tropical", "Eco-friendly", "Cruises", "Art & Theatre"].map((i) => {
                const active = interests.includes(i);
                return (
                  <button
                    key={i}
                    onClick={() => toggleInterest(i)}
                    className={`p-3 rounded-full border text-center transition-all text-xs font-semibold ${
                      active
                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-600"
                        : "border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    {i}
                  </button>
                );
              })}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Food Allergen Warnings
                </label>
                <input
                  type="text"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-zinc-800 border-none rounded-xl text-slate-800 dark:text-white"
                  placeholder="e.g. None or Allergic to shellfish"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Flight Seating Choice
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {["Window Seat", "Aisle Seat"].map((seat) => (
                    <button
                      key={seat}
                      onClick={() => setSeatPref(seat)}
                      className={`p-3 rounded-xl border text-sm text-center ${
                        seatPref === seat
                          ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 font-bold"
                          : "border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400"
                      }`}
                    >
                      {seat}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Average Travel Budget allocation
              </label>
              <div className="relative mt-2">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">$</span>
                <input
                  type="number"
                  value={tempBudget}
                  onChange={(e) => setTempBudget(e.target.value)}
                  className="w-full pl-10 pr-4 py-4 bg-slate-100 dark:bg-zinc-800 border-none rounded-xl text-xl font-bold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  placeholder="2000"
                />
              </div>
              <p className="text-xs text-slate-400 italic">
                This configures your maximum monthly travel allowance, warning you in Wallet tab if you go over 80%.
              </p>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-4 text-center py-4 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-2xl p-6 border border-emerald-500/20">
              <span className="material-symbols-outlined text-[48px] text-emerald-600">travel_explore</span>
              <p className="text-sm text-slate-600 dark:text-zinc-300 font-medium">
                Excellent, your smart digital traveler passport is complete! Travora's AI memory profiles have cataloged your preferences.
              </p>
              <div className="text-xs text-slate-400 text-left space-y-1 max-w-xs mx-auto">
                <p>• Prefers: {seatPref}</p>
                <p>• Dietary: {allergies || "No allergies"}</p>
                <p>• Initial Allowance: ${tempBudget}</p>
              </div>
            </div>
          )}
        </div>

        {/* Onboarding Nav buttons */}
        <div className="flex gap-3 mt-8">
          {error && (
            <p className="text-xs text-rose-500 dark:text-rose-400 mr-auto self-center">
              {error}
            </p>
          )}

          {step > 1 && (
            <button
              onClick={handlePrev}
              type="button"
              className="px-6 py-3.5 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-600 dark:text-zinc-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-zinc-800 transition-all"
            >
              Back
            </button>
          )}

          <button
            onClick={handleNext}
            disabled={saving}
            type="button"
            className="flex-1 bg-emerald-500 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-700 text-white rounded-xl font-bold py-3.5 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            {saving ? (
              <span>Finalizing...</span>
            ) : (
              <>
                <span>{step === 7 ? "Explore Travora Dashboard" : "Continue"}</span>
                <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

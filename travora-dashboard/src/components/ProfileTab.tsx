import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { Memory } from "../types";
import { getUserEmail } from "../lib/user";

export const ProfileTab: React.FC = () => {
  const { user, logout } = useApp();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loadingMemories, setLoadingMemories] = useState(true);

  // New Memory Form
  const [newCat, setNewCat] = useState("Activity");
  const [newFact, setNewFact] = useState("");

  // Connections
  const [calendarConnected, setCalendarConnected] = useState(false);
  const [stripeConnected, setStripeConnected] = useState(false);

  // Edit Profile Mode
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState(user?.name || "Ronald");
  const [profileEmail, setProfileEmail] = useState(user?.email || "ronald.henderson@travora.ai");

  // Notifications
  const [pushNotif, setPushNotif] = useState(true);
  const [emailNotif, setEmailNotif] = useState(false);

  // Travel styles selected toggles
  const [tags, setTags] = useState<string[]>(["Mid-range", "Boutique Hotels", "Cultural", "Window Seat"]);

  const availableTags = ["Solo travel", "Luxury", "Mid-range", "Budget", "Boutique Hotels", "Cultural", "Aisle Seat", "Window Seat"];

  const handleToggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      setTags(tags.filter((t) => t !== tag));
    } else {
      setTags([...tags, tag]);
    }
  };

  const fetchProfileStates = async () => {
    try {
      const userEmail = getUserEmail();
      // 1. Fetch memories
      const mRes = await fetch(`/api/memory/profile?email=${encodeURIComponent(userEmail)}`);
      const mList = await mRes.json();
      setMemories(mList);

      // 2. Fetch connection states
      const uRes = await fetch(`/api/user/status?email=${encodeURIComponent(userEmail)}`);
      const uData = await uRes.json();
      setCalendarConnected(uData.calendarConnected);
      setStripeConnected(uData.stripeConnected);
    } catch (e) {
      console.log(e);
    } finally {
      setLoadingMemories(false);
    }
  };

  useEffect(() => {
    fetchProfileStates();
  }, []);

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFact.trim()) return;

    try {
      const userEmail = getUserEmail();
      const res = await fetch("/api/memory/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: newCat, fact: newFact, email: userEmail }),
      });
      const data = await res.json();
      if (data.success) {
        setMemories([...memories, data.memory]);
        setNewFact("");
        alert("Personal preference cataloged!");
      }
    } catch (err) {
      console.log(err);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    try {
      const userEmail = getUserEmail();
      const res = await fetch(`/api/memory/delete/${id}?email=${encodeURIComponent(userEmail)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setMemories(memories.filter((m) => m.id !== id));
      }
    } catch (err) {
      console.log(err);
    }
  };

  const handleConnectCalendar = async () => {
    try {
      const userEmail = getUserEmail();
      const res = await fetch(`/api/calendar/connect?email=${encodeURIComponent(userEmail)}`);
      const data = await res.json();
      setCalendarConnected(true);
      alert("Google Calendar Connected! Auto-itinerary indexing is active.");
    } catch (e) {
      console.log(e);
    }
  };

  const handleToggleStripe = async () => {
    const nextVal = !stripeConnected;
    setStripeConnected(nextVal);
    const userEmail = getUserEmail();
    await fetch("/api/user/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stripeConnected: nextVal, email: userEmail }),
    });
  };

  const handleSaveProfile = () => {
    setEditingProfile(false);
    alert("Profile info saved successfully!");
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in pb-24">
      
      {/* Title */}
      <div>
        <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block mb-1">Preferences</span>
        <h1 className="text-3xl font-display font-black text-slate-800 dark:text-white tracking-tight">Your AI Traveler Profile</h1>
        <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">Configure security connections, notify states and catalog travel memories.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: User Card & style tags & notifications */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Main User Bio Card */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-5 text-center relative overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none"></div>

            <div className="flex flex-col items-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-xl border-2 border-emerald-500/20">
                {profileName ? profileName[0].toUpperCase() : "R"}
              </div>

              {editingProfile ? (
                <div className="space-y-2 w-full text-left">
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-100"
                  />
                  <input
                    type="email"
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-100"
                  />
                  <button
                    onClick={handleSaveProfile}
                    className="w-full bg-slate-900 text-white text-[10px] font-bold py-2 rounded-lg uppercase"
                  >
                    Save Changes
                  </button>
                </div>
              ) : (
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-zinc-100">{profileName}</h3>
                  <p className="text-xs text-slate-400">{profileEmail}</p>
                  <button
                    onClick={() => setEditingProfile(true)}
                    className="text-emerald-500 text-[10px] font-bold hover:underline mt-2 inline-block uppercase"
                  >
                    Edit Profile Detail
                  </button>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 dark:border-zinc-800 pt-4 flex justify-around text-center">
              <div>
                <p className="text-xs font-black text-slate-800 dark:text-zinc-100">Premium</p>
                <p className="text-[9px] text-slate-400 uppercase tracking-widest font-bold">Tier</p>
              </div>
              <div className="border-r border-slate-150"></div>
              <div>
                <p className="text-xs font-black text-slate-800 dark:text-zinc-105">{memories.length}</p>
                <p className="text-[9px] text-slate-400 uppercase tracking-widest font-bold">Facts</p>
              </div>
            </div>
          </div>

          {/* Travel Preferences Toggles */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-800 dark:text-zinc-105 text-sm">Travel Style Persona</h3>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {availableTags.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() => handleToggleTag(tag)}
                    className={`px-3 py-1.5 rounded-full text-[10px] font-semibold border transition-all ${
                      active
                        ? "bg-slate-900 border-slate-900 text-white dark:bg-emerald-600 dark:border-emerald-600"
                        : "bg-white border-slate-200 text-slate-500 dark:bg-zinc-800 dark:border-zinc-700 hover:border-emerald-500"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Connected applications status segment */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">App Integrations</h3>
            
            <div className="space-y-3 text-xs">
              {/* Google cal */}
              <div className="flex justify-between items-center bg-slate-50 dark:bg-zinc-800 p-3 rounded-2xl">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-500 text-lg">calendar_month</span>
                  <div>
                    <p className="font-bold text-slate-850 dark:text-zinc-100">Google Calendar</p>
                    <p className="text-[9px] text-slate-450 dark:text-zinc-400">Index flights/itineraries</p>
                  </div>
                </div>
                <button
                  onClick={handleConnectCalendar}
                  className={`px-3 py-1.5 text-[10px] font-bold rounded-lg ${
                    calendarConnected
                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                      : "bg-slate-900 text-white"
                  }`}
                >
                  {calendarConnected ? "Connected" : "Connect"}
                </button>
              </div>

              {/* Stripe */}
              <div className="flex justify-between items-center bg-slate-50 dark:bg-zinc-800 p-3 rounded-2xl">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-emerald-500 text-lg">account_balance_wallet</span>
                  <div>
                    <p className="font-bold text-slate-850 dark:text-zinc-100">Stripe Payments</p>
                    <p className="text-[9px] text-slate-450 dark:text-zinc-400">Auto expense logs sync</p>
                  </div>
                </div>
                <button
                  onClick={handleToggleStripe}
                  className={`px-3 py-1.5 text-[10px] font-bold rounded-lg ${
                    stripeConnected
                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                      : "bg-slate-900 text-white"
                  }`}
                >
                  {stripeConnected ? "Connected" : "Connect"}
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: MEMORIES "What Travora knows about you" & Account Alerts */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* MEMORY PANEL CARD */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-205 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-5">
            <div>
              <span className="bg-purple-500/10 text-purple-600 font-bold px-2 py-0.5 rounded-lg text-[9px] tracking-widest uppercase">
                AI Knowledge Graph
              </span>
              <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm mt-1.5">What Travora Knows About You</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Continuous memory facts cataloged by your chat inquiries & travel preferences.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3">
              {loadingMemories ? (
                <p className="text-xs text-slate-400 col-span-2 py-6 text-center">Reading intelligence archives...</p>
              ) : memories.length === 0 ? (
                <p className="text-xs text-slate-400 col-span-2 py-6 text-center">AI profile is currently clear. Enter elements below to seed knowledge.</p>
              ) : (
                memories.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 bg-slate-50 dark:bg-zinc-800 border border-slate-100 dark:border-zinc-800 rounded-2xl flex justify-between items-start text-xs text-slate-700 dark:text-zinc-300 relative group animate-fade-in"
                  >
                    <div>
                      <span className="bg-slate-200 dark:bg-zinc-700 font-bold px-2 py-0.5 rounded-md text-[8px] uppercase tracking-wider text-slate-550 dark:text-zinc-400">
                        {m.category}
                      </span>
                      <p className="font-semibold mt-1.5 text-slate-800 dark:text-white leading-relaxed">{m.fact}</p>
                    </div>
                    
                    <button
                      onClick={() => handleDeleteMemory(m.id)}
                      className="text-slate-400 hover:text-red-500 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-700 cursor-pointer shrink-0 ml-2"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Form to insert custom memory profiling element */}
            <form onSubmit={handleAddMemory} className="flex gap-2.5 items-end pt-4 border-t border-slate-100 dark:border-zinc-800">
              <div className="w-28 shrink-0 space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Type</label>
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  className="w-full text-xs px-2.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl focus:outline-none text-slate-800 dark:text-zinc-100"
                >
                  <option value="Flight">Flight</option>
                  <option value="Dietary">Dietary</option>
                  <option value="Lodging">Lodging</option>
                  <option value="Activity">Activity</option>
                </select>
              </div>

              <div className="flex-grow space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Add memory profiling</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Prefers window seats, Allergy of shellfish etc."
                  value={newFact}
                  onChange={(e) => setNewFact(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl focus:outline-none text-slate-800 dark:text-zinc-100"
                />
              </div>

              <button
                type="submit"
                className="bg-slate-900 dark:bg-zinc-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer shadow-md"
              >
                Add Preference
              </button>
            </form>
          </div>

          {/* Account states notifications and Delete account elements */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-5">
            <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">Account Preferences & Settings</h3>
            
            <div className="space-y-4 text-xs">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-slate-750 dark:text-zinc-200">Instant Email Notifications</p>
                  <p className="text-[10px] text-slate-400">Receive flight price updates & safety alerts instantly</p>
                </div>
                <input
                  type="checkbox"
                  checked={emailNotif}
                  onChange={(e) => setEmailNotif(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4"
                />
              </div>

              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-slate-750 dark:text-zinc-200">Push Notifications</p>
                  <p className="text-[10px] text-slate-400">Vibration details for terminal arrivals & flight deal grids</p>
                </div>
                <input
                  type="checkbox"
                  checked={pushNotif}
                  onChange={(e) => setPushNotif(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4"
                />
              </div>

              <div className="border-t border-slate-100 dark:border-zinc-800 pt-4 flex justify-between items-center">
                <div>
                  <p className="font-bold text-red-500">Delete Account Cache</p>
                  <p className="text-[10px] text-slate-400">Erase all saved chat sessions and local database configs</p>
                </div>
                <button
                  onClick={() => {
                    if (confirm("Are you sure? This completely resets Travora and returns to auth.")) {
                      localStorage.clear();
                      logout();
                    }
                  }}
                  className="bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 text-rose-600 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  Reset App Cache
                </button>
              </div>

            </div>
          </div>

        </div>

      </div>

    </div>
  </div>
  );
};

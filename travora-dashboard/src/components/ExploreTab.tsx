import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { buildScopedKey, getUserEmail } from "../lib/user";

interface Activity {
  title: string;
  rating: string;
  length: string;
  price: string;
}

export const ExploreTab: React.FC = () => {
  const { navigate } = useApp();
  const [searchVal, setSearchVal] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Visa Checker tool states
  const [passport, setPassport] = useState("United States");
  const [destinationInput, setDestinationInput] = useState("Japan");
  const [visaResult, setVisaResult] = useState<{ requirement: string; description: string } | null>(null);
  const [checkingVisa, setCheckingVisa] = useState(false);

  // Detail view state for clicked trending destination
  const [activeDetailDest, setActiveDetailDest] = useState<string | null>(null);
  const [currentDetailedItem, setCurrentDetailedItem] = useState<{
    name: string;
    country: string;
    img: string;
    rating: string;
    reviews: string;
    safetyLevel?: string;
    safetyDesc?: string;
    activities?: Activity[];
  } | null>(null);
  
  const [loadingDetails, setLoadingDetails] = useState(false);

  const categories = ["All", "Beach", "Mountains", "City", "Historical"];

  const trendingDestinations = [
    {
      name: "Zermatt",
      country: "Switzerland",
      rating: "4.9",
      reviews: "1.2k reviews",
      category: "Mountains",
      img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCY-Pkt1OksYt3e1U7n_fD146QtJHk7AVb_Vnx7Z35usOqUPPsYofSt_lqgf_zuVlFibEwEmjmm3fvyLNbIiuKkcPDwefm02UfoSIDLh4vkfbUcfwvxbjWcm7FS6Eh0ue2SPIliU2Exnbrm2u4IlIjMtxs_gzqUEI-YJEc1ToavwWVhgEuuc4EiJXAwggfMuInm6XfBsQ4yxUfV7jhW4f5_dG_l5XMvD8kEnQQVXzqfcdSvLMhlWed6LJxYZb11Mo2TA3hCM8QHSVUB"
    },
    {
      name: "Dubai",
      country: "UAE",
      rating: "4.8",
      reviews: "3.5k reviews",
      category: "City",
      img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBzecZ2E_uWYXX2EH78K-aZWFMOviXF0HCNl5lPYnDY73lIGNT-dtggAF0piuIcMkIeAoYvvEUzMcn3i-dK9MC8llmDpEKDUKRfRLgImw56PZf-RhD4SPjw3i8gqZ0d97DcJbfvWBb-qDI8FYlMCbp-rm1pCMca9hebdRk4qq3GNLFNDA0BuzrW5ng2uREcyhYLS8wjQ7GtsSg6pFjT7wBaVE3EK0GZ6j0xysUQuLHjFFdtfuY3rrhTHRxYTFSYRq0T0gjsEDmHlYGM"
    },
    {
      name: "Hoi An",
      country: "Vietnam",
      rating: "4.7",
      reviews: "820 reviews",
      category: "Historical",
      img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCMG-1t_SlnoYDdKK5IpmaU6p8On9eQ9OI0UC0nZKQYoIIrSUILwvE-b5NZBHTVKsLM317wwDX2-Kb7NmKM4Zt57A9UP2szdb0qVB2XhHhOFw4OBiGUVV70sZTstMSir1sqsoJO1OYFSwR24aJEyBYoleCsTX71pBXwMk4aJJ6VSHTBYD0io3NkI07Fdrk1-qDRbGUUAvp4OC54B0lH6UkwKcfPLVPhh4pfBsKTSiHXSzBwTdTUkoAb8el159OoMWjyMAJfdUcq50a2"
    }
  ];

  const curatedCollections = [
    { title: "Tropical Safaris & Retreats", desc: "Verdant jungle lodging and white sand privacy guidelines.", tag: "Beach" },
    { title: "Alpine Winter Wonders", desc: "Exquisite skiing, fine fondue trails & mountain view chalets.", tag: "Mountains" },
    { title: "UNESCO Historical Heritage", desc: "Walk through majestic, ancient monuments and museums.", tag: "Historical" }
  ];

  const handleVisaCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckingVisa(true);
    try {
      const res = await fetch(`/api/visa/check?passport=${encodeURIComponent(passport)}&destination=${encodeURIComponent(destinationInput)}`);
      const data = await res.json();
      setVisaResult(data);
    } catch (err) {
      console.log(err);
    } finally {
      setCheckingVisa(false);
    }
  };

  const selectTrendingDest = async (destName: string, destCountry: string, rating: string, reviews: string, img: string) => {
    setLoadingDetails(true);
    setActiveDetailDest(destName);
    
    try {
      // 1. Fetch Safety alarm details
      const safetyRes = await fetch(`/api/safety/alerts/${encodeURIComponent(destName)}`);
      const safetyData = await safetyRes.json();

      // 2. Fetch Curated activities details
      const activitiesRes = await fetch(`/api/activities/search/${encodeURIComponent(destName)}`);
      const activitiesData = await activitiesRes.json();

      setCurrentDetailedItem({
        name: destName,
        country: destCountry,
        img: img,
        rating: rating,
        reviews: reviews,
        safetyLevel: safetyData.level,
        safetyDesc: safetyData.alert,
        activities: activitiesData.activities
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handlePlanWithAI = (dest: string) => {
    // Inject pre-filled message inside user's local session and navigate to Chat tab!
    const key = buildScopedKey("travora_chat_sessions", getUserEmail());
    const saved = localStorage.getItem(key);
    const sessions = saved ? JSON.parse(saved) : [];
    
    const newSessionId = "session_" + Date.now();
    const newSession = {
      id: newSessionId,
      title: `Plan journey to ${dest}`,
      timestamp: "Just Now",
      messages: [
        {
          id: "m_seed_" + Date.now(),
          sender: "user" as const,
          text: `Plan a comprehensive boutique itinerary for 10 days in ${dest}. Suggest exclusive local places.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }
      ]
    };
    
    localStorage.setItem(key, JSON.stringify([newSession, ...sessions]));
    navigate("/dashboard/chat");
  };

  // Filter trending based on category pill and search query
  const filteredTrending = trendingDestinations.filter((dest) => {
    const matchesCat = selectedCategory === "All" || dest.category === selectedCategory;
    const matchesSearch = dest.name.toLowerCase().includes(searchVal.toLowerCase()) || dest.country.toLowerCase().includes(searchVal.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in pb-24">
      
      {activeDetailDest && currentDetailedItem ? (
        
        // INLINE DESTINATION DETAILS SCENARIO
        <div className="space-y-6">
          <button
            onClick={() => {
              setActiveDetailDest(null);
              setCurrentDetailedItem(null);
            }}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-emerald-500 text-xs font-bold bg-white dark:bg-zinc-900 border border-slate-205 dark:border-zinc-800 px-3.5 py-2 rounded-xl shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Back to Explorer</span>
          </button>

          {loadingDetails ? (
            <p className="text-sm font-bold text-slate-400">Loading safety checks & custom activities...</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Left detail card: large image & summary statistics */}
              <div className="lg:col-span-8 space-y-6">
                <div className="rounded-3xl overflow-hidden border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 shadow-md space-y-4">
                  <img
                    src={currentDetailedItem.img}
                    alt={currentDetailedItem.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-80 object-cover rounded-2xl"
                  />
                  <div className="px-3 pb-3 flex justify-between items-start gap-4">
                    <div>
                      <h2 className="text-3xl font-display font-black text-slate-800 dark:text-white leading-tight">
                        {currentDetailedItem.name}
                      </h2>
                      <p className="text-sm text-slate-400">{currentDetailedItem.country}</p>
                    </div>
                    <div className="flex items-center gap-1 bg-slate-50 dark:bg-zinc-800 px-3 py-1.5 rounded-xl border border-slate-100 dark:border-zinc-800">
                      <span className="material-symbols-outlined text-amber-500 text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                      <span className="text-xs font-bold text-slate-700 dark:text-zinc-200">{currentDetailedItem.rating}</span>
                      <span className="text-[10px] text-slate-400 ml-0.5">({currentDetailedItem.reviews})</span>
                    </div>
                  </div>
                </div>

                {/* Things to do: Custom fetched activities logs */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-4">
                  <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">Things to do in {currentDetailedItem.name}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {currentDetailedItem.activities?.map((act, i) => (
                      <div key={i} className="p-4 bg-slate-50 dark:bg-zinc-800 border border-slate-100 dark:border-zinc-800 rounded-2xl space-y-2.5 flex flex-col justify-between">
                        <div>
                          <p className="font-bold text-slate-700 dark:text-zinc-200 text-xs leading-snug line-clamp-2">{act.title}</p>
                          <p className="text-[10px] text-slate-400 mt-1">Duration: {act.length}</p>
                        </div>
                        <div className="flex justify-between items-center border-t border-slate-200/50 dark:border-zinc-800 pt-2 shrink-0">
                          <span className="font-bold text-emerald-600 text-xs">{act.price}</span>
                          <span className="text-[9px] text-amber-500 font-semibold flex items-center gap-0.5">
                            <span className="material-symbols-outlined text-[10px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                            {act.rating}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right detail card: Safety alerts & Planning action */}
              <div className="lg:col-span-4 space-y-6">
                
                {/* Government safety rating card details */}
                <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-3xl shadow-sm space-y-4">
                  <span className="bg-emerald-500/10 text-emerald-600 px-3 py-1 rounded-full font-bold text-[9px] tracking-widest uppercase">
                    Safety Evaluation Check
                  </span>
                  <div className="space-y-1 mt-1">
                    <h4 className="text-xs font-bold text-slate-500">Advisory Rating</h4>
                    <p className="text-sm font-bold text-slate-800 dark:text-zinc-200">{currentDetailedItem.safetyLevel}</p>
                  </div>
                  <p className="text-xs text-slate-400 dark:text-zinc-400 leading-relaxed bg-slate-50 dark:bg-zinc-800 p-3.5 border border-slate-100 dark:border-zinc-800 rounded-2xl">
                    {currentDetailedItem.safetyDesc}
                  </p>
                </div>

                {/* Plan this Journey with AI action */}
                <div className="p-6 bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/10 rounded-3xl shadow-sm space-y-4 text-center">
                  <span className="material-symbols-outlined text-emerald-600 text-[42px]">travel_explore</span>
                  <div>
                    <h4 className="font-bold text-slate-850 dark:text-white text-base">Plan this journey in AI Chat</h4>
                    <p className="text-xs text-slate-400 dark:text-zinc-400 mt-1">Ready to curate flights, hotels, and custom schedules in real-time?</p>
                  </div>
                  <button
                    onClick={() => handlePlanWithAI(currentDetailedItem.name)}
                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl py-3 font-bold text-xs transition-all active:scale-95 shadow-md flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Design Plan Blueprint</span>
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </button>
                </div>

              </div>

            </div>
          )}

        </div>

      ) : (

        // MAIN EXPLORER GRID SCENARIO
        <div className="space-y-8 animate-fade-in">
          
          {/* Header & Search */}
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block mb-1">Explorer</span>
              <h1 className="text-3xl font-display font-black text-slate-800 dark:text-white tracking-tight">Worldwide Destinations</h1>
              <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">Check visa updates, discover activities and explore global travel hotspots.</p>
            </div>

            {/* Keyword Search inputs */}
            <div className="relative w-full sm:w-72 shrink-0">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">
                search
              </span>
              <input
                type="text"
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                placeholder="Search country or city..."
                className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs pl-10 pr-4 py-3 rounded-xl text-slate-850 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
              />
            </div>
          </div>

          {/* Categories bar pills */}
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full transition-all border ${
                  selectedCategory === cat
                    ? "bg-slate-900 border-slate-900 text-white dark:bg-emerald-600 dark:border-emerald-600"
                    : "bg-white border-slate-202 text-slate-500 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 hover:border-emerald-500"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Main panel Hotspots & Collections */}
            <div className="lg:col-span-8 space-y-8">
              
              {/* Curated collections list */}
              <div className="space-y-4">
                <h3 className="font-bold text-slate-800 dark:text-zinc-200 text-sm">Curated Escapes Curation</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {curatedCollections.map((col, idx) => (
                    <div key={idx} className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-sm space-y-1 flex flex-col justify-between">
                      <div>
                        <span className="text-[9px] uppercase tracking-widest font-bold text-emerald-600">{col.tag}</span>
                        <h4 className="font-bold text-slate-800 dark:text-zinc-150 text-xs leading-snug mt-1">{col.title}</h4>
                        <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">{col.desc}</p>
                      </div>
                      <button onClick={() => { setSelectedCategory(col.tag); alert(`Filtered explore by ${col.tag} category!`); }} className="text-[10px] text-emerald-500 hover:underline font-bold text-left mt-3">
                        View Collection
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Core Hotspot Trending destinations */}
              <div className="space-y-4">
                <h3 className="font-bold text-slate-800 dark:text-zinc-200 text-sm">Trending Destinations</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {filteredTrending.map((dest, i) => (
                    <div
                      key={i}
                      onClick={() => selectTrendingDest(dest.name, dest.country, dest.rating, dest.reviews, dest.img)}
                      className="bg-white dark:bg-zinc-900 border border-slate-205 dark:border-zinc-804 rounded-2xl p-2.5 shadow-sm group hover:-translate-y-1 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between h-72"
                    >
                      <div className="relative rounded-xl overflow-hidden h-36">
                        <img
                          src={dest.img}
                          alt={dest.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="absolute bottom-2.5 left-2.5 bg-slate-900/60 backdrop-blur-md text-[9px] text-white px-2 py-0.5 rounded-md font-bold">
                          {dest.category}
                        </span>
                      </div>
                      <div className="p-2 space-y-1">
                        <h4 className="font-bold text-slate-850 dark:text-white text-xs uppercase tracking-tight truncate">{dest.name}</h4>
                        <p className="text-[10px] text-slate-400">{dest.country}</p>
                        <div className="flex items-center gap-1 text-[10px] text-amber-500 pt-1.5 border-t border-slate-100 dark:border-zinc-800 mt-2">
                          <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                          <span className="font-bold text-slate-700 dark:text-zinc-300">{dest.rating}</span>
                          <span className="text-slate-400 ml-0.5">{dest.reviews}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredTrending.length === 0 && (
                    <p className="text-xs text-slate-400 italic text-center col-span-3 py-12">No destinations match your search or filters.</p>
                  )}
                </div>
              </div>

            </div>

            {/* Right Sidepanel: VISA CHECKER SYSTEM */}
            <div className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-6">
              
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-600">Visa Helper</span>
                <h3 className="text-base font-bold text-slate-800 dark:text-white mt-1">Passport Requirement</h3>
                <p className="text-[10px] text-slate-400 leading-relaxed mt-0.5">Determine if you need tourist visas prior to departure</p>
              </div>

              <form onSubmit={handleVisaCheck} className="space-y-4">
                <div>
                  <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block mb-1">Your Passport Country</label>
                  <input
                    type="text"
                    required
                    value={passport}
                    onChange={(e) => setPassport(e.target.value)}
                    className="w-full text-xs text-slate-800 dark:text-white px-3 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-100 dark:border-zinc-800 rounded-xl focus:outline-none focus:border-emerald-500"
                    placeholder="e.g. United States"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block mb-1">Destination Target</label>
                  <input
                    type="text"
                    required
                    value={destinationInput}
                    onChange={(e) => setDestinationInput(e.target.value)}
                    className="w-full text-xs text-slate-800 dark:text-white px-3 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-100 dark:border-zinc-800 rounded-xl focus:outline-none focus:border-emerald-500"
                    placeholder="e.g. Japan, Vietnam, Germany"
                  />
                </div>

                <button
                  type="submit"
                  disabled={checkingVisa}
                  className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white font-bold py-2.5 rounded-xl text-xs transition-colors shadow-sm cursor-pointer"
                >
                  {checkingVisa ? "Analyzing constraints..." : "Check Requirements"}
                </button>
              </form>

              {visaResult && (
                <div className="p-4 bg-emerald-500/5 border border-emerald-505/10 rounded-2xl space-y-1 animate-fade-in">
                  <div className="flex gap-1 items-center">
                    <span className="material-symbols-outlined text-emerald-600 text-sm">verified_user</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200 text-xs">{visaResult.requirement}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400 leading-relaxed mt-1">
                    {visaResult.description}
                  </p>
                </div>
              )}

            </div>

          </div>

        </div>
      )}

    </div>
  </div>
  );
};

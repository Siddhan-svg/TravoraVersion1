import React, { useState, useEffect, useRef, useCallback } from "react";
import { useApp } from "../context/AppContext";
import { Message, ChatSession, FlightOption, HotelOption, ItineraryDay } from "../types";
import { buildScopedKey, getUserEmail } from "../lib/user";

export const ChatTab: React.FC = () => {
  const { user, navigate, budget, fetchExpensesList } = useApp();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [chatSubTab, setChatSubTab] = useState<"All" | "Trips">("All");

  // Context pills state
  const [showWhereInput, setShowWhereInput] = useState(false);
  const [showWhenInput, setShowWhenInput] = useState(false);
  const [showTravelersInput, setShowTravelersInput] = useState(false);
  const [showBudgetInput, setShowBudgetInput] = useState(false);

  // Core input
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [langDropdown, setLangDropdown] = useState(false);
  const [selectedLang, setSelectedLang] = useState({ name: "English", flag: "🇺🇸" });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Seed initial session if none exists
  useEffect(() => {
    const userEmail = getUserEmail();
    const saved = localStorage.getItem(buildScopedKey("travora_chat_sessions", userEmail));
    if (saved) {
      const parsed = JSON.parse(saved);
      setSessions(parsed);
      if (parsed.length > 0) {
        setActiveSessionId(parsed[0].id);
      }
    } else {
      setSessions([]);
    }
  }, []);

  useEffect(() => {
    const userEmail = getUserEmail();
    const autoPrompt = localStorage.getItem(buildScopedKey("travora_auto_prompt", userEmail));
    const autoSessionId = localStorage.getItem(buildScopedKey("travora_active_session", userEmail));
    if (autoPrompt && autoSessionId) {
      localStorage.removeItem(buildScopedKey("travora_auto_prompt", userEmail));
      localStorage.removeItem(buildScopedKey("travora_active_session", userEmail));
      setActiveSessionId(autoSessionId);
      setTimeout(() => {
        sendMessage(autoPrompt);
      }, 500);
    }
  }, []);

  // Save sessions to localStorage
  const saveSessions = (updated: ChatSession[]) => {
    setSessions(updated);
    const userEmail = getUserEmail();
    localStorage.setItem(buildScopedKey("travora_chat_sessions", userEmail), JSON.stringify(updated));
  };

  // Scroll to bottom helper
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [sessions, activeSessionId, loading]);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  const startNewChat = () => {
    const newId = "session_" + Date.now();
    const newSession: ChatSession = {
      id: newId,
      title: "New Travel Curation",
      timestamp: "Just Now",
      messages: [],
    };
    const updated = [newSession, ...sessions];
    saveSessions(updated);
    setActiveSessionId(newId);
  };

  const handleSelectSuggestion = (text: string) => {
    sendMessage(text);
  };

  const sendMessage = useCallback(async (overrideText?: string) => {
    const textToSend = (overrideText || inputText).trim();
    if (!textToSend) return;

    // Detect booking intent → route to FastAPI
    const bookingKeywords = [
      "book", "reserve", "confirm", "pay", "payment",
      "search flights", "find flights", "search hotels",
      "find hotels", "check availability", "visa check",
      "export pdf", "download itinerary", "sync calendar",
    ];
    const isBookingIntent = bookingKeywords.some((kw) =>
      textToSend.toLowerCase().includes(kw)
    );

    let targetSessionId = activeSessionId;
    let currentSessions = [...sessions];

    // Auto create session if none active
    if (!targetSessionId) {
      targetSessionId = "session_" + Date.now();
      const newSession: ChatSession = {
        id: targetSessionId,
        title: textToSend.substring(0, 24) + "...",
        timestamp: "Just Now",
        messages: [],
      };
      currentSessions = [newSession, ...currentSessions];
      setSessions(currentSessions);
      setActiveSessionId(targetSessionId);
    }

    const userMsg: Message = {
      id: "msg_" + Date.now(),
      sender: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    // Update session state locally first
    const sessionIndex = currentSessions.findIndex((s) => s.id === targetSessionId);
    if (sessionIndex !== -1) {
      const currentSession = currentSessions[sessionIndex];
      const updatedMessages = [...currentSession.messages, userMsg];
      const updatedTitle =
        currentSession.messages.length === 0
          ? textToSend.substring(0, 30) + "..."
          : currentSession.title;
      currentSessions[sessionIndex] = {
        ...currentSession,
        title: updatedTitle,
        messages: updatedMessages,
      };
      saveSessions(currentSessions);
    }

    setInputText("");
    setLoading(true);

    try {
      let reply = "Let me help you plan your perfect trip. Where would you like to go?";
      let flight_options: any[] = [];
      let hotel_options: any[] = [];

      const token = localStorage.getItem("access_token");
      const geminiKey = import.meta.env.VITE_GEMINI_API_KEY;

      if (isBookingIntent && token) {
        // Booking intent → FastAPI backend (Groq/LangGraph orchestrator)
        const response = await fetch("http://localhost:8000/chat/agent", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: textToSend,
            session_id: targetSessionId,
          }),
        });
        const data = await response.json();
        reply = data.reply || reply;
        flight_options = data.flight_options || [];
        hotel_options = data.hotel_options || [];

      } else if (geminiKey) {
        // Normal chat → Gemini directly from browser
        const userEmail = getUserEmail();
        const onboardingRaw = localStorage.getItem(buildScopedKey("travora_onboarding", userEmail));
        let onboardingContext = "";
        if (onboardingRaw) {
          try {
            const ob = JSON.parse(onboardingRaw);
            onboardingContext = `User context: Destination — ${ob.dreamDestination}, Duration — ${ob.duration}, Style — ${ob.persona} traveler, Budget — $${ob.budget}, Interests — ${Array.isArray(ob.interests) ? ob.interests.join(", ") : ob.interests}.`;
          } catch {
            // ignore parse error
          }
        }

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: textToSend }] }],
              systemInstruction: {
                parts: [
                  {
                    text: `You are Travora, an ultra-premium AI travel concierge — like a world-class editor at Condé Nast Traveller.
                      ${onboardingContext}

                      Rules:
                      - Keep conversational replies SHORT and PUNCHY — 2-4 sentences max.
                      - For itineraries, use clean day-by-day breakdowns with specific times and places.
                      - Be opinionated — recommend specific places, not vague generic lists.
                      - Use evocative, inspiring language that makes destinations sound irresistible.
                      - Never say you cannot do something — always suggest a brilliant alternative.
                      - Match the user's energy — if they're excited, be exciting back.
                      - For greetings or simple questions, be warm and direct — no filler.`,
                  },
                ],
              },
              generationConfig: { maxOutputTokens: 1000, temperature: 0.8 },
            }),
          }
        );

        const geminiData = await geminiRes.json();
        reply =
          geminiData.candidates?.[0]?.content?.parts?.[0]?.text ||
          "I'd love to help you plan something extraordinary. What destination are you dreaming of?";
      }

      const aiMsg: Message = {
        id: "msg_ai_" + Date.now(),
        sender: "ai",
        text: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        flight_options,
        hotel_options,
      };

      const reloadedSessions = [...currentSessions];
      const targetIndex = reloadedSessions.findIndex((s) => s.id === targetSessionId);
      if (targetIndex !== -1) {
        reloadedSessions[targetIndex].messages = [
          ...reloadedSessions[targetIndex].messages,
          aiMsg,
        ];
        saveSessions(reloadedSessions);
      }
    } catch (e) {
      console.error("AI Chat fetch error:", e);
      const fallbackMsg: Message = {
        id: "msg_ai_err_" + Date.now(),
        sender: "ai",
        text: "Something went wrong. Please check your connection and try again.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        hotel_options: [],
        flight_options: [],
      };
      const reloadedSessions = [...currentSessions];
      const targetIndex = reloadedSessions.findIndex((s) => s.id === targetSessionId);
      if (targetIndex !== -1) {
        reloadedSessions[targetIndex].messages = [
          ...reloadedSessions[targetIndex].messages,
          fallbackMsg,
        ];
        saveSessions(reloadedSessions);
      }
    } finally {
      setLoading(false);
    }
  }, [activeSessionId, sessions, inputText, budget]);

  const currentSuggestedPrompts = [
    {
      icon: "public",
      title: "Discover places to visit",
      desc: "What's the best island in Hawaii for a family vacation? Include a comparison of all the islands.",
      prompt: "What's the best island in Hawaii for a family vacation? Include a comparison of all the islands.",
    },
    {
      icon: "hotel",
      title: "Hotel Suggestions",
      desc: "Can you show me a list of the best five-star hotels in Taormina for a trip in March, including their amenities, ratings, and price range?",
      prompt: "Can you show me a list of the best five-star hotels in Taormina for a trip in March, including their amenities, ratings, and price range?",
    },
    {
      icon: "flight",
      title: "Flights Finder",
      desc: "Find me flights from SFO to Patagonia via Buenos Aires. I am leaving on Mar 30th for 10 days.",
      prompt: "Find me flights from SFO to Patagonia via Buenos Aires. I am leaving on Mar 30th for 10 days.",
    },
  ];

  const handleBookOption = (type: "hotel" | "flight", nameOrAirline: string, price: number) => {
    fetch("http://localhost:8000/budget/log", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("access_token")}`,
      },
      body: JSON.stringify({
        category: type === "hotel" ? "Lodging" : "Flight",
        emoji: type === "hotel" ? "🏨" : "✈️",
        description: `${type === "hotel" ? "Booked" : "Flight to"} ${nameOrAirline}`,
        amount_usd: price,
        currency: "USD",
      }),
    })
      .then(() => {
        alert(`Successfully booked! Logged $${price} into your Expenses tab.`);
        fetchExpensesList();
      })
      .catch((err) => console.log(err));
  };

  const filteredSessions = sessions.filter((s) => {
    if (searchQuery.trim() === "") return true;
    return s.title.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="flex h-full w-full overflow-hidden bg-slate-50 dark:bg-zinc-950 transition-colors duration-200">

      {/* LEFT PANEL: Conversation list sidebar */}
      <div className="hidden md:flex flex-col w-[260px] bg-white dark:bg-zinc-900 h-full shadow-[1px_0_4px_rgba(0,0,0,0.01)] lg:shadow-none">
        <div className="p-4 space-y-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">Chats</h2>
              <span className="bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 text-xs font-bold px-2 py-0.5 rounded-full">
                {sessions.length}
              </span>
            </div>
            <button
              onClick={startNewChat}
              className="bg-slate-900 hover:bg-slate-800 dark:bg-zinc-800 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-sm cursor-pointer"
            >
              New Chat
            </button>
          </div>

          <div className="relative">
            <span className="material-symbols-outlined text-[16px] text-slate-400 absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              className="w-full text-xs pl-8 pr-8 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-100/50 dark:border-zinc-800 rounded-lg text-slate-700 dark:text-white focus:outline-none"
            />
            <span className="text-[9px] bg-slate-200 dark:bg-zinc-700 text-slate-400 px-1 py-0.5 rounded-md absolute right-2.5 top-1/2 -translate-y-1/2">
              ⌘K
            </span>
          </div>
        </div>

        <div className="flex text-xs text-center font-bold">
          <button
            onClick={() => setChatSubTab("All")}
            className={`flex-1 py-3 text-slate-600 dark:text-zinc-400 border-b-2 ${
              chatSubTab === "All" ? "border-emerald-500 text-emerald-500 font-bold" : "border-transparent"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setChatSubTab("Trips")}
            className={`flex-1 py-3 text-slate-600 dark:text-zinc-400 border-b-2 ${
              chatSubTab === "Trips" ? "border-emerald-500 text-emerald-500 font-bold" : "border-transparent"
            }`}
          >
            Trips
          </button>
        </div>

        <div className="flex-grow overflow-y-auto p-2 space-y-1">
          {filteredSessions.length === 0 ? (
            <div className="py-12 text-center text-slate-400 dark:text-zinc-500 space-y-3">
              <span className="material-symbols-outlined text-[32px] block">chat_bubble</span>
              <p className="text-xs">No Chat History</p>
              <button onClick={startNewChat} className="text-emerald-500 hover:underline text-xs font-bold">
                + New Chat
              </button>
            </div>
          ) : (
            filteredSessions.map((s) => {
              const active = s.id === activeSessionId;
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveSessionId(s.id)}
                  className={`w-full text-left p-3 rounded-xl transition-all block ${
                    active
                      ? "bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/10"
                      : "hover:bg-slate-50 dark:hover:bg-zinc-800"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <p className={`text-xs font-bold truncate ${active ? "text-emerald-600" : "text-slate-700 dark:text-zinc-300"}`}>
                      {s.title}
                    </p>
                    <span className="text-[9px] text-slate-400 ml-1 shrink-0">{s.timestamp}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 truncate mt-1">
                    {s.messages.length > 0 ? s.messages[s.messages.length - 1].text : "Empty Chat"}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* CENTER PANEL: Main chat area */}
      <div className="flex-grow flex flex-col h-full bg-white dark:bg-zinc-950 relative">

        {/* Top bar */}
        <div className="h-16 px-6 flex justify-between items-center bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md shrink-0 shadow-[0_1px_3px_rgba(0,0,0,0.01)]">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <h1 className="font-bold text-slate-800 dark:text-white text-sm">
              {activeSession ? activeSession.title : "New Chat"}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate("/dashboard/home")}
              className="hidden sm:inline-flex items-center gap-1 border border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 text-xs px-3 py-1.5 rounded-full hover:bg-slate-50 dark:hover:bg-zinc-800 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]">dashboard</span>
              <span>Create a Trip</span>
            </button>
            <button
              onClick={() => alert("Invite link copied to clipboard!")}
              className="hidden sm:inline-flex items-center gap-1 border border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 text-xs px-3 py-1.5 rounded-full hover:bg-slate-50 dark:hover:bg-zinc-800 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]">share</span>
              <span>Invite</span>
            </button>

            <div className="relative">
              <button
                onClick={() => setLangDropdown(!langDropdown)}
                className="flex items-center gap-1 text-slate-600 dark:text-zinc-400 text-xs border border-slate-200 dark:border-zinc-800 px-3 py-1.5 rounded-full hover:bg-slate-50 cursor-pointer"
              >
                <span>{selectedLang.flag}</span>
                <span>{selectedLang.name}</span>
                <span className="material-symbols-outlined text-[12px]">keyboard_arrow_down</span>
              </button>
              {langDropdown && (
                <div className="absolute right-0 top-9 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl py-1 shadow-xl z-50 text-xs w-28">
                  {[
                    { name: "English", flag: "🇺🇸" },
                    { name: "Nepali", flag: "🇳🇵" },
                    { name: "Spanish", flag: "🇪🇸" },
                    { name: "German", flag: "🇩🇪" },
                  ].map((l) => (
                    <button
                      key={l.name}
                      onClick={() => { setSelectedLang(l); setLangDropdown(false); }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-zinc-800 block"
                    >
                      {l.flag} &nbsp; {l.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Messages body */}
        <div className="flex-grow overflow-y-auto p-6 space-y-6">
          {!activeSession || activeSession.messages.length === 0 ? (
            <div className="max-w-2xl mx-auto py-12 space-y-8">
              <div className="space-y-2">
                <h1 className="text-3xl font-display font-black leading-tight text-slate-800 dark:text-slate-100">
                  Hey there, <span className="text-emerald-500">{user?.name || "Traveler"}</span>
                </h1>
                <p className="text-2xl font-bold text-slate-700 dark:text-zinc-200">
                  Where would you like to go?
                </p>
                <p className="text-sm text-slate-500 dark:text-zinc-400">
                  I'm here to assist you in planning your experience. Ask me anything travel related.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {currentSuggestedPrompts.map((card, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectSuggestion(card.prompt)}
                    className="w-full p-4 border border-slate-200 dark:border-zinc-800 rounded-2xl text-left bg-white dark:bg-zinc-900 hover:border-emerald-500 hover:bg-emerald-500/5 transition-all text-sm group cursor-pointer"
                  >
                    <div className="flex gap-4 items-start">
                      <div className="p-2.5 bg-slate-50 dark:bg-zinc-800 rounded-xl text-slate-500 group-hover:text-emerald-500 group-hover:bg-emerald-500/10">
                        <span className="material-symbols-outlined text-[20px]">{card.icon}</span>
                      </div>
                      <div>
                        <p className="font-bold text-slate-800 dark:text-zinc-100 group-hover:text-emerald-600 transition-colors">
                          {card.title}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-zinc-400 mt-1 leading-relaxed">
                          {card.desc}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={() => {}}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-emerald-500 text-xs font-semibold cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">refresh</span>
                <span>Refresh Prompt</span>
              </button>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6">
              {activeSession.messages.map((msg) => {
                const isUser = msg.sender === "user";
                return (
                  <div key={msg.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                    <div className="max-w-[85%] space-y-1">
                      <div
                        className={`p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? "bg-slate-900 dark:bg-zinc-800 text-white dark:text-zinc-100"
                            : "bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-200"
                        }`}
                      >
                        {msg.text}
                      </div>

                      {/* Flight cards */}
                      {msg.flight_options && msg.flight_options.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
                          {msg.flight_options.map((f: any, i: number) => (
                            <div key={i} className="p-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl text-xs space-y-2 shadow-sm">
                              <div className="flex justify-between items-start">
                                <div>
                                  <p className="font-bold text-slate-800 dark:text-zinc-100">{f.airline}</p>
                                  <p className="text-[10px] text-slate-400 mt-0.5">{f.flight_number}</p>
                                </div>
                                <span className="font-black text-emerald-600 text-sm">${f.price}</span>
                              </div>
                              <div className="flex justify-between text-slate-400 text-[10px]">
                                <span>{f.stops}</span>
                                <span>{f.duration}</span>
                              </div>
                              <button
                                onClick={() => handleBookOption("flight", `${f.airline} - ${f.flight_number}`, f.price)}
                                className="w-full py-1.5 mt-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-bold"
                              >
                                Book Flight
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Hotel cards */}
                      {msg.hotel_options && msg.hotel_options.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
                          {msg.hotel_options.map((h: any, i: number) => (
                            <div key={i} className="p-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl text-xs space-y-2 shadow-sm">
                              <div className="flex justify-between items-start">
                                <div>
                                  <p className="font-bold text-slate-800 dark:text-zinc-100">{h.name}</p>
                                  <p className="text-[10px] text-slate-400 dark:text-zinc-400 mt-0.5">{h.area}</p>
                                </div>
                                <span className="font-black text-emerald-600 text-sm">
                                  ${h.price}<span className="text-[9px] font-normal text-slate-400">/n</span>
                                </span>
                              </div>
                              <div className="flex items-center gap-1 text-[10px] text-amber-500">
                                <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                <span>{h.rating} Rating</span>
                              </div>
                              <p className="text-[10px] text-slate-500 dark:text-zinc-300 line-clamp-2 leading-relaxed">{h.description}</p>
                              <button
                                onClick={() => handleBookOption("hotel", h.name, h.price)}
                                className="w-full py-1.5 mt-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-bold"
                              >
                                Book Lodging
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <span className="text-[9px] text-slate-400 block text-right pr-2">
                        {msg.timestamp}
                      </span>
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-4 rounded-2xl flex gap-1.5 items-center">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce"></span>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "0.2s" }}></span>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "0.4s" }}></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="p-4 space-y-3 shrink-0">
          <div className="max-w-2xl mx-auto flex flex-wrap gap-2 text-xs">
            {/* Where pill */}
            <div className="relative">
              <button
                onClick={() => setShowWhereInput(!showWhereInput)}
                className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 px-3 py-1.5 rounded-full hover:border-emerald-500 flex items-center gap-1"
              >
                <span>+ Where</span>
              </button>
              {showWhereInput && (
                <div className="absolute bottom-10 left-0 bg-white dark:bg-zinc-900 p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 shadow-xl z-50 flex gap-2 w-56">
                  <input
                    type="text"
                    placeholder="Where to?"
                    className="border-none text-xs bg-slate-50 dark:bg-zinc-800 p-1 rounded-md w-full focus:outline-none"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setInputText((prev) => `${prev} Destination: ${(e.target as HTMLInputElement).value}. `);
                        setShowWhereInput(false);
                      }
                    }}
                  />
                </div>
              )}
            </div>

            {/* When pill */}
            <div className="relative">
              <button
                onClick={() => setShowWhenInput(!showWhenInput)}
                className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 px-3 py-1.5 rounded-full hover:border-emerald-500 flex items-center gap-1"
              >
                <span>+ When</span>
              </button>
              {showWhenInput && (
                <div className="absolute bottom-10 left-0 bg-white dark:bg-zinc-900 p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 shadow-xl z-50 flex gap-2 w-56">
                  <input
                    type="text"
                    placeholder="e.g. Mar 30 for 10 days"
                    className="border-none text-xs bg-slate-50 dark:bg-zinc-800 p-1 rounded-md w-full focus:outline-none"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setInputText((prev) => `${prev} Dates: ${(e.target as HTMLInputElement).value}. `);
                        setShowWhenInput(false);
                      }
                    }}
                  />
                </div>
              )}
            </div>

            {/* Travelers pill */}
            <div className="relative">
              <button
                onClick={() => setShowTravelersInput(!showTravelersInput)}
                className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 px-3 py-1.5 rounded-full hover:border-emerald-500 flex items-center gap-1"
              >
                <span>+ Travelers</span>
              </button>
              {showTravelersInput && (
                <div className="absolute bottom-10 left-0 bg-white dark:bg-zinc-900 p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 shadow-xl z-50 flex gap-2 w-56">
                  <input
                    type="text"
                    placeholder="e.g. solo, family, 2 people"
                    className="border-none text-xs bg-slate-50 dark:bg-zinc-800 p-1 rounded-md w-full focus:outline-none"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setInputText((prev) => `${prev} Travelers: ${(e.target as HTMLInputElement).value}. `);
                        setShowTravelersInput(false);
                      }
                    }}
                  />
                </div>
              )}
            </div>

            {/* Budget pill */}
            <div className="relative">
              <button
                onClick={() => setShowBudgetInput(!showBudgetInput)}
                className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 px-3 py-1.5 rounded-full hover:border-emerald-500 flex items-center gap-1"
              >
                <span>+ Budget</span>
              </button>
              {showBudgetInput && (
                <div className="absolute bottom-10 left-0 bg-white dark:bg-zinc-900 p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 shadow-xl z-50 flex gap-2 w-56">
                  <input
                    type="text"
                    placeholder={`e.g. Max $${budget}`}
                    className="border-none text-xs bg-slate-50 dark:bg-zinc-800 p-1 rounded-md w-full focus:outline-none"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setInputText((prev) => `${prev} Budget: $${(e.target as HTMLInputElement).value}. `);
                        setShowBudgetInput(false);
                      }
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="max-w-2xl mx-auto flex items-center gap-3 bg-slate-100 dark:bg-zinc-900 p-3 rounded-2xl border border-slate-200 dark:border-zinc-800">
            <button
              onClick={() => alert("Attachment upload coming soon!")}
              className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Ask Travora anything about your trip..."
              className="flex-grow bg-transparent text-sm text-slate-800 dark:text-white focus:outline-none"
            />

            <div className="flex items-center gap-2">
              <button
                onClick={() => alert("Voice assistant coming soon!")}
                className="p-1.5 text-slate-400 hover:text-emerald-500 shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]">mic</span>
              </button>
              <button
                onClick={() => sendMessage()}
                disabled={loading || !inputText.trim()}
                className="w-10 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Discovery sidebar */}
      <div className="hidden xl:flex flex-col w-[340px] bg-slate-50 dark:bg-zinc-950 p-6 space-y-8 overflow-y-auto h-full">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">Trending Destinations</h3>
            <button
              onClick={() => navigate("/dashboard/explore")}
              className="text-xs bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-500 px-3 py-1.5 rounded-lg shadow-sm font-semibold hover:border-emerald-500 cursor-pointer"
            >
              Explore
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { name: "Vancouver, Canada", img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBsitkfbx75E7dcaFUMvbIIb0MORT34vMz9lq3X1Og2fuM4H88iTmpOXh1gMY6cXGKmTJG3jAxV3437FpMJzuHeJTEgFsgL0EM39m6xwhm4TcD8HKAXsen2souGpgjjUu8rPznK2kIQxe90jIkjgMuZZUnAN9bF9KJfKm4p8mp9UAEinl697Y3oNhlX2_qj3hzBbPou3kOMQ_ScNsnSr8vzxNO4kwMxPf9C9ZjsSPxDWIt9N4paLGV_SS4PDGd_3fD2Rk4cPvinAjBq" },
              { name: "Venezia, Italy", img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCMG-1t_SlnoYDdKK5IpmaU6p8On9eQ9OI0UC0nZKQYoIIrSUILwvE-b5NZBHTVKsLM317wwDX2-Kb7NmKM4Zt57A9UP2szdb0qVB2XhHhOFw4OBiGUVV70sZTstMSir1sqsoJO1OYFSwR24aJEyBYoleCsTX71pBXwMk4aJJ6VSHTBYD0io3NkI07Fdrk1-qDRbGUUAvp4OC54B0lH6UkwKcfPLVPhh4pfBsKTSiHXSzBwTdTUkoAb8el159OoMWjyMAJfdUcq50a2" },
            ].map((dest, i) => (
              <div key={i} className="group rounded-2xl overflow-hidden bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-2 shadow-sm flex flex-col justify-between">
                <img src={dest.img} alt={dest.name} referrerPolicy="no-referrer" className="w-full h-24 object-cover rounded-xl group-hover:scale-105 transition-transform" />
                <p className="text-[10px] font-bold text-slate-800 dark:text-zinc-200 mt-2 truncate">{dest.name}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm">Get inspiration</h3>
            <button
              onClick={() => navigate("/dashboard/explore")}
              className="text-xs bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-500 px-3 py-1.5 rounded-lg shadow-sm font-semibold hover:border-emerald-500 cursor-pointer"
            >
              Explore
            </button>
          </div>
          <div className="space-y-3">
            {[
              { title: "New Year's Eve in NY City", excerpt: "Ring in the new year with iconic moments...", img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBzecZ2E_uWYXX2EH78K-aZWFMOviXF0HCNl5lPYnDY73lIGNT-dtggAF0piuIcMkIeAoYvvEUzMcn3i-dK9MC8llmDpEKDUKRfRLgImw56PZf-RhD4SPjw3i8gqZ0d97DcJbfvWBb-qDI8FYlMCbp-rm1pCMca9hebdRk4qq3GNLFNDA0BuzrW5ng2uREcyhYLS8wjQ7GtsSg6pFjT7wBaVE3EK0GZ6j0xysUQuLHjFFdtfuY3rrhTHRxYTFSYRq0T0gjsEDmHlYGM" },
              { title: "6 best ryokans in Japan", excerpt: "Enjoy hot spring baths and multi-course meals", img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCY-Pkt1OksYt3e1U7n_fD146QtJHk7AVb_Vnx7Z35usOqUPPsYofSt_lqgf_zuVlFibEwEmjmm3fvyLNbIiuKkcPDwefm02UfoSIDLh4vkfbUcfwvxbjWcm7FS6Eh0ue2SPIliU2Exnbrm2u4IlIjMtxs_gzqUEI-YJEc1ToavwWVhgEuuc4EiJXAwggfMuInm6XfBsQ4yxUfV7jhW4f5_dG_l5XMvD8kEnQQVXzqfcdSvLMhlWed6LJxYZb11Mo2TA3hCM8QHSVUB" },
            ].map((art, i) => (
              <div key={i} className="group flex gap-3 p-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-sm hover:border-emerald-500 transition-all text-xs">
                <img src={art.img} alt={art.title} referrerPolicy="no-referrer" className="w-16 h-16 object-cover rounded-xl" />
                <div className="overflow-hidden flex flex-col justify-center">
                  <h4 className="font-bold text-slate-800 dark:text-zinc-200 truncate">{art.title}</h4>
                  <p className="text-[10px] text-slate-400 line-clamp-2 mt-1 leading-relaxed">{art.excerpt}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
};
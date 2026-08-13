import React, { useState } from "react";
import { Expense } from "../types";
import { exportItineraryToPdf } from "../utils/itineraryPdf";
import { SmartPackingChecklist } from "./SmartPackingChecklist";
import { JourneyMap } from "./JourneyMap";
import { getUserEmail } from "../lib/user";

export interface TimelineBooking {
  id: string;
  day: number;
  date: string;
  type: "flight" | "lodging";
  title: string;
  desc: string;
  time: string;
  amount: number;
  status: "Confirmed" | "Active" | "Boarding" | "Scheduled" | "Booked";
  emoji: string;
  confirmationCode?: string;
  extraDetails?: {
    carrier?: string;
    gate?: string;
    seat?: string;
    duration?: string;
    roomType?: string;
    nights?: number;
    checkIn?: string;
    climateHint?: string;
  };
}

interface ActiveJourneyTimelineProps {
  expenses: Expense[];
  onRefreshExpenses: () => void;
}

const DEFAULT_TIMELINE_EVENTS: TimelineBooking[] = [
  {
    id: "leg-1",
    day: 1,
    date: "2026-05-28",
    type: "flight",
    title: "Transatlantic Outbound: SFO to ATH",
    desc: "United Airlines UA 124 • Confirmed",
    time: "08:15 AM - 04:30 PM (+1)",
    amount: 1120.00,
    status: "Confirmed",
    emoji: "✈️",
    confirmationCode: "UA-993XZ1",
    extraDetails: {
      carrier: "United Airlines (Boeing 777-300ER)",
      gate: "G12 (SFO Intl)",
      seat: "14A (Window)",
      duration: "11h 15m (Non-stop)",
      climateHint: "Cool summer weather in Athens. Highs around 27°C (81°F)."
    }
  },
  {
    id: "leg-2",
    day: 2,
    date: "2026-05-29",
    type: "lodging",
    title: "Sovereign Heritage Check-In: Hotel Grande Bretagne",
    desc: "Constitution Square, Athens • 2 Nights Luxury Stay",
    time: "Check-in from 03:00 PM",
    amount: 680.00,
    status: "Active",
    emoji: "🏨",
    confirmationCode: "ATH-GB892",
    extraDetails: {
      roomType: "Classic Acropolis View Double Room",
      nights: 2,
      checkIn: "Flexible Check-In (Connoisseur Privileges)",
      climateHint: "Rooftop poolside breakfast overlooking the Parthenon included."
    }
  },
  {
    id: "leg-3",
    day: 4,
    date: "2026-05-31",
    type: "flight",
    title: "Island Hopper Transit: ATH to JTR",
    desc: "Aegean Airlines OA 350 • Boarding Pass Ready",
    time: "10:15 AM - 11:00 AM Direct",
    amount: 215.50,
    status: "Confirmed",
    emoji: "✈️",
    confirmationCode: "AG-320KP8",
    extraDetails: {
      carrier: "Aegean Airlines (Airbus A320neo)",
      gate: "B4 (Athens Terminal 1)",
      seat: "08C (Aisle)",
      duration: "45m",
      climateHint: "Sunny island climate, pleasant coastal breezes."
    }
  },
  {
    id: "leg-4",
    day: 4,
    date: "2026-05-31",
    type: "lodging",
    title: "Seaview Suite Check-In: Amari Vouliagmeni Hotel",
    desc: "Santorini caldera cliffside • 4 Nights Premium Studio",
    time: "Check-in from 02:00 PM",
    amount: 842.00,
    status: "Confirmed",
    emoji: "🏨",
    confirmationCode: "JTR-AM842",
    extraDetails: {
      roomType: "Infinity Plunge Pool Sunset View Suite",
      nights: 4,
      checkIn: "24/7 Front Desk concierge support",
      climateHint: "Spectacular sunset photography window between 07:45 PM and 08:20 PM."
    }
  },
  {
    id: "leg-5",
    day: 8,
    date: "2026-06-04",
    type: "flight",
    title: "Return Transfer: JTR to ATH",
    desc: "Sky Express GQ 320 • Eco Cabin",
    time: "04:15 PM - 05:00 PM Direct",
    amount: 145.00,
    status: "Scheduled",
    emoji: "✈️",
    confirmationCode: "SE-411LQ2",
    extraDetails: {
      carrier: "Sky Express (ATR 72-600)",
      gate: "A1 (JTR regional)",
      seat: "18E (Standard)",
      duration: "45m",
      climateHint: "Short transfer jump. Light snacks served onboard."
    }
  },
  {
    id: "leg-6",
    day: 8,
    date: "2026-06-04",
    type: "lodging",
    title: "Boutique Check-In: Acropolis View Studio",
    desc: "Athens Plaka Old Town • 2 Nights Cozy Attic",
    time: "Check-in from 03:00 PM",
    amount: 320.00,
    status: "Booked",
    emoji: "🏨",
    confirmationCode: "ATH-PL320",
    extraDetails: {
      roomType: "Acropolis Penthouse Studio Loft",
      nights: 2,
      checkIn: "Smart Keypad Code entry (sent on day of arrival)",
      climateHint: "Walking distance to historical Roman Agora and fine Plaka bistros."
    }
  }
];

export const ActiveJourneyTimeline: React.FC<ActiveJourneyTimelineProps> = ({
  expenses,
  onRefreshExpenses,
}) => {
  const [filter, setFilter] = useState<"all" | "flight" | "lodging">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    type: "flight" as "flight" | "lodging",
    date: "2026-06-01",
    amount: "150",
    time: "12:00 PM - 01:30 PM",
    carrierOrNights: "",
    status: "Confirmed" as any,
  });
  const [submitLoading, setSubmitLoading] = useState(false);

  const handleExportPdf = () => {
    const totalSpent = timelineEvents.reduce((acc, current) => acc + current.amount, 0);
    exportItineraryToPdf(timelineEvents, totalSpent);
  };

  // Construct dynamic list by merging default events with user's custom-booked expenses
  const getTimelineData = (): TimelineBooking[] => {
    const list = [...DEFAULT_TIMELINE_EVENTS];

    expenses.forEach((exp) => {
      // Avoid double counting list elements
      const isDuplicate = DEFAULT_TIMELINE_EVENTS.some(
        (e) =>
          e.title.toLowerCase().includes(exp.description.toLowerCase()) ||
          exp.description.toLowerCase().includes(e.title.toLowerCase())
      );

      const isRelevant =
        exp.category === "Lodging" ||
        exp.category === "Flight" ||
        exp.category === "Transportation" ||
        exp.description.toLowerCase().includes("flight") ||
        exp.description.toLowerCase().includes("hotel") ||
        exp.description.toLowerCase().includes("booked");

      if (!isDuplicate && isRelevant) {
        const isHotelType =
          exp.category === "Lodging" ||
          exp.description.toLowerCase().includes("hotel") ||
          exp.description.toLowerCase().includes("resort") ||
          exp.description.toLowerCase().includes("stay");

        // Calculate dynamic day (offset from May 28)
        const dateDiff = Math.ceil(
          (new Date(exp.date).getTime() - new Date("2026-05-28").getTime()) /
            (1000 * 60 * 60 * 24)
        );
        const tourDay = Math.max(1, Math.min(10, dateDiff + 1));

        list.push({
          id: exp.id,
          day: tourDay,
          date: exp.date,
          type: isHotelType ? "lodging" : "flight",
          title: exp.description,
          desc: isHotelType ? "Custom Booked Accommodation" : "Custom Booked Transit Flight",
          time: isHotelType ? "Check-in from 03:00 PM" : "Departure TBD",
          amount: exp.amount,
          status: "Booked",
          emoji: exp.emoji || (isHotelType ? "🏨" : "✈️"),
          confirmationCode: "TRV-" + exp.id.slice(-5).toUpperCase(),
          extraDetails: {
            carrier: isHotelType ? undefined : "Custom Scheduled Transport",
            roomType: isHotelType ? "Standard Room Accommodation" : undefined,
            climateHint: "Logged via Travora Ledger Portal.",
          },
        });
      }
    });

    // Sort chronologically by date first, then by day
    return list
      .filter((e) => filter === "all" || e.type === filter)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  const timelineEvents = getTimelineData();

  const handleToggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.amount) return;

    setSubmitLoading(true);
    try {
      const isHotel = formData.type === "lodging";
      const payload = {
        category: isHotel ? "Lodging" : "Flight",
        emoji: isHotel ? "🏨" : "✈️",
        description: formData.title,
        amount: parseFloat(formData.amount) || 0,
        currency: "USD",
        date: formData.date,
        email: getUserEmail(),
      };

      const res = await fetch("/api/budget/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        onRefreshExpenses();
        setIsAdding(false);
        setFormData({
          title: "",
          type: "flight",
          date: "2026-06-01",
          amount: "150",
          time: "12:00 PM - 01:30 PM",
          carrierOrNights: "",
          status: "Confirmed",
        });
      }
    } catch (err) {
      console.error("Failed to add booking timeline event:", err);
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 shadow-sm space-y-6 transition-all duration-300">
      
      {/* Header Container */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-500 uppercase tracking-widest block mb-0.5">Chronology Tracker</span>
          <h3 className="font-display font-black text-slate-800 dark:text-zinc-100 text-lg">Active Journey Timeline</h3>
          <p className="text-[11px] text-slate-400 dark:text-zinc-500">Chronological calendar of booked flights and lodgings for Cyclades.</p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Filters */}
          <div className="bg-slate-50 dark:bg-zinc-800/60 p-1 rounded-xl flex items-center">
            {(["all", "flight", "lodging"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilter(t)}
                className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg capitalize transition-all cursor-pointer ${
                  filter === t
                    ? "bg-white dark:bg-zinc-700 text-slate-800 dark:text-zinc-200 shadow-sm"
                    : "text-slate-450 dark:text-zinc-500 hover:text-slate-750 dark:hover:text-zinc-300"
                }`}
              >
                {t === "all" ? "All" : t === "flight" ? "Flights ✈️" : "Lodgings 🏨"}
              </button>
            ))}
          </div>

          {/* PDF Export Button */}
          <button
            onClick={handleExportPdf}
            className="cursor-pointer h-8 px-3 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white font-bold text-[10px] flex items-center gap-1.5 transition-all shadow-sm active:scale-95"
            title="Export itinerary to a beautifully-formatted offline PDF"
          >
            <span className="material-symbols-outlined text-[15px]">download_for_offline</span>
            <span>Export PDF</span>
          </button>

          {/* Quick inline button */}
          <button
            onClick={() => setIsAdding(!isAdding)}
            className={`cursor-pointer w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
              isAdding
                ? "bg-rose-50 dark:bg-rose-950/20 text-rose-500 rotate-45"
                : "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400"
            }`}
            title="Log custom booking directly to timeline"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
          </button>
        </div>
      </div>

      {/* Interactive Journey Route Vector Map */}
      <JourneyMap
        timelineEvents={timelineEvents}
        activeEventId={expandedId}
        onEventClick={handleToggleExpand}
      />

      {/* Adding Booking Inline Panel */}
      {isAdding && (
        <form onSubmit={handleSubmit} className="p-5 bg-slate-50 dark:bg-zinc-800/60 rounded-2xl animate-fade-in space-y-4 text-xs font-sans text-slate-700 dark:text-zinc-350">
          <div className="flex items-center justify-between pb-1">
            <h4 className="font-bold text-slate-800 dark:text-white">Quick Log Booking</h4>
            <span className="text-[10px] text-slate-400 uppercase font-bold text-emerald-600">Syncs immediately with budget ledger</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Booking Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                className="w-full bg-white dark:bg-zinc-800 border-none outline-none py-2 px-3 rounded-lg text-slate-800 dark:text-zinc-200 shadow-sm focus:ring-1 focus:ring-emerald-500"
              >
                <option value="flight">Flight Transit (✈️)</option>
                <option value="lodging">Hotel / Lodging (🏨)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Carrier Flight / Hotel Name</label>
              <input
                type="text"
                required
                placeholder={formData.type === "flight" ? "Aegean OA 324" : "Belvedere Mykonos Luxury Resort"}
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full bg-white dark:bg-zinc-800 border-none outline-none py-2 px-3 rounded-lg text-slate-800 dark:text-zinc-200 shadow-sm focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Shed Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full bg-white dark:bg-zinc-800 border-none outline-none py-1.5 px-3 rounded-lg text-slate-800 dark:text-zinc-250 shadow-sm focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Amount (USD)</label>
              <input
                type="number"
                required
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full bg-white dark:bg-zinc-800 border-none outline-none py-1.5 px-3 rounded-lg text-slate-800 dark:text-zinc-250 shadow-sm focus:ring-1 focus:ring-emerald-500 font-mono"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Time Schedule Slot</label>
              <input
                type="text"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                placeholder="10:00 AM - 12:45 PM"
                className="w-full bg-white dark:bg-zinc-800 border-none outline-none py-1.5 px-3 rounded-lg text-slate-800 dark:text-zinc-250 shadow-sm focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3.5 py-1.5 bg-slate-200 dark:bg-zinc-750 hover:bg-slate-250 dark:hover:bg-zinc-700 text-slate-650 dark:text-zinc-300 font-bold rounded-lg transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitLoading}
              className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold rounded-lg transition-all shadow-md flex items-center gap-1.5"
            >
              {submitLoading ? (
                <span>Syncing...</span>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[15px]">send</span>
                  <span>Add to Timeline</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Chronological List of Cards with left vector connection path line */}
      <div className="relative pl-1">
        {timelineEvents.length === 0 ? (
          <div className="py-12 text-center text-slate-400 dark:text-zinc-500 space-y-2">
            <span className="material-symbols-outlined text-4xl">travel_explore</span>
            <p className="text-xs">No flights or hotels match your selected filter. Clear filters or add logs!</p>
          </div>
        ) : (
          <div className="space-y-6 relative">
            
            {/* Elegant Continuous Journey Vector Line (No harsh white boundary border) */}
            <div className="absolute left-[15px] top-6 bottom-6 w-0.5 bg-gradient-to-b from-emerald-500/20 via-teal-500/10 to-transparent pointer-events-none"></div>

            {timelineEvents.map((evt, idx) => {
              const isExpanded = expandedId === evt.id;
              
              // Define tag and indicator coloring
              const isFlight = evt.type === "flight";
              const tagBg = isFlight
                ? "bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400"
                : "bg-teal-50 dark:bg-teal-950/20 text-teal-600 dark:text-teal-400";
              
              const statusColors: any = {
                Confirmed: "bg-emerald-500 text-white",
                Active: "bg-emerald-500 text-white animate-pulse",
                Boarding: "bg-amber-500 text-white",
                Scheduled: "bg-slate-400 text-slate-150",
                Booked: "bg-sky-500 text-white"
              };

              return (
                <div key={evt.id} className="relative pl-10 group animate-fade-in-up">
                  
                  {/* Milestones Halo Circle Ring index */}
                  <div className="absolute left-0 top-1.5 w-[32px] h-[32px] rounded-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/60 flex items-center justify-center font-mono text-[9px] font-black group-hover:bg-emerald-500 group-hover:text-white group-hover:border-emerald-500 transition-all z-10 text-slate-500 dark:text-zinc-400">
                    D{evt.day}
                  </div>

                  {/* Main Voucher Timeline Card */}
                  <div
                    onClick={() => handleToggleExpand(evt.id)}
                    className={`cursor-pointer p-4 rounded-2xl bg-slate-50/50 dark:bg-zinc-800/40 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-all duration-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-[0_4px_12px_rgba(0,0,0,0.01)] ${
                      isExpanded ? "ring-1 ring-emerald-500/20 bg-slate-50 dark:bg-zinc-800" : ""
                    }`}
                  >
                    
                    {/* Event Description Core */}
                    <div className="space-y-1.5 flex-grow">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Event Category Type Ribbon */}
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 uppercase tracking-wider ${tagBg}`}>
                          <span>{evt.emoji}</span>
                          <span>{evt.type}</span>
                        </span>

                        {/* Event Schedule Code indicator card */}
                        {evt.confirmationCode && (
                          <span className="font-mono text-[9px] uppercase tracking-wider text-slate-400 dark:text-zinc-500 bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded-md">
                            {evt.confirmationCode}
                          </span>
                        )}

                        <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold font-mono">
                          {evt.date}
                        </span>
                      </div>

                      <h4 className="font-bold text-slate-800 dark:text-zinc-150 text-sm group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                        {evt.title}
                      </h4>

                      <p className="text-xs text-slate-500 dark:text-zinc-450 line-clamp-1">{evt.desc}</p>
                    </div>

                    {/* Leftside secondary stats with cost pricing and timeslots */}
                    <div className="flex sm:flex-col justify-between sm:justify-center items-center sm:items-end w-full sm:w-auto shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-zinc-800 gap-2">
                      <div className="text-left sm:text-right">
                        <span className="text-xs text-slate-450 dark:text-zinc-500 block font-semibold">{evt.time}</span>
                        <span className="text-sm font-black text-slate-800 dark:text-white font-mono mt-0.5 block">${evt.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>

                      {/* Pill booking verification badge */}
                      <span className={`text-[9px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full ${statusColors[evt.status] || "bg-slate-200 text-slate-600"}`}>
                        {evt.status}
                      </span>
                    </div>

                  </div>

                  {/* HIGH-FIDELITY DETAILED ACCORDION INFO (Gate details, room info, seat choices) */}
                  {isExpanded && (
                    <div className="mt-2.5 p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl animate-fade-in text-xs text-slate-600 dark:text-zinc-400 space-y-4 shadow-sm">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {isFlight ? (
                          <>
                            <div>
                              <p className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block mb-0.5">Carrier Transport</p>
                              <p className="font-bold text-slate-800 dark:text-zinc-200">{evt.extraDetails?.carrier || "N/A"}</p>
                            </div>
                            <div>
                              <p className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block mb-0.5">Terminal & Gate</p>
                              <p className="font-bold text-slate-800 dark:text-zinc-200 font-mono text-emerald-600">{evt.extraDetails?.gate || "A-TBD"}</p>
                            </div>
                            <div>
                              <p className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block mb-0.5 font-mono">Assigned Seat</p>
                              <p className="font-bold text-slate-800 dark:text-zinc-200 font-mono">{evt.extraDetails?.seat || "TBD (At Desk)"}</p>
                            </div>
                            <div>
                              <p className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block mb-0.5">Estimated Transit</p>
                              <p className="font-bold text-slate-800 dark:text-zinc-200">{evt.extraDetails?.duration || "N/A"}</p>
                            </div>
                          </>
                        ) : (
                          <>
                            <div>
                              <p className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block mb-0.5">Reserved Tier</p>
                              <p className="font-bold text-slate-800 dark:text-zinc-200">{evt.extraDetails?.roomType || "Standard Suite"}</p>
                            </div>
                            <div>
                              <p className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block mb-0.5">Length of Stay</p>
                              <p className="font-bold text-slate-800 dark:text-zinc-200 font-mono">{evt.extraDetails?.nights || 1} Nights</p>
                            </div>
                            <div className="col-span-2">
                              <p className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block mb-0.5">Reception Policy</p>
                              <p className="font-bold text-slate-800 dark:text-zinc-200">{evt.extraDetails?.checkIn || "Standard 03:00 PM Check-In"}</p>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Climate alert or Local Tips */}
                      {evt.extraDetails?.climateHint && (
                        <div className="pt-3 border-t border-slate-100 dark:border-zinc-800/80 flex gap-2 items-start text-[11px] select-none text-teal-600 dark:text-teal-400">
                          <span className="material-symbols-outlined text-[15px] mt-0.5 font-bold">info</span>
                          <p className="leading-tight"><span className="font-bold">Travora Destination Expert:</span> {evt.extraDetails.climateHint}</p>
                        </div>
                      )}
                    </div>
                  )}

                </div>
              );
            })}

          </div>
        )}
      </div>

      {/* Smart Packing Checklist Section */}
      <SmartPackingChecklist timelineEvents={timelineEvents} />

      {/* Aggregate metrics summary banner footer (No borders/lines) */}
      <div className="pt-3 flex flex-wrap justify-between items-center text-[10px] text-slate-400 select-none font-bold uppercase tracking-wider">
        <div className="flex gap-4">
          <span>Flights: {timelineEvents.filter((e) => e.type === "flight").length} Booked</span>
          <span>Lodgings: {timelineEvents.filter((e) => e.type === "lodging").length} Booked</span>
        </div>
        <div className="text-emerald-600 tracking-wide">
          Est. Active Transit Expense: ${timelineEvents.reduce((acc, current) => acc + current.amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      </div>

    </div>
  );
};

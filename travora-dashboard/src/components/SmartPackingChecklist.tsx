import React, { useState, useEffect } from "react";
import { TimelineBooking } from "./ActiveJourneyTimeline";

interface SmartPackingChecklistProps {
  timelineEvents: TimelineBooking[];
}

interface PackingItem {
  id: string;
  name: string;
  category: "essentials" | "clothing" | "gear" | "electronics";
  packed: boolean;
  smartReason?: string; // Reason why this recommendation was automatically generated
}

type ClimatePreset = "hot" | "windy" | "cool" | "rainy";
type TripTypePreset = "beach" | "sightseeing" | "hiking" | "luxury";

export const SmartPackingChecklist: React.FC<SmartPackingChecklistProps> = ({ timelineEvents }) => {
  // Safe default preset deduction from existing timeline bookings
  const detectInitialClimate = (): ClimatePreset => {
    const hasSummerHint = timelineEvents.some(
      (e) =>
        e.extraDetails?.climateHint?.toLowerCase().includes("summer") ||
        e.extraDetails?.climateHint?.toLowerCase().includes("sunny") ||
        e.extraDetails?.climateHint?.toLowerCase().includes("hot")
    );
    if (hasSummerHint) return "hot";
    
    const hasWindyHint = timelineEvents.some(
      (e) =>
        e.extraDetails?.climateHint?.toLowerCase().includes("breeze") ||
        e.extraDetails?.climateHint?.toLowerCase().includes("wind")
    );
    if (hasWindyHint) return "windy";

    return "hot"; // default gorgeous Cyclades summer
  };

  const detectInitialTripType = (): TripTypePreset => {
    const hasLuxury = timelineEvents.some(
      (e) =>
        e.title.toLowerCase().includes("luxury") ||
        e.title.toLowerCase().includes("sovereign") ||
        e.title.toLowerCase().includes("grande bretagne")
    );
    if (hasLuxury) return "luxury";

    const hasTemple = timelineEvents.some(
      (e) =>
        e.title.toLowerCase().includes("acropolis") ||
        e.title.toLowerCase().includes("athens") ||
        e.title.toLowerCase().includes("roman agora")
    );
    if (hasTemple) return "sightseeing";

    return "beach"; // default to island hopper beach
  };

  const [climate, setClimate] = useState<ClimatePreset>(detectInitialClimate());
  const [tripType, setTripType] = useState<TripTypePreset>(detectInitialTripType());
  const [items, setItems] = useState<PackingItem[]>([]);
  const [customItemName, setCustomItemName] = useState("");
  const [customCategory, setCustomCategory] = useState<PackingItem["category"]>("essentials");
  const [showOnlyUnpacked, setShowOnlyUnpacked] = useState(false);

  // Re-generate list on climate or trip nature changes
  useEffect(() => {
    // 1. Static base essentials (standard for travel logs)
    const baseItems: PackingItem[] = [
      { id: "e1", name: "Passport & ID", category: "essentials", packed: false, smartReason: "Mandatory international flight verification" },
      { id: "e2", name: "Printed Flight & Hotel PDF Vouchers", category: "essentials", packed: false, smartReason: "Offline offline companion travel backup" },
      { id: "e3", name: "Credit cards & local Euro cash", category: "essentials", packed: false, smartReason: "For local Cyclades taxis & casual street cafes" },
      { id: "e4", name: "Medical insurance certificate", category: "essentials", packed: false, smartReason: "Always recommended for custom island travel hopping" },
      
      { id: "el1", name: "Universal Travel Plug Adapter", category: "electronics", packed: false, smartReason: "Type C/E standard electric configurations in Greece" },
      { id: "el2", name: "Heavy Duty Power Bank", category: "electronics", packed: false, smartReason: "Maintain offline travel ledger battery juice during ferry loops" },
      { id: "el3", name: "Multi-charging cables", category: "electronics", packed: false, smartReason: "Power up camera & phone on active transit steps" },
    ];

    // 2. Climate additions
    const climateAdditions: Record<ClimatePreset, PackingItem[]> = {
      hot: [
        { id: "c-hot-1", name: "Linen or cotton shirts", category: "clothing", packed: false, smartReason: "Excellent airflow protection in hot Athens daytime (27°C+)" },
        { id: "c-hot-2", name: "High-protection UV sunglasses", category: "clothing", packed: false, smartReason: "Substantial sunlight reflection on white Cyclades rocks" },
        { id: "c-hot-3", name: "Water-resistant High-SPF Sunscreen", category: "essentials", packed: false, smartReason: "Guard skin during exposed outdoor caldera ridge climbs" },
        { id: "c-hot-4", name: "Wide-brim straw hat", category: "clothing", packed: false, smartReason: "Shade protection against intense Aegean mid-day UV indices" },
      ],
      windy: [
        { id: "c-windy-1", name: "Lightweight weather windbreaker", category: "clothing", packed: false, smartReason: "Shield from strong northern Meltemi winds on ferry decks" },
        { id: "c-windy-2", name: "Tailored long pants / trousers", category: "clothing", packed: false, smartReason: "Keep warm during cool evening caldera sunset walks" },
        { id: "c-windy-3", name: "Moisturizing skin cream & chapstick", category: "essentials", packed: false, smartReason: "Prevent chapping from dry, brisk coastal sea winds" },
        { id: "c-windy-4", name: "High-grip hair accessories / bands", category: "clothing", packed: false, smartReason: "Practical asset for wind-exposed coastal vantage points" },
      ],
      cool: [
        { id: "c-cool-1", name: "Cozy knit crewneck sweater", category: "clothing", packed: false, smartReason: "Athens and high-altitude Plaka evening drops" },
        { id: "c-cool-2", name: "Sturdy closed denim or casual jacket", category: "clothing", packed: false, smartReason: "Layering piece for flexible comfort" },
        { id: "c-cool-3", name: "Comfy leather sneakers", category: "clothing", packed: false, smartReason: "Protects feet from damp or cooler cobblestone pavements" },
      ],
      rainy: [
        { id: "c-rainy-1", name: "Ultra-compact travel umbrella", category: "essentials", packed: false, smartReason: "Always keep in anti-theft shoulder bag" },
        { id: "c-rainy-2", name: "Waterproof outer shell rain slicker", category: "clothing", packed: false, smartReason: "Dry transit assurance across open outdoor transfers" },
        { id: "c-rainy-3", name: "Waterproof zip pouches", category: "gear", packed: false, smartReason: "Protect delicate vouchers and flight tickets from rain" },
      ]
    };

    // 3. Trip nature additions
    const tripTypeAdditions: Record<TripTypePreset, PackingItem[]> = {
      beach: [
        { id: "t-beach-1", name: "Quick-dry microfiber beach towel", category: "gear", packed: false, smartReason: "For spontaneous plunges in Santorini black sand beaches" },
        { id: "t-beach-2", name: "Two swimsuits / boardshorts", category: "clothing", packed: false, smartReason: "Ensure dry backup option for daily hotel plunge pools" },
        { id: "t-beach-3", name: "Waterproof dry bag (10L)", category: "gear", packed: false, smartReason: "Protects keys, wallet, & electronics during catamaran cruise tours" },
        { id: "t-beach-4", name: "Comfortable beach slide sandals", category: "clothing", packed: false, smartReason: "Heat-insulated footwear for crossing burning black shores" },
      ],
      sightseeing: [
        { id: "t-site-1", name: "Anatomical supportive walking shoes", category: "clothing", packed: false, smartReason: "Crucial for navigating steep, slippery marble ruins of Acropolis" },
        { id: "t-site-2", name: "Crossbody anti-theft shoulder pouch", category: "gear", packed: false, smartReason: "Deters pickpockets inside crowded Metro stations or Plaka lanes" },
        { id: "t-site-3", name: "Insulated refillable water container", category: "gear", packed: false, smartReason: "Stay hydrated during lengthy direct exposure museum walks" },
        { id: "t-site-4", name: "Pocket notepad & journaling pen", category: "essentials", packed: false, smartReason: "Capture reflections of ancient architectural history" },
      ],
      hiking: [
        { id: "t-hike-1", name: "Lugged trail runners or hiking boots", category: "clothing", packed: false, smartReason: "Excellent stone grip on Fira-to-Oia volcanic caldera trail" },
        { id: "t-hike-2", name: "Breathable athletic performance wear", category: "clothing", packed: false, smartReason: "Rapid moisture-wicking during strenuous hill climbs" },
        { id: "t-hike-3", name: "Hydration reservoir / bladders", category: "gear", packed: false, smartReason: "Continuous water supply throughout rugged paths without shops" },
        { id: "t-hike-4", name: "Compact wilderness first-aid kit", category: "essentials", packed: false, smartReason: "Safety resource for remote dirt paths & cliff side descents" },
      ],
      luxury: [
        { id: "t-lux-1", name: "Tailored blazer or cocktail dress", category: "clothing", packed: false, smartReason: "Chic requirement for elite Rooftop Grande Bretagne Michelin dining" },
        { id: "t-lux-2", name: "Signature premium sunglasses & cologne", category: "clothing", packed: false, smartReason: "Aesthetic fit for exclusive lounge caldera sunset settings" },
        { id: "t-lux-3", name: "High-end leather loafers or stylish heels", category: "clothing", packed: false, smartReason: "Polished footwear for smart-casual evening gatherings" },
        { id: "t-lux-4", name: "Portable garment travel steamer", category: "electronics", packed: false, smartReason: "Smooth out linen packing wrinkles before luxury check-ins" },
      ]
    };

    // Combine into localized master checklist
    const merged = [
      ...baseItems,
      ...climateAdditions[climate],
      ...tripTypeAdditions[tripType],
    ];

    // Restore completion states of items with matching names from current state if any
    const restored = merged.map(m => {
      const matchKey = items.find(existing => existing.name.toLowerCase() === m.name.toLowerCase());
      return matchKey ? { ...m, packed: matchKey.packed } : m;
    });

    setItems(restored);
  }, [climate, tripType]);

  const toggleItemPacked = (id: string) => {
    setItems(prev =>
      prev.map(item => (item.id === id ? { ...item, packed: !item.packed } : item))
    );
  };

  const addCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customItemName.trim()) return;

    const newItem: PackingItem = {
      id: `custom-${Date.now()}`,
      name: customItemName.trim(),
      category: customCategory,
      packed: false,
      smartReason: "Custom user-added individual item",
    };

    setItems(prev => [...prev, newItem]);
    setCustomItemName("");
  };

  const removePackingItem = (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
  };

  const clearPackedItems = () => {
    if (confirm("Reset packing progress? This will uncheck all packed items.")) {
      setItems(prev => prev.map(i => ({ ...i, packed: false })));
    }
  };

  const packedCount = items.filter(i => i.packed).length;
  const totalCount = items.length;
  const percentComplete = totalCount > 0 ? Math.round((packedCount / totalCount) * 105) : 100;

  // Let's split list for presentation category titles
  const categoriesList: { key: PackingItem["category"]; label: string; icon: string; bg: string; text: string }[] = [
    { key: "essentials", label: "Essentials & Documents", icon: "badge_critical_solid", bg: "bg-rose-50 dark:bg-rose-950/20", text: "text-rose-600 dark:text-rose-400" },
    { key: "clothing", label: "Appropriate Apparel", icon: "apparel", bg: "bg-teal-50 dark:bg-teal-950/20", text: "text-teal-600 dark:text-teal-400" },
    { key: "gear", label: "Activity Accessories", icon: "backpack", bg: "bg-blue-50 dark:bg-blue-950/20", text: "text-blue-600 dark:text-blue-400" },
    { key: "electronics", label: "Power & Electronics", icon: "charging_station", bg: "bg-amber-50 dark:bg-amber-950/20", text: "text-amber-600 dark:text-amber-450" },
  ];

  return (
    <div className="bg-slate-50/50 dark:bg-zinc-800/20 rounded-2xl p-5 border border-slate-100 dark:border-zinc-800/80 mt-6 space-y-6 animate-fade-in-up">
      {/* Visual Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <span className="material-symbols-outlined text-[16px] text-emerald-500 animate-pulse">check_box</span>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-500 uppercase tracking-widest">Aistudio Assist</span>
          </div>
          <h4 className="font-display font-black text-slate-800 dark:text-zinc-100 text-sm">Smart Packing Checklist Generator</h4>
          <p className="text-[10px] text-slate-400 dark:text-zinc-500">Heuristics-optimized baggage companion matching regional forecasts & tour target actions.</p>
        </div>

        {/* Clear control */}
        {totalCount > 0 && (
          <button
            onClick={clearPackedItems}
            className="text-[10px] font-bold text-slate-450 dark:text-zinc-500 hover:text-rose-500 dark:hover:text-rose-400 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[14px]">restart_alt</span>
            <span>Reset Progress</span>
          </button>
        )}
      </div>

      {/* Preset Pickers Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-xl p-4 shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
        {/* Climate Select */}
        <div className="space-y-2">
          <label className="text-[9px] uppercase tracking-wider font-bold text-slate-400 dark:text-zinc-500 block">Deducted Local Forecast Climate</label>
          <div className="grid grid-cols-4 gap-1.5">
            {([
              { key: "hot", label: "Sunny", icon: "wb_sunny" },
              { key: "windy", label: "Windy", icon: "air" },
              { key: "cool", label: "Cool", icon: "severe_cold" },
              { key: "rainy", label: "Rainy", icon: "rainy" }
            ] as const).map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setClimate(c.key)}
                className={`flex flex-col items-center justify-center p-2 rounded-lg gap-1 border transition-all cursor-pointer ${
                  climate === c.key
                    ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-600 dark:text-emerald-450 font-bold"
                    : "bg-slate-50 dark:bg-zinc-800 border-transparent text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-700"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">{c.icon}</span>
                <span className="text-[8px] tracking-tight">{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Trip Type selection */}
        <div className="space-y-2">
          <label className="text-[9px] uppercase tracking-wider font-bold text-slate-400 dark:text-zinc-500 block">Anticipated Vacation Profile Intent</label>
          <div className="grid grid-cols-4 gap-1.5">
            {([
              { key: "beach", label: "Beach", icon: "beach_access" },
              { key: "sightseeing", label: "Culture", icon: "temple_buddhist" },
              { key: "hiking", label: "Hiking", icon: "hiking" },
              { key: "luxury", label: "Luxury", icon: "local_dining" }
            ] as const).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTripType(t.key)}
                className={`flex flex-col items-center justify-center p-2 rounded-lg gap-1 border transition-all cursor-pointer ${
                  tripType === t.key
                    ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-600 dark:text-emerald-450 font-bold"
                    : "bg-slate-50 dark:bg-zinc-800 border-transparent text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-700"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">{t.icon}</span>
                <span className="text-[8px] tracking-tight">{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Progress Metric Bar Banner */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-600 dark:text-zinc-400 flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px] text-slate-400">luggage</span>
            <span>Packing Progress Meter:</span>
          </span>
          <span className="font-mono font-black text-slate-800 dark:text-white">
            {packedCount} / {totalCount} <span className="text-[10px] text-slate-400 font-normal">({percentComplete > 100 ? 100 : percentComplete}%)</span>
          </span>
        </div>
        
        {/* Progress track */}
        <div className="h-2 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden relative">
          <div
            style={{ width: `${Math.min(100, Math.max(5, (packedCount / (totalCount || 1)) * 100))}%` }}
            className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-500 rounded-full"
          ></div>
        </div>

        <div className="flex items-center justify-between pt-1">
          {/* Unpacked toggle */}
          <button
            onClick={() => setShowOnlyUnpacked(!showOnlyUnpacked)}
            className={`text-[9px] font-bold px-2 py-1 rounded-md transition-all cursor-pointer ${
              showOnlyUnpacked
                ? "bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400"
                : "bg-slate-100 dark:bg-zinc-800 text-slate-500"
            }`}
          >
            {showOnlyUnpacked ? "Showing Unpacked Only" : "Filter: All Suggestions"}
          </button>

          <span className="text-[8.5px] text-slate-400 dark:text-zinc-500 italic block">
            Items are retained during interactive planning session configurations.
          </span>
        </div>
      </div>

      {/* Categories & Interactive Checkboxes Grid */}
      <div className="space-y-4">
        {categoriesList.map((cat) => {
          const categoryItems = items.filter(
            (i) => i.category === cat.key && (!showOnlyUnpacked || !i.packed)
          );

          if (categoryItems.length === 0) return null;

          return (
            <div key={cat.key} className="space-y-2">
              {/* Category Subtitle Section */}
              <div className="flex items-center gap-2 pb-1 border-b border-slate-100 dark:border-zinc-800/60">
                <span className={`w-5 h-5 rounded flex items-center justify-center font-bold ${cat.bg} ${cat.text}`}>
                  <span className="material-symbols-outlined text-[13px]">{cat.key === "essentials" ? "gavel" : cat.key === "clothing" ? "styler" : cat.key === "gear" ? "backpack" : "hardware"}</span>
                </span>
                <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
                  {cat.label}
                </h5>
                <span className="text-[9.5px] font-mono font-semibold text-slate-400 ml-auto bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
                  {categoryItems.filter(ci => ci.packed).length} / {categoryItems.length}
                </span>
              </div>

              {/* Items List inside Category */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {categoryItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => toggleItemPacked(item.id)}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-all text-xs cursor-pointer select-none ${
                      item.packed
                        ? "bg-emerald-50/20 dark:bg-emerald-950/5 border-emerald-500/20 dark:border-emerald-500/10 text-slate-400 dark:text-zinc-500 line-through"
                        : "bg-white dark:bg-zinc-900 border-slate-100 dark:border-zinc-800 hover:border-emerald-500/40 text-slate-800 dark:text-zinc-200"
                    }`}
                  >
                    {/* Checkbox Icon Indicator */}
                    <span className={`material-symbols-outlined text-[17px] shrink-0 mt-0.5 transition-colors ${
                      item.packed ? "text-emerald-500" : "text-slate-300 dark:text-zinc-750"
                    }`}>
                      {item.packed ? "check_circle" : "radio_button_unchecked"}
                    </span>

                    {/* Text block */}
                    <div className="flex-grow space-y-0.5">
                      <span className="font-semibold block">{item.name}</span>
                      {item.smartReason && (
                        <span className="text-[9px] text-slate-450 dark:text-zinc-500 leading-tight block">
                          ⚡ {item.smartReason}
                        </span>
                      )}
                    </div>

                    {/* Remove Action Button for Custom Items */}
                    {item.id.startsWith("custom-") && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removePackingItem(item.id);
                        }}
                        className="text-slate-400 hover:text-rose-500 p-0.5 rounded cursor-pointer transition-colors shrink-0"
                        title="Delete custom item"
                      >
                        <span className="material-symbols-outlined text-[15px]">delete</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom User Packing Item Segment Form */}
      <form onSubmit={addCustomItem} className="flex flex-wrap sm:flex-nowrap gap-2 bg-white dark:bg-zinc-950/35 border border-slate-100 dark:border-zinc-800/80 p-3 rounded-xl">
        <div className="flex-grow min-w-[150px]">
          <input
            type="text"
            required
            placeholder="Add custom luggage item (e.g., Beach umbrella, Book)..."
            value={customItemName}
            onChange={(e) => setCustomItemName(e.target.value)}
            className="w-full text-xs font-medium bg-slate-55 dark:bg-zinc-850/50 py-1.5 px-3 rounded-lg text-slate-800 dark:text-zinc-200 placeholder-slate-400 dark:placeholder-zinc-650 outline-none focus:ring-1 focus:ring-emerald-500 border border-slate-150 dark:border-zinc-850"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Category Dropdown Selector */}
          <select
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value as any)}
            className="bg-slate-50 dark:bg-zinc-800 text-[10px] uppercase font-bold text-slate-600 dark:text-zinc-350 py-1.5 px-2.5 rounded-lg border-none outline-none cursor-pointer"
          >
            <option value="essentials">Doc / Essential</option>
            <option value="clothing">Clothing</option>
            <option value="gear">Gear / Accessory</option>
            <option value="electronics">Electronics</option>
          </select>

          <button
            type="submit"
            className="px-3.5 py-1.5 h-full rounded-lg bg-emerald-500 hover:bg-emerald-600 active:scale-95 transition-transform text-white font-bold text-[10px] flex items-center gap-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px]">add</span>
            <span>Add Item</span>
          </button>
        </div>
      </form>
    </div>
  );
};

import React, { useState, useMemo } from "react";
import { TimelineBooking } from "./ActiveJourneyTimeline";

interface JourneyMapProps {
  timelineEvents: TimelineBooking[];
  activeEventId: string | null;
  onEventClick: (id: string) => void;
}

interface MapNode {
  code: string;
  name: string;
  label: string;
  x: number;
  y: number;
  type: "hub" | "island" | "intl";
  emoji: string;
}

const COORDINATES: Record<string, MapNode> = {
  SFO: { code: "SFO", name: "San Francisco", label: "SFO Intl Airport", x: 45, y: 150, type: "intl", emoji: "✈️" },
  ATH: { code: "ATH", name: "Athens", label: "Eleftherios Venizelos ATH", x: 190, y: 90, type: "hub", emoji: "🏛️" },
  JTR: { code: "JTR", name: "Santorini", label: "Santorini Thira JTR", x: 310, y: 220, type: "island", emoji: "🌅" },
  JMK: { code: "JMK", name: "Mykonos", label: "Mykonos Airport JMK", x: 295, y: 155, type: "island", emoji: "🏖️" },
  HER: { code: "HER", name: "Crete", label: "Heraklion Crete HER", x: 300, y: 280, type: "island", emoji: "🏺" },
  JNX: { code: "JNX", name: "Naxos", label: "Naxos Airport JNX", x: 335, y: 185, type: "island", emoji: "⛵" },
  PAS: { code: "PAS", name: "Paros", label: "Paros Airport PAS", x: 285, y: 185, type: "island", emoji: "⛪" },
  MLO: { code: "MLO", name: "Milos", label: "Milos Airport MLO", x: 235, y: 210, type: "island", emoji: "🌋" },
};

export const JourneyMap: React.FC<JourneyMapProps> = ({
  timelineEvents,
  activeEventId,
  onEventClick,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  // Parse location nodes and dynamic travel links from current bookings
  const parsedData = useMemo(() => {
    const nodesInUse = new Set<string>();
    const legs: {
      eventId: string;
      from: string;
      to: string;
      title: string;
      type: "flight" | "lodging";
      day: number;
    }[] = [];

    timelineEvents.forEach((event) => {
      const text = (event.title + " " + event.desc).toLowerCase();
      const eventCodes: string[] = [];

      // Determine nodes mentioned
      if (text.includes("sfo") || text.includes("san francisco") || text.includes("transatlantic")) {
        eventCodes.push("SFO");
      }
      if (text.includes("ath") || text.includes("athens") || text.includes("vouliagmeni") || text.includes("acropolis") || text.includes("gretagne") || text.includes("plaka")) {
        eventCodes.push("ATH");
      }
      if (text.includes("jtr") || text.includes("santorini") || text.includes("caldera") || text.includes("oia") || text.includes("fira") || text.includes("voulyagmeni")) {
        eventCodes.push("JTR");
      }
      if (text.includes("jmk") || text.includes("mykonos")) {
        eventCodes.push("JMK");
      }
      if (text.includes("her") || text.includes("crete") || text.includes("heraklion") || text.includes("chania")) {
        eventCodes.push("HER");
      }
      if (text.includes("jnx") || text.includes("naxos")) {
        eventCodes.push("JNX");
      }
      if (text.includes("pas") || text.includes("paros")) {
        eventCodes.push("PAS");
      }
      if (text.includes("mlo") || text.includes("milos")) {
        eventCodes.push("MLO");
      }

      // If nothing detected, check category as fallback
      if (eventCodes.length === 0) {
        eventCodes.push("ATH"); // Default fallback center
      }

      // Add to unique nodes dataset
      eventCodes.forEach((code) => nodesInUse.add(code));

      // Construct flight vectors if it mentions multi-city routes
      if (event.type === "flight") {
        let fromCode = "ATH";
        let toCode = "JTR";

        if (text.includes("sfo to ath") || text.includes("transatlantic")) {
          fromCode = "SFO";
          toCode = "ATH";
        } else if (text.includes("ath to jtr") || text.includes("island hopper")) {
          fromCode = "ATH";
          toCode = "JTR";
        } else if (text.includes("jtr to ath") || text.includes("return transfer")) {
          fromCode = "JTR";
          toCode = "ATH";
        } else if (eventCodes.length >= 2) {
          fromCode = eventCodes[0];
          toCode = eventCodes[1];
        } else if (eventCodes.length === 1) {
          fromCode = "ATH";
          toCode = eventCodes[0];
        }

        nodesInUse.add(fromCode);
        nodesInUse.add(toCode);

        legs.push({
          eventId: event.id,
          from: fromCode,
          to: toCode,
          title: event.title,
          type: "flight",
          day: event.day,
        });
      } else {
        // Lodging anchors at primary node location
        const anchorNode = eventCodes[0] || "ATH";
        legs.push({
          eventId: event.id,
          from: anchorNode,
          to: anchorNode,
          title: event.title,
          type: "lodging",
          day: event.day,
        });
      }
    });

    // Ensure we at least have Athens and Santorini mapped as defaults
    nodesInUse.add("ATH");
    nodesInUse.add("JTR");

    return {
      activeNodes: Array.from(nodesInUse).map((code) => COORDINATES[code]).filter(Boolean),
      travelLegs: legs,
    };
  }, [timelineEvents]);

  // Find geometry representation of currently hovered node
  const statusSummary = useMemo(() => {
    if (activeEventId) {
      const matchLeg = parsedData.travelLegs.find((l) => l.eventId === activeEventId);
      if (matchLeg) {
        if (matchLeg.from === matchLeg.to) {
          return `Stay in ${COORDINATES[matchLeg.from]?.name || "Athens"} (Day ${matchLeg.day})`;
        } else {
          return `Flight: ${matchLeg.from} ➔ ${matchLeg.to} (Day ${matchLeg.day})`;
        }
      }
    }
    return "All routes synchronized Offline";
  }, [activeEventId, parsedData]);

  return (
    <div className="bg-slate-50/70 dark:bg-zinc-800/25 border border-slate-100 dark:border-zinc-800 rounded-3xl overflow-hidden transition-all duration-300">
      {/* Visual map toggle bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 dark:border-zinc-800/80">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px] text-teal-500 animate-pulse">explore</span>
          <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest">interactive journey navigator</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[9.5px] font-mono font-black text-emerald-600 dark:text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded">
            {statusSummary}
          </span>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-500 flex items-center justify-center cursor-pointer hover:bg-slate-200 dark:hover:bg-zinc-700 transition"
          >
            <span className="material-symbols-outlined text-[15px]">
              {isOpen ? "unfold_less" : "unfold_more"}
            </span>
          </button>
        </div>
      </div>

      {/* SVG Canvas Map Container */}
      {isOpen && (
        <div className="p-4 sm:p-5 flex flex-col items-center justify-center bg-sky-50/15 dark:bg-zinc-950/20 relative">
          
          {/* Subtle design grid pattern lines overlay to enrich layout honesty */}
          <div className="absolute inset-0 grid grid-cols-10 grid-rows-6 opacity-[0.03] dark:opacity-[0.05] pointer-events-none select-none">
            {Array.from({ length: 60 }).map((_, i) => (
              <div key={i} className="border-[0.2px] border-slate-500"></div>
            ))}
          </div>

          <svg
            viewBox="0 0 450 320"
            className="w-full max-w-lg h-auto overflow-visible select-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.03)] z-10"
          >
            {/* Ambient water bath bounds */}
            <rect width="450" height="320" fill="none" rx="16" />

            {/* Mainland Greece subtle graphical layout outlines */}
            <path
              d="M 120 40 Q 140 30 160 55 T 180 80 T 170 120 T 130 145 T 100 120 Z"
              fill="currentColor"
              className="text-slate-100/70 dark:text-zinc-800/40"
            />
            
            {/* Attica and Athens coastline outline */}
            <path
              d="M 160 70 Q 185 80 195 95 T 185 115 T 160 110 T 155 85 Z"
              fill="currentColor"
              className="text-slate-200/50 dark:text-zinc-800/60"
            />

            {/* Peloponnese fragment */}
            <path
              d="M 105 150 Q 115 170 110 195 T 80 205 T 75 160 Z"
              fill="currentColor"
              className="text-slate-100/40 dark:text-zinc-800/20"
            />

            {/* Crete Island bounding box outline at bottom */}
            <path
              d="M 230 280 Q 280 275 320 285 T 350 290 T 260 295 T 225 285 Z"
              fill="currentColor"
              className="text-slate-200/50 dark:text-zinc-800/30"
            />

            {/* Cyclades Area ambient border outline ring */}
            <circle
              cx="290"
              cy="195"
              r="60"
              fill="none"
              stroke="currentColor"
              strokeDasharray="4 4"
              className="text-teal-500/10 dark:text-teal-500/15"
            />
            <text x="290" y="262" textAnchor="middle" className="text-[7.5px] font-mono tracking-widest fill-slate-350 dark:fill-zinc-650 uppercase font-black">
              Cyclades Sea Basin
            </text>

            {/* USA transatlantic vector direction indicator */}
            <path
              d="M 15 150 L 55 150"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              className="text-slate-300 dark:text-zinc-700"
            />
            <polygon points="12,150 18,146 18,154" fill="currentColor" className="text-slate-400" />
            <text x="35" y="142" textAnchor="middle" className="text-[7px] font-sans fill-slate-400">
              USA
            </text>

            {/* Draw Chronological Flight vectors (with curvature) */}
            {parsedData.travelLegs
              .filter((leg) => leg.from !== leg.to)
              .map((leg, index) => {
                const nodeFrom = COORDINATES[leg.from];
                const nodeTo = COORDINATES[leg.to];
                if (!nodeFrom || !nodeTo) return null;

                const isHighlight = activeEventId === leg.eventId;

                // Bezier curve calculations
                const midX = (nodeFrom.x + nodeTo.x) / 2;
                const midY = (nodeFrom.y + nodeTo.y) / 2;
                // Add positive or negative curvature depending on path code to prevent overlapping overlaps
                const curveOffset = leg.from === "SFO" ? -35 : leg.from === "JTR" ? 15 : -20;
                const cx = midX;
                const cy = midY + curveOffset;

                const d = `M ${nodeFrom.x} ${nodeFrom.y} Q ${cx} ${cy} ${nodeTo.x} ${nodeTo.y}`;

                return (
                  <g key={`leg-${leg.eventId}-${index}`}>
                    {/* Background glow path line */}
                    <path
                      d={d}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={isHighlight ? "4" : "1.5"}
                      className={`transition-all duration-300 ${
                        isHighlight
                          ? "text-teal-400/40 dark:text-teal-500/30"
                          : "text-slate-200 dark:text-zinc-800"
                      }`}
                    />

                    {/* Secondary vector vector path line */}
                    <path
                      d={d}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={isHighlight ? "2.5" : "1.2"}
                      strokeDasharray={leg.type === "flight" ? "4 4" : "transparent"}
                      className={`cursor-pointer transition-all duration-300 ${
                        isHighlight
                          ? "text-teal-600 dark:text-teal-400"
                          : "text-slate-400 dark:text-zinc-650 hover:text-emerald-500"
                      }`}
                      onClick={() => onEventClick(leg.eventId)}
                    />

                    {/* Flying arrow/boat indicator marker following path */}
                    {isHighlight && (
                      <circle r="3.5" fill="currentColor" className="text-teal-500 animate-bounce">
                        <animateMotion
                          path={d}
                          dur="4s"
                          repeatCount="indefinite"
                          rotate="auto"
                        />
                      </circle>
                    )}
                  </g>
                );
              })}

            {/* Draw stay check-in location circles as pulsing radiating halos */}
            {parsedData.travelLegs
              .filter((leg) => leg.from === leg.to)
              .map((leg, index) => {
                const node = COORDINATES[leg.from];
                if (!node) return null;

                const isHighlight = activeEventId === leg.eventId;
                if (!isHighlight) return null;

                return (
                  <circle
                    key={`stay-pulse-${leg.eventId}-${index}`}
                    cx={node.x}
                    cy={node.y}
                    r="12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    className="text-emerald-500 animate-ping opacity-60 pointer-events-none"
                  />
                );
              })}

            {/* Render Node Points Grid */}
            {parsedData.activeNodes.map((node) => {
              const isSelected = parsedData.travelLegs.some(
                (l) => l.eventId === activeEventId && (l.from === node.code || l.to === node.code)
              );

              const isHovered = hoveredNode === node.code;

              return (
                <g
                  key={node.code}
                  transform={`translate(${node.x}, ${node.y})`}
                  onMouseEnter={() => setHoveredNode(node.code)}
                  onMouseLeave={() => setHoveredNode(null)}
                  className="cursor-pointer transition-transform duration-200"
                >
                  {/* Glowing background circles for states */}
                  <circle
                    r={isSelected ? "9" : isHovered ? "7" : "5"}
                    fill="currentColor"
                    className={`transition-all duration-300 ${
                      isSelected
                        ? "text-teal-500/20"
                        : "text-slate-100 dark:text-zinc-800"
                    }`}
                  />

                  {/* Node solid core */}
                  <circle
                    r={isSelected ? "5" : isHovered ? "4" : "3"}
                    fill="currentColor"
                    className={`transition-all duration-300 ${
                      isSelected
                        ? "text-teal-500"
                        : node.type === "hub"
                        ? "text-slate-700 dark:text-slate-300"
                        : node.type === "intl"
                        ? "text-rose-500"
                        : "text-emerald-500"
                    }`}
                  />

                  {/* Hover node label overlay */}
                  <g transform={`translate(0, -12)`}>
                    {/* Text labels with light and dark mode contrasts */}
                    <text
                      textAnchor="middle"
                      className={`text-[8px] font-mono font-bold transition-all ${
                        isSelected
                          ? "fill-teal-600 dark:fill-teal-400 font-extrabold"
                          : isHovered
                          ? "fill-slate-900 dark:fill-white"
                          : "fill-slate-500 dark:fill-zinc-500"
                      }`}
                    >
                      {node.code}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Interactive Legends & Location Index Panel footer */}
          <div className="w-full max-w-lg mt-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[9px] border-t border-slate-100 dark:border-zinc-800/65 pt-3 font-mono">
            {parsedData.activeNodes.map((n) => (
              <div
                key={n.code}
                className={`p-1.5 rounded-lg border transition ${
                  hoveredNode === n.code
                    ? "bg-emerald-500/5 border-emerald-500/30"
                    : "bg-white dark:bg-zinc-900/50 border-transparent"
                }`}
                onMouseEnter={() => setHoveredNode(n.code)}
                onMouseLeave={() => setHoveredNode(null)}
              >
                <div className="flex items-center gap-1 font-bold text-slate-800 dark:text-zinc-350">
                  <span>{n.emoji}</span>
                  <span className="text-teal-600 dark:text-teal-400">{n.code}</span>
                </div>
                <div className="text-[8px] text-slate-420 dark:text-zinc-500 truncate">{n.name}</div>
              </div>
            ))}
          </div>

        </div>
      )}
    </div>
  );
};

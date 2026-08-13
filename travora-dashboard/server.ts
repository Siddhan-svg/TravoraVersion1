import express, { Express, Request, Response } from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app: Express = express();
const PORT = 3001;
const BACKEND_URL = process.env.TRAVORA_BACKEND_URL || "http://localhost:8000";

app.use(express.json());

// Resolve static paths safely for both ESM (development) and CommonJS (esbuild production bundle)
const __filename = typeof import.meta !== "undefined" && import.meta.url ? fileURLToPath(import.meta.url) : "";
const __dirname = __filename ? path.dirname(__filename) : process.cwd();

// Shared state files (In Workspace) for persistence across rebuilds

// Helper to load/save JSON data
function loadJSON<T>(filePath: string, defaultVal: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(content);
    }
  } catch (err) {
    console.error("Error reading persistence file:", filePath, err);
  }
  return defaultVal;
}

function saveJSON<T>(filePath: string, data: T): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving persistence file:", filePath, err);
  }
}

// Interfaces
interface Expense {
  id: string;
  date: string;
  category: string;
  emoji: string;
  description: string;
  amount: number;
  currency: string;
}

interface Memory {
  id: string;
  category: string;
  fact: string;
}

// Initial Mock Datasets
const initialExpenses: Expense[] = [
  {
    id: "e1",
    date: "2026-05-24",
    category: "Lodging",
    emoji: "🏨",
    description: "Amari Vouliagmeni Hotel",
    amount: 842.00,
    currency: "USD"
  },
  {
    id: "e2",
    date: "2026-05-22",
    category: "Transportation",
    emoji: "✈️",
    description: "Aegean Airlines - ATH to JTR",
    amount: 215.50,
    currency: "USD"
  },
  {
    id: "e3",
    date: "2026-05-20",
    category: "Dining",
    emoji: "🍽️",
    description: "Varoulko Seaside Restaurant",
    amount: 120.00,
    currency: "USD"
  },
  {
    id: "e4",
    date: "2026-05-19",
    category: "Culture",
    emoji: "🏛️",
    description: "MoMA Entry & Tour",
    amount: 95.00,
    currency: "USD"
  },
  {
    id: "e5",
    date: "2026-05-18",
    category: "Shopping",
    emoji: "🛍️",
    description: "Fifth Avenue Souvenirs",
    amount: 245.80,
    currency: "USD"
  }
];

const initialMemories: Memory[] = [
  { id: "m1", category: "Flight", fact: "Prefers window seats" },
  { id: "m2", category: "Dietary", fact: "Allergic to shellfish" },
  { id: "m3", category: "Lodging", fact: "Loves boutique hotels" },
  { id: "m4", category: "Activity", fact: "Avoids crowded museums" }
];

function normalizeEmail(value: string | undefined): string {
  const trimmed = (value || "").trim().toLowerCase();
  return trimmed || "default";
}

function safeEmailKey(email: string): string {
  return email.replace(/[^a-z0-9@._-]/g, "_");
}

function getUserEmail(req: Request): string {
  const queryEmail = typeof req.query.email === "string" ? req.query.email : "";
  const headerEmail = typeof req.headers["x-user-email"] === "string" ? req.headers["x-user-email"] : "";
  const bodyEmail = typeof req.body?.email === "string" ? req.body.email : "";
  return normalizeEmail(queryEmail || headerEmail || bodyEmail);
}

function getUserFiles(email: string): { expensesFile: string; memoriesFile: string; userFile: string } {
  const safeEmail = safeEmailKey(email);
  return {
    expensesFile: path.join(process.cwd(), `expenses_${safeEmail}.json`),
    memoriesFile: path.join(process.cwd(), `memories_${safeEmail}.json`),
    userFile: path.join(process.cwd(), `user_${safeEmail}.json`),
  };
}

function getInitialExpenses(email: string): Expense[] {
  return email === "default" ? initialExpenses : [];
}

function getInitialMemories(email: string): Memory[] {
  return email === "default" ? initialMemories : [];
}

function getInitialUserState(email: string) {
  if (email === "default") {
    return {
      calendarConnected: true,
      stripeConnected: false,
      userProfile: {
        name: "Ronald",
        email: "ronald.henderson@travora.ai",
      },
    };
  }
  return {
    calendarConnected: false,
    stripeConnected: false,
    userProfile: {
      name: "",
      email,
    },
  };
}

function loadUserExpenses(email: string): Expense[] {
  const { expensesFile } = getUserFiles(email);
  const data = loadJSON(expensesFile, getInitialExpenses(email));
  if (!fs.existsSync(expensesFile)) saveJSON(expensesFile, data);
  return data;
}

function loadUserMemories(email: string): Memory[] {
  const { memoriesFile } = getUserFiles(email);
  const data = loadJSON(memoriesFile, getInitialMemories(email));
  if (!fs.existsSync(memoriesFile)) saveJSON(memoriesFile, data);
  return data;
}

function loadUserState(email: string) {
  const { userFile } = getUserFiles(email);
  const data = loadJSON(userFile, getInitialUserState(email));
  if (!fs.existsSync(userFile)) saveJSON(userFile, data);
  return data;
}


// Initialize Gemini AI SDK ONLY Server-Side
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// API Routes (Supporting both /api prefix and direct requested workspace routing)

// Endpoint: POST /chat/agent
const handleChatAgent = async (req: Request, res: Response): Promise<void> => {
  const { message, session_id } = req.body;
  
  if (!message) {
    res.status(400).json({ error: "Missing message field" });
    return;
  }

  console.log(`Chat request: Session ID ${session_id}, Message: "${message}"`);

  const userEmail = getUserEmail(req);
  const userMemories = loadUserMemories(userEmail);
  const memoryContext = userMemories.length > 0
    ? `\n\nUser preferences: ${userMemories.map((m) => m.fact).join(", ")}`
    : "";

  // Default backup response
  let reply = "I am Travora, your AI Travel Assistant. Promptly looking up your travel request right now!";
  let flight_options: any[] = [];
  let hotel_options: any[] = [];

  // Let's create realistic structured responses depending on prompt triggers
  const promptLower = message.toLowerCase();
  
  // Custom travel recommendation options if keyword detected
  if (promptLower.includes("hawaii") || promptLower.includes("island") || promptLower.includes("vacation")) {
    flight_options = [
      { airline: "United Airlines", flight_number: "UA 382", stops: "Direct", duration: "5h 15m", price: 420 },
      { airline: "Hawaiian Airlines", flight_number: "HA 44", stops: "Direct", duration: "5h 05m", price: 495 }
    ];
    hotel_options = [
      { name: "The Ritz-Carlton, Maui, Kapalua", area: "Maui, Hawaii", price: 450, rating: 5, description: "Luxurious resort overlooking Honokahua Bay." },
      { name: "Sheraton Maui Resort & Spa", area: "Maui, Hawaii", price: 340, rating: 4.5, description: "Beachfront lodging on Kaanapali Beach." }
    ];
  } else if (promptLower.includes("taormina") || promptLower.includes("hotel") || promptLower.includes("suggest")) {
    hotel_options = [
      { name: "Grand Hotel Timeo", area: "Taormina Centro", price: 650, rating: 5, description: "Historical luxury resort directly in front of Ancient Theater." },
      { name: "Belmond Villa Sant'Andrea", area: "Mazzarò Bay", price: 580, rating: 4.7, description: "Secluded sanctuary on a pristine private beach cove." }
    ];
  } else if (promptLower.includes("patagonia") || promptLower.includes("flight") || promptLower.includes("sfo")) {
    flight_options = [
      { airline: "LATAM Airlines", flight_number: "LA 532", stops: "1 stop (EZE)", duration: "16h 20m", price: 1150 },
      { airline: "American Airlines", flight_number: "AA 957", stops: "1 stop (DFW)", duration: "18h 45m", price: 1280 }
    ];
  }

  if (ai) {
    try {
      // Craft an editorial system instruction guidelines
      const systemInstruction = `You are Travora, an ultra-premium AI travel concierge.
    You are elegant, warm, and inspiring — like a world-class travel editor at Condé Nast Traveller.

    Rules:
    - Keep replies SHORT and PUNCHY. 2-4 sentences max for conversational messages.
    - For itineraries, use clean structured formatting with day-by-day breakdowns.
    - For hotel/flight suggestions, always return structured hotel_options and flight_options arrays.
    - Be opinionated — recommend specific places, not generic lists.
    - Use evocative language — make destinations sound irresistible.
    - Never say "I cannot" or "I don't have access" — always suggest an alternative.
    - Always match the user's energy — if they're excited, be exciting back.${memoryContext}`;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          reply: { 
            type: Type.STRING, 
            description: "The verbal assistant response. Express yourself clearly in premium magazine style." 
          },
          flight_options: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                airline: { type: Type.STRING },
                flight_number: { type: Type.STRING },
                stops: { type: Type.STRING },
                duration: { type: Type.STRING },
                price: { type: Type.INTEGER },
                departure: { type: Type.STRING },
                destination: { type: Type.STRING }
              },
              required: ["airline", "flight_number", "stops", "price"]
            }
          },
          hotel_options: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                area: { type: Type.STRING },
                price: { type: Type.INTEGER },
                rating: { type: Type.NUMBER },
                description: { type: Type.STRING }
              },
              required: ["name", "area", "price", "rating"]
            }
          }
        },
        required: ["reply"]
      };

      const result = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: message,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema
        }
      });

      const text = result.text;
      if (text) {
        const parsed = JSON.parse(text);
        reply = parsed.reply || reply;
        if (parsed.flight_options && parsed.flight_options.length > 0) {
          flight_options = parsed.flight_options;
        }
        if (parsed.hotel_options && parsed.hotel_options.length > 0) {
          hotel_options = parsed.hotel_options;
        }
      }
    } catch (error) {
      console.error("Gemini Agent Call failed, using realistic fallback:", error);
      reply = `Thank you for choosing Travora! I researched your request for "${message}". In Maui (Hawaii), I highly recommend beautiful island comparisons — Maui for couples (Kapalua Bay), Oahu for surfing, and Big Island for active volcanoes. Taormina offers gorgeous beachfront luxury boutique hotels starting around $580/night. SFO to Patagonia options have 1 stop, starting around $1,150. Let me know if you would like to proceed with booking any of these!`;
    }
  } else {
    // Elegant descriptive fallback
    reply = `I am processing your query: "${message}". Based on Travora's premium curation, here are exclusive suggestions crafted especially for you. We suggest exploring iconic luxury destinations aligned with your mid-range and cultural preferences. We have loaded flight and lodging options directly below.`;
  }

  res.json({
    reply,
    flight_options,
    hotel_options
  });
};

app.post("/chat/agent", handleChatAgent);
app.post("/api/chat/agent", handleChatAgent);

// Endpoint: POST /hotels/search (proxy to backend)
app.post("/api/hotels/search", async (req: Request, res: Response) => {
  try {
    const upstream = await fetch(`${BACKEND_URL}/hotels/search`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": String(req.headers.authorization || ""),
      },
      body: JSON.stringify(req.body),
    });

    if (!upstream.ok) {
      const errorText = await upstream.text();
      res.status(upstream.status).send(errorText);
      return;
    }

    const data = await upstream.json();
    res.json(data);
  } catch (error) {
    console.error("Backend hotels search failed:", error);
    res.status(500).json({ error: "Hotel search failed" });
  }
});

// Endpoint: GET /budget/expenses
const handleGetExpenses = (req: Request, res: Response) => {
  const email = getUserEmail(req);
  const expenses = loadUserExpenses(email);
  res.json(expenses);
};
app.get("/budget/expenses", handleGetExpenses);
app.get("/api/budget/expenses", handleGetExpenses);

// Endpoint: GET /budget/summary?budget=N
const handleGetBudgetSummary = (req: Request, res: Response) => {
  const email = getUserEmail(req);
  const expenses = loadUserExpenses(email);
  const userBudget = parseInt((req.query.budget as string) || "2000", 10);
  
  // Calculate expenses
  let totalSpent = 0;
  let categoriesSum: { [key: string]: number } = {
    Flights: 0,
    Hotels: 0,
    "Food & Drinks": 1400, // standard mock values
  };

  expenses.forEach((e) => {
    totalSpent += e.amount;
    if (e.category === "Transportation" || e.category === "Flight") {
      categoriesSum.Flights += e.amount;
    } else if (e.category === "Lodging" || e.category === "Accommodation") {
      categoriesSum.Hotels += e.amount;
    } else {
      categoriesSum["Food & Drinks"] += e.amount;
    }
  });

  const percentageUsed = Math.min(Math.round((totalSpent / userBudget) * 100), 100);
  const remaining = Math.max(userBudget - totalSpent, 0);

  res.json({
    totalBudget: userBudget,
    spentSoFar: totalSpent,
    remaining,
    percentageUsed,
    categories: [
      { name: "Flights", spent: categoriesSum.Flights, percentage: Math.round((categoriesSum.Flights / userBudget) * 100) },
      { name: "Hotels", spent: categoriesSum.Hotels, percentage: Math.round((categoriesSum.Hotels / userBudget) * 100) },
      { name: "Food & Drinks", spent: categoriesSum["Food & Drinks"], percentage: Math.round((categoriesSum["Food & Drinks"] / userBudget) * 100) }
    ]
  });
};
app.get("/budget/summary", handleGetBudgetSummary);
app.get("/api/budget/summary", handleGetBudgetSummary);

// Endpoint: POST /budget/log
const handlePostBudgetLog = (req: Request, res: Response) => {
  const email = getUserEmail(req);
  const { expensesFile } = getUserFiles(email);
  const expenses = loadUserExpenses(email);
  const { category, emoji, description, amount, currency } = req.body;
  if (!amount || !description) {
    res.status(400).json({ error: "Missing amount or description" });
    return;
  }

  const newExpense: Expense = {
    id: "e_" + Date.now(),
    date: new Date().toISOString().split("T")[0],
    category: category || "Dining",
    emoji: emoji || "🍽️",
    description,
    amount: parseFloat(amount),
    currency: currency || "USD"
  };

  expenses.unshift(newExpense);
  saveJSON(expensesFile, expenses);

  res.json({ success: true, expense: newExpense });
};
app.post("/budget/log", handlePostBudgetLog);
app.post("/api/budget/log", handlePostBudgetLog);

// Endpoint: GET /budget/export/csv
const handleExportCSV = (req: Request, res: Response) => {
  const email = getUserEmail(req);
  const expenses = loadUserExpenses(email);
  let csv = "Date,Category,Description,Amount,Currency\n";
  expenses.forEach((e) => {
    csv += `"${e.date}","${e.category}","${e.description.replace(/"/g, '""')}",${e.amount},"${e.currency}"\n`;
  });
  res.setHeader("Content-Type", "text/csv");
  res.attachment("travora_expenses.csv");
  res.send(csv);
};
app.get("/budget/export/csv", handleExportCSV);
app.get("/api/budget/export/csv", handleExportCSV);

// Endpoint: GET /memory/profile
const handleGetMemoryProfile = (req: Request, res: Response) => {
  const userEmail = getUserEmail(req);
  const userMemories = loadUserMemories(userEmail);
  res.json(userMemories);
};
app.get("/memory/profile", handleGetMemoryProfile);
app.get("/api/memory/profile", handleGetMemoryProfile);

// Endpoint: POST /memory/add
app.post("/api/memory/add", (req, res) => {
  const { category, fact, email } = req.body;
  if (!fact || !category) {
    res.status(400).json({ error: "Missing category or fact" });
    return;
  }
  const userEmail = normalizeEmail(email);
  const { memoriesFile } = getUserFiles(userEmail);
  const userMemories = loadUserMemories(userEmail);
  const newMemory = { id: "m_" + Date.now(), category, fact };
  userMemories.push(newMemory);
  saveJSON(memoriesFile, userMemories);
  res.json({ success: true, memory: newMemory });
});

// Endpoint: DELETE /memory/delete/:id
app.delete("/api/memory/delete/:id", (req, res) => {
  const userEmail = getUserEmail(req);
  const { memoriesFile } = getUserFiles(userEmail);
  const userMemories = loadUserMemories(userEmail).filter(m => m.id !== req.params.id);
  saveJSON(memoriesFile, userMemories);
  res.json({ success: true });
});

// Get/Update connections state
app.get("/api/user/status", (req, res) => {
  const userEmail = getUserEmail(req);
  const userState = loadUserState(userEmail);
  res.json(userState);
});

app.post("/api/user/status", (req, res) => {
  const userEmail = getUserEmail(req);
  const { userFile } = getUserFiles(userEmail);
  const { email: _email, ...update } = req.body || {};
  const userState = { ...loadUserState(userEmail), ...update };
  saveJSON(userFile, userState);
  res.json(userState);
});

// Endpoint: GET /calendar/connect
const handleCalendarConnect = (req: Request, res: Response) => {
  const userEmail = getUserEmail(req);
  const { userFile } = getUserFiles(userEmail);
  const userState = { ...loadUserState(userEmail), calendarConnected: true };
  saveJSON(userFile, userState);
  // Redirection mock
  res.json({ auth_url: "/dashboard/profile?google_calendar=connected" });
};
app.get("/calendar/connect", handleCalendarConnect);
app.get("/api/calendar/connect", handleCalendarConnect);

// Endpoint: GET /calendar/status
const handleCalendarStatus = (req: Request, res: Response) => {
  const userEmail = getUserEmail(req);
  const userState = loadUserState(userEmail);
  res.json({ connected: userState.calendarConnected });
};
app.get("/calendar/status", handleCalendarStatus);
app.get("/api/calendar/status", handleCalendarStatus);

// Endpoint: GET /visa/check?passport=X&destination=Y
const handleVisaCheck = (req: Request, res: Response) => {
  const { passport, destination } = req.query;
  const target = String(destination || "Japan").toLowerCase();
  
  let requirement = "Visa Required";
  let description = "You need a standard tourist visa before arrival. Processing time is around 5 to 7 business days.";

  if (target.includes("japan") || target.includes("singapore") || target.includes("germany")) {
    requirement = "Visa Free";
    description = "Tourist visa not required on your passport. Enjoy up to 90 days stay visa-free with an active return ticket!";
  } else if (target.includes("vietnam") || target.includes("bali") || target.includes("thailand")) {
    requirement = "eVisa / Visa on Arrival";
    description = "You can apply online for an eVisa for up to 30 days stay, or pay $35 upon entry. Minimum passport viability is 6 months.";
  }

  res.json({
    passport,
    destination,
    requirement,
    description
  });
};
app.get("/visa/check", handleVisaCheck);
app.get("/api/visa/check", handleVisaCheck);

// Endpoint: POST /pdf/itinerary
const handlePdfItinerary = (req: Request, res: Response) => {
  const { itineraryContent } = req.body;
  res.setHeader("Content-Type", "text/plain");
  res.attachment("Travora_Itinerary.txt");
  res.send(itineraryContent || "Travora Beautiful Dream Itinerary Plan. Happy Travels!");
};
app.post("/pdf/itinerary", handlePdfItinerary);
app.post("/api/pdf/itinerary", handlePdfItinerary);

// Endpoint: GET /safety/alerts/{destination}
const handleSafetyAlerts = (req: Request, res: Response) => {
  const dest = req.params.destination || "General";
  res.json({
    destination: dest,
    status: "Normal",
    level: "Level 1: Exercise Normal Precautions",
    alert: `Great choice! ${dest} is categorized under Level 1 safety, which is travel-friendly. However, enjoy local spots responsibly, stay hydrated, and follow local guidelines on coastal spots.`
  });
};
app.get("/safety/alerts/:destination", handleSafetyAlerts);
app.get("/api/safety/alerts/:destination", handleSafetyAlerts);

// Endpoint: GET /activities/search/{destination}
const handleSearchActivities = (req: Request, res: Response) => {
  const dest = req.params.destination || "general";
  const target = dest.toLowerCase();

  let list = [
    { title: "Sunset Catamaran Tour", rating: "4.8", length: "3h", price: "$90" },
    { title: "Gourmet Wine Curation Experience", rating: "4.9", length: "4h", price: "$140" },
    { title: "Historical Heritage Architecture Walk", rating: "4.7", length: "2h", price: "$45" }
  ];

  if (target.includes("zermatt") || target.includes("switzerland")) {
    list = [
      { title: "Matterhorn Alpine Glacier Paradise Guided Tour", rating: "4.9", length: "6h", price: "$180" },
      { title: "Gornergrat Autumn Panoramic Railway Trip", rating: "4.8", length: "4h", price: "$110" },
      { title: "Zermatt Traditional Fondue Evening Walk", rating: "4.6", length: "3h", price: "$75" }
    ];
  } else if (target.includes("dubai") || target.includes("uae")) {
    list = [
      { title: "Burj Khalifa Observation Private Sky Lounge Entry", rating: "4.9", length: "3h", price: "$160" },
      { title: "Luxury Desert Red Dune Oasis Safari Caravan", rating: "4.8", length: "6h", price: "$85" },
      { title: "Dubai Frame and Old Souk Cultural Expedition", rating: "4.7", length: "4h", price: "$40" }
    ];
  } else if (target.includes("hoi") || target.includes("vietnam")) {
    list = [
      { title: "My Son Sanctuary Ancient Temples Scenic Walk", rating: "4.8", length: "5h", price: "$35" },
      { title: "Kyoto Heritage Pagoda Cultural Walk", rating: "4.8", length: "4h", price: "$65" },
      { title: "Thu Bon River Evening Lantern Lantern cruise", rating: "4.7", length: "2h", price: "$20" }
    ];
  }

  res.json({
    destination: dest,
    activities: list
  });
};
app.get("/activities/search/:destination", handleSearchActivities);
app.get("/api/activities/search/:destination", handleSearchActivities);

// Onboarding guided completion
app.post("/api/guided/complete", (req, res) => {
  res.json({ success: true, message: "Onboarding questions cached successfully!" });
});


// Serve files in Prod / Dev using Vite Dev Middleware
const isProd = process.env.NODE_ENV === "production";
if (!isProd) {
  // Vite Dev Server Middleware Configuration
  import("vite").then(async (vite) => {
    const viteServer = await vite.createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(viteServer.middlewares);
  }).catch((err) => {
    console.error("Vite setup error:", err);
  });
} else {
  const distPath = path.join(process.cwd(), "dist");
  app.use(express.static(distPath));
  app.get("*", (req: Request, res: Response) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

// Start Server on Port 3000 and Host 0.0.0.0
app.listen(PORT, "0.0.0.0", () => {
  console.log(`[Travora Full-Stack Server] Active on port ${PORT}`);
});

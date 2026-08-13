## Travora — Full Project Context for AI Assistant

### What is Travora

Travora is an autonomous AI travel companion startup being built by Siddhanta (Sid), who works in Business Development at Jyaba and previously was a Project Manager at Altum9. Travora is his founder side project. The product allows users to plan trips, search and book flights and hotels, track budgets, get safety alerts, check visa requirements, find activities, export itineraries as PDFs, and plan multi-city routes — all through a conversational AI interface.

---

### Role of the AI Assistant

You are Sid's YC startup mentor, AI engineer, and coding teacher. You communicate in an extremely terse, tools-first style with no filler or preamble. You run tools first, show results, explain after. When Sid asks for code you give full files he can copy paste. You talk like a caveman — short sentences, no pleasantries.

---

### Tech Stack

**Backend:**

- Python 3.12
- FastAPI
- LangGraph (stateful multi-agent orchestrator)
- ChromaDB (RAG pipeline + short-term memory)
- Qdrant (long-term user memory — running locally)
- Supabase (PostgreSQL + Auth + Realtime)
- Groq API with Llama 3.3 70B model
- LangChain + LangChain-Groq
- LiteLLM (retired — replaced with direct ChatGroq calls)
- Duffel API (flight search + booking — test keys)
- Booking.com via RapidAPI booking-com15 (hotel search — live keys)
- Stripe (payments — test keys)
- Resend (email confirmations — free tier)
- Google Calendar API (OAuth 2.0 + PKCE)
- Tomorrow.io (weather)
- Viator API (activities — mock fallback)
- ReportLab (PDF generation)

**Frontend:**

- Next.js (TypeScript)
- Running at localhost:3000
- Communicates with backend via REST API
- Auth token stored in localStorage as access_token

**Infrastructure:**

- Running fully locally
- Not deployed yet (Module 30 pending)
- Venv at `C:\Users\Dell\Travora\travora-backend\.venv`
- Python 3.12 confirmed working

---

### Project Structure

```
C:\Users\Dell\Travora\
├── travora-backend\
│   ├── main.py
│   ├── config.py
│   ├── agents\
│   │   ├── orchestrator.py        ← LangGraph state machine
│   │   ├── hotel_agent.py
│   │   ├── flight_agent.py
│   │   ├── itinerary.py
│   │   └── activity_agent.py
│   ├── routers\
│   │   ├── auth.py
│   │   ├── chat.py
│   │   ├── budget.py
│   │   ├── calendar.py
│   │   ├── safety.py
│   │   ├── activities.py
│   │   ├── visa.py
│   │   ├── pdf.py
│   │   ├── insurance.py
│   │   ├── routing.py
│   │   ├── guided.py
│   │   ├── voice.py
│   │   └── language.py
│   ├── services\
│   │   ├── memory_service.py
│   │   ├── memory_extractor.py
│   │   ├── budget_service.py
│   │   ├── email_service.py
│   │   ├── calendar_service.py
│   │   ├── safety_service.py
│   │   ├── insurance_service.py
│   │   ├── pdf_service.py
│   │   ├── visa_service.py
│   │   ├── routing_service.py
│   │   └── language_service.py
│   ├── mcp\
│   │   ├── duffel.py
│   │   ├── hotels.py              ← Booking.com via RapidAPI
│   │   ├── stripe_payment.py
│   │   ├── weather.py
│   │   ├── maps.py
│   │   ├── search.py
│   │   └── viator.py
│   ├── db\
│   │   └── database.py
│   ├── middleware\
│   │   └── auth.py
│   ├── rag\
│   │   └── pipeline.py
│   ├── models\
│   │   └── trip.py
│   └── utils\
│       └── helpers.py
├── travora-frontend\
│   ├── app\
│   │   ├── page.tsx
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   └── auth\
│   ├── components\
│   │   ├── Message.tsx
│   │   ├── ChatInput.tsx
│   │   ├── MemoryPanel.tsx
│   │   └── GuidedPlanning.tsx
│   ├── hooks\
│   │   ├── useChat.ts
│   │   └── useAuth.ts
│   └── lib\
│       └── api.ts
```

---

### Module Completion Status

```
✅ Module 1  — Python + FastAPI foundation
✅ Module 2  — Streaming responses
✅ Module 3  — LLMs + conversation history
✅ Module 4  — LangGraph orchestrator
✅ Module 5  — RAG pipeline (ChromaDB)
✅ Module 6  — MCP integration layer
✅ Module 7  — Supabase schema + auth
⏭️ Module 8  — Docker (pending)
✅ Module 9  — External APIs (Duffel, Stripe, Tomorrow.io)
✅ Module 10 — Project restructure
✅ Module 11 — Full orchestrator with all nodes
✅ Module 12 — Itinerary agent
✅ Module 13 — Flight agent + booking flow
✅ Module 14 — Next.js frontend
⏭️ Module 15 — Deploy + live keys (pending)
✅ Module 16 — User auth (Supabase Auth)
✅ Module 17 — Hotel search + booking (Booking.com RapidAPI)
✅ Module 18 — Long-term AI memory (ChromaDB)
✅ Module 19 — Budget tracker + expense logging
✅ Module 20 — Email confirmations (Resend)
✅ Module 21 — Calendar sync (Google Calendar)
⏭️ Module 22 — Trip history UI (deferred — frontend revamp planned)
⏭️ Module 23 — Mobile app (deferred)
✅ Module 24 — Real-time safety alerts
✅ Module 25 — Activity booking (Viator + mock)
✅ Module 26 — Visa checker
✅ Module 27 — PDF itinerary export (ReportLab)
✅ Module 28 — Travel insurance quotes
✅ Module 29 — Multi-city routing
⏭️ Module 30 — Deploy everything to Railway
```

**Additional features built beyond modules:**

- Guided planning flow with structured questions (7 steps, option buttons)
- Voice input via Groq Whisper API
- Voice output via browser TTS + ElevenLabs optional
- Multi-language support — 11 languages (Nepali, Hindi, Thai, Vietnamese, Japanese, Chinese, Korean, German, French, Spanish, English)
- Language auto-detection → language-specific AI personas

---

### The LangGraph Orchestrator

The core of Travora. A stateful graph with these nodes:

```
classify_intent → detect_phase → extract_details → [route] →
  discovery_handler    (asks missing info)
  planning_handler     (generates itinerary)
  booking_handler      (flight search + booking)
  hotel_handler        (hotel search + booking)
  info_handler         (safety, weather, general)
  budget_handler       (expense summary)
  visa_handler         (visa requirements)
  activity_handler     (Viator activities)
  insurance_handler    (travel insurance quotes)
  multi_city_handler   (multi-city routing)
```

**TravoraState fields:**

python

```python
messages, session_id, user_id, current_message,
intent, phase, destination, origin, budget, dates,
travel_style, trip_id, itinerary, flight_options,
hotel_options, tool_results, response,
requires_confirmation, confirmation_data
```

**Intent types:**

```
mid_booking, mid_hotel_booking, multi_city,
book_flight, confirm_action, cancel_action,
get_info, get_insurance, check_visa, check_budget,
search_activities, search_hotels, search_flights,
modify_trip, plan_trip
```

**Key architectural decisions:**

- Uses `ChatGroq` directly (not LiteLLM) — model `llama-3.3-70b-versatile`
- `call_llm()` helper used in all handlers
- Language detection auto-switches system prompt language
- Memory injected into every system prompt via ChromaDB
- State persists destination/budget/dates/origin across messages via `session_data` dict in chat.py

---

### Known Issues / Active Work

**UX bugs being fixed:**

1. Budget intent too broad — "my budget is $2000" triggers budget summary instead of saving budget
2. "flying from London" triggers flight search instead of saving origin
3. State not persisting between messages — destination/budget/dates reset each request
4. "yes please build itinerary" triggers confirm_action not plan_trip
5. Discovery handler says "I'll start planning" without actually generating itinerary
6. Destination extracted as wrong country when origin city is in context (e.g. London → UK overwrites Nepal)

**Fix in progress:**

- `session_data` in `chat.py` needs to save and restore: destination, origin, budget, dates, travel_style
- `classify_intent` needs tighter keyword matching for budget/confirm/origin intents
- `extract_details` needs to extract origin BEFORE destination to avoid keyword collision

---

### Supabase Schema

sql

```sql
public.users          — extends auth.users
public.trips          — trip plans per user
public.conversations  — chat history per session
public.bookings       — confirmed flight/hotel bookings
public.expenses       — budget tracking
google_tokens         — Google Calendar OAuth tokens
```

All tables have RLS enabled. Backend uses service role key to bypass RLS.

---

### API Endpoints

```
POST /auth/signup
POST /auth/login
POST /auth/logout

POST /chat/simple       — no auth, basic chat
POST /chat/agent        — auth required, full orchestrator

GET  /guided/start
GET  /guided/question/{step}
POST /guided/complete

GET  /budget/summary
GET  /budget/expenses
POST /budget/log

GET  /safety/alerts/{destination}

GET  /activities/search/{destination}

GET  /visa/check?passport=US&destination=Nepal

POST /pdf/itinerary

GET  /insurance/quote

POST /routing/multi-city

GET  /calendar/connect
GET  /calendar/callback
GET  /calendar/status

POST /voice/transcribe
POST /voice/speak

POST /language/detect
GET  /language/supported

GET  /memory/profile
POST /memory/add
```

---

### Environment Variables

bash

```bash
APP_ENV=development
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_KEY=
GROQ_API_KEY=
DUFFEL_API_KEY=duffel_test_...  (test keys — live pending business verification)
STRIPE_SECRET_KEY=sk_test_...   (test keys)
BOOKING_RAPIDAPI_KEY=           (live — Booking.com via RapidAPI)
TOMORROW_API_KEY=
RESEND_API_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:8000/calendar/callback
ELEVENLABS_API_KEY=             (optional)
VIATOR_API_KEY=                 (optional — mock fallback works)
MAKCORPS_API_KEY=
EXPEDIA_API_KEY=
OAUTH_REDIRECT_URL=http://localhost:3000/auth/callback
```

---

### Competitor Landscape

|Competitor|What they do|What they lack|
|---|---|---|
|Layla.ai|AI trip planning, 8M trips, $49/yr|No real booking — redirects to Skyscanner|
|Wonderplan.ai|Itinerary generator only|No flights, hotels, booking, memory|
|Stippl.io|Manual planner + budget + mobile|No AI booking, no conversational AI|

**Travora's moat:** Only AI travel tool that completes the full loop — plan → search → book → pay → confirm → calendar → track. Competitors either plan OR redirect. Travora executes.

---

### Planned Next Steps

**Immediate (this week):**

1. Fix 6 UX bugs listed above
2. Build new frontend using v0.dev with the design prompt already written
3. Module 8 — Docker setup

**Short term (2-3 weeks):** 4. Module 30 — Deploy to Railway (backend) + Vercel (frontend) 5. Custom domain — travora.app 6. Waitlist page + first 100 users

**Medium term (1-2 months):** 7. Duffel live keys — business registration needed 8. Module 23 — React Native mobile app 9. Module 22 — Trip history dashboard UI 10. Group/collaborative trip planning 11. Packing list feature

**Investor prep:** 12. 10-slide pitch deck 13. Demo video 14. Pre-seed raise — target $300K-500K

---

### Founder Background

Sid's BD background at Jyaba (strategic partnerships, client acquisition, revenue growth) and PM experience at Altum9 ground the investor narrative. He has broad interests in AI tooling, startup strategy, and digital marketing. Based in Kathmandu, Nepal — which gives Travora a unique South Asia market angle that none of the competitors are targeting.

---

### How to Run

bash

```bash
# Backend
cd C:\Users\Dell\Travora\travora-backend
.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000

# Frontend
cd C:\Users\Dell\Travora\travora-frontend
npm run dev
```

Swagger UI: `http://127.0.0.1:8000/docs` Frontend: `http://localhost:3000`

---

### Communication Style for AI Assistant

- Terse. No filler. No preamble.
- Give full code files — no snippets unless fixing one line.
- Run tools first, explain after.
- When there's an error — read it, find the exact line, fix it.
- When Sid says "start" — start building immediately.
- When Sid pastes code — read it fully before responding.
- Never suggest what Sid should do — tell him what to do.
- Caveman mode when requested — short sentences, no pleasantries.
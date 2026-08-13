
---

#### PHASE 1 — STABILIZE (This Week)

```
Step 1 — Fix 6 UX bugs
Step 2 — Add state persistence between messages
Step 3 — Tighten intent detection keywords
Step 4 — Fix origin/destination collision bug
Step 5 — Add expense CSV export endpoint
Step 6 — Add Stripe pre-authorization
```

---

#### PHASE 2 — FRONTEND REVAMP (Week 2)

```
Step 7  — Write v0.dev prompt (done ✅)
Step 8  — Generate dashboard with v0.dev
Step 9  — Wire frontend to backend API
Step 10 — Build guided planning UI (GuidedPlanning.tsx done ✅)
Step 11 — Add voice input (mic button + Web Speech API)
Step 12 — Add voice output (speaker button + browser TTS)
Step 13 — Add language switcher UI
Step 14 — Mobile responsive check
```

---

#### PHASE 3 — INFRASTRUCTURE (Week 3)

```
Step 15 — Module 8: Docker
          └── docker-compose.yml with 5 services
          └── FastAPI + ChromaDB + Qdrant + Redis + Supabase

Step 16 — Add Hotelbeds as second hotel source
          └── Fallback if Booking.com RapidAPI fails

Step 17 — Build unhappy path error flows
          └── Duffel down → fallback message
          └── Hotel API error → cached results
          └── Stripe fail → no booking made
          └── Budget exceeded → warn before booking
          └── Flight cancelled → alert + alternatives
```

---

#### PHASE 4 — LEGAL + TRUST (Week 3-4)

```
Step 18 — Hire travel lawyer for ToS
          └── Budget $2000-4000
          └── Liability caps
          └── Refund policy
          └── Data privacy policy

Step 19 — Add 30-second cancellation window
          └── Replace CONFIRM gate with auto-book + cancel window
          └── Push notification on booking
          └── Refund flow if cancelled

Step 20 — Add Merchant of Record setup
          └── Switch Stripe to pre-authorization model
          └── Capture only after supplier confirms
          └── Never hold user float
```

---

#### PHASE 5 — DEPLOY (Week 4)

```
Step 21 — Module 30: Deploy backend to Railway
          └── Set all environment variables
          └── Sentry for error monitoring
          └── PostHog for analytics

Step 22 — Deploy frontend to Vercel
          └── Connect to Railway backend URL
          └── Set NEXT_PUBLIC_BACKEND_URL

Step 23 — Custom domain
          └── Buy travora.app or travora.ai
          └── Point to Vercel

Step 24 — Switch to live API keys
          └── Booking.com ✅ already live
          └── Stripe → sk_live_ keys
          └── Duffel → pending business verification
          └── Resend → add verified domain

Step 25 — Smoke test production
          └── Full booking flow end to end
          └── Auth signup + login
          └── Hotel search + book
          └── Budget tracking
          └── Calendar sync
          └── Email confirmation
          └── PDF export
```

---

#### PHASE 6 — LAUNCH (Week 5)

```
Step 26 — Build waitlist page
          └── Chat interface as hero
          └── Email capture
          └── "Join 500 travelers planning smarter"

Step 27 — Add trip frequency dashboard
          └── "You've taken 8 trips this year"
          └── Average spend, most visited cities
          └── Retention mechanic between trips

Step 28 — Add booking intelligence capture
          └── ALTER TABLE bookings:
              route_type, price_sensitivity,
              booking_lead_days, searched_options, booked_rank

Step 29 — Launch on Hacker News
          └── Show HN: "I built an AI that books your entire trip in one conversation"

Step 30 — Launch on ProductHunt
Step 31 — Post in IndieHackers
Step 32 — Post in Twitter/X nomad + founder communities
Step 33 — Kathmandu tech community outreach

Step 34 — Target: 50 users in week 1, 100 by end of month
```

---

#### PHASE 7 — GROWTH (Month 2)

```
Step 35 — Reposition messaging
          └── Target: solo founders, freelancers, consultants
          └── "Travel agent for people who work for themselves"
          └── Update landing page, all copy

Step 36 — Pricing setup
          └── $29/month or $249/year
          └── Free tier: 3 trip plans, no booking
          └── Pro tier: unlimited + booking + memory + all features

Step 37 — Stripe subscription billing
          └── Add subscription plans to Stripe
          └── Gate features by plan in backend
          └── Upgrade flow in frontend

Step 38 — First supplier conversation
          └── Contact one Kathmandu hotel chain
          └── Negotiate preferred rates
          └── Your BD background is the unlock here

Step 39 — Module 23: Mobile app
          └── React Native via Expo
          └── Shared logic with Next.js
          └── Push notifications for safety alerts
          └── Offline itinerary access
          └── Receipt scan → auto expense log
```

---

#### PHASE 8 — INVESTOR READY (Month 2-3)

```
Step 40 — Build 10-slide pitch deck
          └── Slide 1: Problem — trip planning is broken
          └── Slide 2: Solution — autonomous AI travel agent
          └── Slide 3: Product — demo screenshots
          └── Slide 4: How it works — the full loop
          └── Slide 5: Market — $11T travel, $1.2T online booking
          └── Slide 6: Traction — users, bookings, retention
          └── Slide 7: Business model — subscription + commission
          └── Slide 8: Competitive landscape
          └── Slide 9: Team — Sid's BD + PM background
          └── Slide 10: Ask — pre-seed amount + use of funds

Step 41 — Record demo video
          └── 90 seconds max
          └── Full flow: type destination → itinerary → book → confirmed
          └── Show calendar event, email, budget tracker

Step 42 — Pre-seed raise
          └── Target: $300K-500K
          └── Use of funds: mobile app, team, marketing, legal
          └── Valuation: $3M-6M pre-money (Berkus/Scorecard method)
          └── Target investors: travel-focused VCs, South Asia angels

Step 43 — Apply to accelerators
          └── YC (next batch)
          └── Antler
          └── South Asia focused programs
```

---

#### PHASE 9 — SCALE (Month 3-6)

```
Step 44 — Duffel live keys
          └── Register business entity
          └── Apply for Duffel live access
          └── Real flight bookings enabled

Step 45 — Add Hotelbeds direct integration
          └── Apply for Hotelbeds API access
          └── Two hotel sources = resilience

Step 46 — Group/collaborative planning
          └── Multiple users on same trip
          └── Expense splitting
          └── Shared itinerary editing
          └── Invite link system

Step 47 — Packing list feature
          └── AI generates based on destination + duration + style
          └── Checklist UI in Planning tab
          └── Saves to Supabase

Step 48 — Community itineraries
          └── Users share public trip plans
          └── Browse by destination
          └── Copy and customize
          └── Social growth loop

Step 49 — Data moat milestone
          └── 1000 trips = meaningful preference data
          └── 10000 trips = defensible competitive moat
          └── Build recommendation engine from booking patterns

Step 50 — Series A prep
          └── $2M-5M raise
          └── Team of 3-5
          └── 10,000 active users
          └── $500K ARR
```

---

#### Summary View

```
Phase 1 — Stabilize        Week 1      Steps 1-6
Phase 2 — Frontend         Week 2      Steps 7-14
Phase 3 — Infrastructure   Week 3      Steps 15-17
Phase 4 — Legal            Week 3-4    Steps 18-20
Phase 5 — Deploy           Week 4      Steps 21-25
Phase 6 — Launch           Week 5      Steps 26-34
Phase 7 — Growth           Month 2     Steps 35-39
Phase 8 — Investor Ready   Month 2-3   Steps 40-43
Phase 9 — Scale            Month 3-6   Steps 44-50
```

**You are currently between Phase 1 and Phase 2.**

Fix the bugs. Build the frontend. Deploy. Get users. Everything else follows.
**File 1 — `travora-backend/services/routing_service.py`**

python

```python
from typing import list
import re

CITY_AIRPORT_MAP = {
    "New York": "JFK", "London": "LHR", "Paris": "CDG",
    "Tokyo": "NRT", "Bangkok": "BKK", "Singapore": "SIN",
    "Dubai": "DXB", "Sydney": "SYD", "Hong Kong": "HKG",
    "Kuala Lumpur": "KUL", "Bali": "DPS", "Mumbai": "BOM",
    "Delhi": "DEL", "Kathmandu": "KTM", "Colombo": "CMB",
    "Hanoi": "HAN", "Ho Chi Minh": "SGN", "Seoul": "ICN",
    "Beijing": "PEK", "Shanghai": "PVG", "Osaka": "KIX",
    "Amsterdam": "AMS", "Frankfurt": "FRA", "Rome": "FCO",
    "Barcelona": "BCN", "Lisbon": "LIS", "Istanbul": "IST",
    "Cairo": "CAI", "Nairobi": "NBO", "Lagos": "LOS",
    "Toronto": "YYZ", "Vancouver": "YVR", "Mexico City": "MEX",
    "Buenos Aires": "EZE", "São Paulo": "GRU", "Lima": "LIM"
}

def extract_cities_from_message(message: str) -> list[str]:
    cities = []
    patterns = [
        r'from\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)',
        r'to\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)',
        r'then\s+(?:to\s+)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)',
        r'via\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)',
        r'stop(?:over)?\s+in\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)'
    ]
    for pattern in patterns:
        matches = re.findall(pattern, message)
        for m in matches:
            if m.strip() not in cities:
                cities.append(m.strip())
    return cities


def get_airport_code(city: str) -> str:
    for key, code in CITY_AIRPORT_MAP.items():
        if city.lower() in key.lower() or key.lower() in city.lower():
            return code
    return city[:3].upper()


def build_multi_city_route(cities: list[str], dates: str = "") -> dict:
    if len(cities) < 2:
        return {"error": "Need at least 2 cities for multi-city routing"}

    segments = []
    for i in range(len(cities) - 1):
        origin = cities[i]
        dest = cities[i + 1]
        segments.append({
            "segment": i + 1,
            "from": origin,
            "to": dest,
            "from_code": get_airport_code(origin),
            "to_code": get_airport_code(dest),
            "estimated_price": _estimate_segment_price(origin, dest)
        })

    total_est = sum(s["estimated_price"] for s in segments)

    return {
        "route": " → ".join(cities),
        "cities": cities,
        "segments": segments,
        "total_stops": len(cities) - 1,
        "estimated_total": total_est,
        "tip": "Book each segment separately on Duffel or use a round-the-world ticket for better value."
    }


def _estimate_segment_price(origin: str, dest: str) -> float:
    # Rough estimate based on region
    asia_cities = ["Bangkok", "Singapore", "Tokyo", "Bali", "Hanoi",
                   "Seoul", "Kuala Lumpur", "Hong Kong", "Kathmandu"]
    europe_cities = ["London", "Paris", "Amsterdam", "Rome", "Barcelona", "Lisbon"]
    
    both_asia = any(c in origin for c in asia_cities) and any(c in dest for c in asia_cities)
    both_europe = any(c in origin for c in europe_cities) and any(c in dest for c in europe_cities)
    
    if both_asia:
        return 120.0
    elif both_europe:
        return 90.0
    else:
        return 450.0
```

---

**File 2 — `travora-backend/routers/routing.py`**

python

```python
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import list
from middleware.auth import get_current_user
from services.routing_service import build_multi_city_route, extract_cities_from_message

router = APIRouter(prefix="/routing", tags=["Routing"])

class RouteRequest(BaseModel):
    cities: list[str]
    dates: str = ""

@router.post("/multi-city")
async def multi_city_route(
    req: RouteRequest,
    user=Depends(get_current_user)
):
    return build_multi_city_route(req.cities, req.dates)
```

---

**Add multi-city intent to orchestrator `classify_intent`:**

python

```python
elif any(w in message for w in [
    "multi city", "multi-city", "multiple cities",
    "stop in", "stopover", "round the world",
    "then to", "and then", "via"
]) and any(w in message for w in ["fly", "flight", "travel", "trip"]):
    intent = "multi_city"
```

**Add to `route_by_phase`:**

python

```python
if intent == "multi_city":
    return "multi_city_handler"
```

**Add node:**

python

```python
async def multi_city_handler(state: TravoraState) -> TravoraState:
    from services.routing_service import extract_cities_from_message, build_multi_city_route

    message = state.get("current_message", "")
    cities = extract_cities_from_message(message)

    if not cities or len(cities) < 2:
        return {
            **state,
            "response": (
                "I can help plan a multi-city trip! "
                "Tell me your cities — for example: "
                "'I want to fly from London to Bangkok, then to Bali, then to Singapore'"
            )
        }

    route = build_multi_city_route(cities, state.get("dates", ""))

    if "error" in route:
        return {**state, "response": route["error"]}

    reply = f"**Multi-city route: {route['route']}**\n\n"
    for seg in route["segments"]:
        reply += (
            f"Segment {seg['segment']}: "
            f"{seg['from']} ({seg['from_code']}) → "
            f"{seg['to']} ({seg['to_code']}) "
            f"~${seg['estimated_price']}\n"
        )
    reply += f"\n**Estimated total: ${route['estimated_total']}**\n\n"
    reply += f"💡 {route['tip']}\n\nWant me to search actual flights for each segment?"

    return {
        **state,
        "response": reply,
        "tool_results": {
            **(state.get("tool_results") or {}),
            "multi_city_route": route
        }
    }
```

**Add to graph:**

python

```python
graph.add_node("multi_city_handler", multi_city_handler)
graph.add_edge("multi_city_handler", END)
```

**Add to conditional edges:**

python

```python
"multi_city_handler": "multi_city_handler"
```

**Wire into `main.py`:**

python

```python
from routers import visa, pdf, insurance, routing
app.include_router(visa.router)
app.include_router(pdf.router)
app.include_router(insurance.router)
app.include_router(routing.router)
```

---

**Install all packages needed:**

bash

```bash
python -m pip install reportlab
```

---

**Test all 4 modules:**

Visa:

json

```json
{"message": "do I need a visa for Thailand with a US passport", "session_id": "visa-test-1"}
```
{ "reply": "As a US passport holder, you're eligible for a 30-day visa exemption on arrival in Thailand. This means you don't need to obtain a visa in advance. You can enter Thailand without a visa and stay for up to 30 days. However, please ensure your passport is valid for at least six months beyond your intended stay in Thailand.", "session_id": "visa-test-1", "trip_id": null, "itinerary": null, "requires_confirmation": false, "flight_options": null, "hotel_options": null, "confirmation_data": null }

PDF — hit `/pdf/itinerary` directly in Swagger with the test JSON from Module 27 above.

Insurance:

json

```json
{"message": "I need travel insurance for Bangkok", "session_id": "insurance-test-1"}
```
{ "reply": "**Travel Insurance Quote for Thailand**\n\nCoverage includes:\n• Medical: $100,000 per person\n• Emergency evacuation: $500,000 per person\n• Baggage: $1,500 per person\n• Trip delay: $200 per day (max 5 days)\n\n**Total Premium: $28.0 USD**\nRisk level: Medium Risk\n\nWant to add insurance to your trip?", "session_id": "insurance-test-1", "trip_id": null, "itinerary": null, "requires_confirmation": false, "flight_options": null, "hotel_options": null, "confirmation_data": null }
Multi-city:

json

```json
{"message": "I want to fly from London to Bangkok then to Bali then to Singapore", "session_id": "multi-test-1"}
```
{ "reply": 
"I found 3 flights from London to Thailand on 2025-10-01:\n\n**Option 1: Air India ⭐ **RECOMMENDED****\n Flight: AI112\n Departure: 21:00 on 2025-10-01\n Duration: 15h 00m\n Stops: 1\n Price: $580.00\n Budget used: 29% of your $2,000.00 budget\n\n**Option 2: Qatar Airways**\n Flight: QR557\n Departure: 08:00 on 2025-10-01\n Duration: 14h 30m\n Stops: 1\n Price: $650.00\n Budget used: 32% of your $2,000.00 budget\n\n**Option 3: Emirates**\n Flight: EK612\n Departure: 14:00 on 2025-10-01\n Duration: 16h 30m\n Stops: 1\n Price: $720.00\n Budget used: 36% of your $2,000.00 budget\n\nWhich option would you like to book? Say **'book option 1'**, **'book option 2'**, or **'book option 3'**.", "session_id": "multi-test-1", "trip_id": null, "itinerary": null, "requires_confirmation": false, "flight_options": [ { "offer_id": "mock_offer_003", "airline": "Air India", "flight_number": "AI112", "departure": "2025-10-01T21:00:00", "arrival": "2025-10-01T12:00:00+1", "duration": "PT15H00M", "stops": 1, "price_usd": 580, "currency": "USD", "value_score": 0.655 }, { "offer_id": "mock_offer_001", "airline": "Qatar Airways", "flight_number": "QR557", "departure": "2025-10-01T08:00:00", "arrival": "2025-10-01T22:30:00", "duration": "PT14H30M", "stops": 1, "price_usd": 650, "currency": "USD", "value_score": 0.642 }, { "offer_id": "mock_offer_002", "airline": "Emirates", "flight_number": "EK612", "departure": "2025-10-01T14:00:00", "arrival": "2025-10-01T06:30:00+1", "duration": "PT16H30M", "stops": 1, "price_usd": 720, "currency": "USD", "value_score": 0.607 } ], "hotel_options": null, "confirmation_data": null }

Restart uvicorn. Tell me what errors you get.
**Module 25 — Activity Booking (Viator)**

**Step 1 — Get Viator API key**

Go here: [https://partnerresources.viator.com/travel-commerce/affiliate/sign-up/](https://partnerresources.viator.com/travel-commerce/affiliate/sign-up/)

Sign up as affiliate. Get API key. Add to `.env`:

My Key:
3d374468-951a-4986-b897-a06d5c7e36aa

bash

```bash
VIATOR_API_KEY=3d374468-951a-4986-b897-a06d5c7e36aa
```

Add to `config.py`:

python

```python
viator_api_key: str = ""
```

---

**File 1 — `travora-backend/mcp/viator.py`**

python

```python
import httpx
from config import settings

VIATOR_BASE = "https://api.viator.com/partner"

def _headers():
    return {
        "exp-api-key": settings.viator_api_key,
        "Accept": "application/json;version=2.0",
        "Content-Type": "application/json"
    }

def _mock_activities(destination: str) -> dict:
    return {
        "destination": destination,
        "activities": [
            {
                "activity_id": "mock_act_001",
                "name": f"City Tour of {destination}",
                "duration": "4 hours",
                "price": 45,
                "currency": "USD",
                "rating": 4.7,
                "reviews": 1240,
                "image": "https://images.unsplash.com/featured/?city-tour",
                "category": "Tours"
            },
            {
                "activity_id": "mock_act_002",
                "name": f"Street Food Tour {destination}",
                "duration": "3 hours",
                "price": 35,
                "currency": "USD",
                "rating": 4.9,
                "reviews": 890,
                "image": "https://images.unsplash.com/featured/?food-tour",
                "category": "Food"
            },
            {
                "activity_id": "mock_act_003",
                "name": f"Day Trip from {destination}",
                "duration": "8 hours",
                "price": 85,
                "currency": "USD",
                "rating": 4.6,
                "reviews": 567,
                "image": "https://images.unsplash.com/featured/?day-trip",
                "category": "Day Trips"
            }
        ]
    }

async def search_activities(
    destination: str,
    budget: float = 0
) -> dict:
    if not settings.viator_api_key:
        print("[Viator] No API key — using mock data")
        return _mock_activities(destination)

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            # Search destination ID first
            dest_res = await client.post(
                f"{VIATOR_BASE}/search/freetext",
                headers=_headers(),
                json={
                    "searchTerm": destination,
                    "searchTypes": [{"searchType": "DESTINATIONS"}],
                    "currency": "USD"
                }
            )

            if dest_res.status_code != 200:
                return _mock_activities(destination)

            dest_data = dest_res.json()
            destinations = dest_data.get("destinations", {}).get("results", [])
            if not destinations:
                return _mock_activities(destination)

            dest_id = destinations[0].get("destinationId") or destinations[0].get("ref")

            # Search activities
            activity_res = await client.post(
                f"{VIATOR_BASE}/products/search",
                headers=_headers(),
                json={
                    "filtering": {
                        "destination": str(dest_id),
                        "lowestPrice": 0,
                        "highestPrice": budget if budget else 500
                    },
                    "sorting": {
                        "sort": "TRAVELER_RATING",
                        "order": "DESCENDING"
                    },
                    "pagination": {
                        "start": 1,
                        "count": 5
                    },
                    "currency": "USD"
                }
            )

            if activity_res.status_code != 200:
                return _mock_activities(destination)

            data = activity_res.json()
            products = data.get("products", [])

            activities = []
            for p in products:
                pricing = p.get("pricing", {}).get("summary", {})
                activities.append({
                    "activity_id": p.get("productCode"),
                    "name": p.get("title"),
                    "duration": p.get("duration", {}).get("fixedDurationInMinutes", ""),
                    "price": pricing.get("fromPrice", 0),
                    "currency": "USD",
                    "rating": p.get("reviews", {}).get("combinedAverageRating", 0),
                    "reviews": p.get("reviews", {}).get("totalReviews", 0),
                    "image": p.get("images", [{}])[0].get("variants", [{}])[0].get("url", ""),
                    "category": p.get("categories", [{}])[0].get("name", "Activity")
                })

            return {
                "destination": destination,
                "activities": activities or _mock_activities(destination)["activities"]
            }

    except Exception as e:
        print(f"[Viator] Error: {e}")
        return _mock_activities(destination)
```

---

**File 2 — `travora-backend/agents/activity_agent.py`**

python

```python
from mcp.viator import search_activities
from typing import Optional

async def search_and_format_activities(
    destination: str,
    budget: float = 0
) -> dict:
    print(f"[Activity Agent] Searching activities in {destination}")
    results = await search_activities(destination, budget)
    activities = results.get("activities", [])[:3]

    cards = []
    for i, act in enumerate(activities, 1):
        cards.append({
            "option": i,
            "activity_id": act.get("activity_id"),
            "name": act.get("name"),
            "duration": act.get("duration"),
            "price": act.get("price"),
            "currency": act.get("currency", "USD"),
            "rating": act.get("rating"),
            "reviews": act.get("reviews"),
            "image": act.get("image"),
            "category": act.get("category")
        })

    return {"activities": cards}
```

---

**File 3 — `travora-backend/routers/activities.py`**

python

```python
from fastapi import APIRouter, Depends
from middleware.auth import get_current_user
from agents.activity_agent import search_and_format_activities
from typing import Optional

router = APIRouter(prefix="/activities", tags=["Activities"])

@router.get("/search/{destination}")
async def search_activities(
    destination: str,
    budget: Optional[float] = 0,
    user=Depends(get_current_user)
):
    return await search_and_format_activities(destination, budget)
```

---

**File 4 — add activity intent to orchestrator**

In `classify_intent` add:

python

```python
elif any(w in message for w in [
    "activity", "activities", "things to do",
    "tour", "experience", "attraction", "sightseeing"
]):
    intent = "search_activities"
```

In `route_by_phase` add:

python

```python
if intent == "search_activities":
    return "activity_handler"
```

Add new node function:

python

```python
async def activity_handler(state: TravoraState) -> TravoraState:
    from agents.activity_agent import search_and_format_activities

    destination = state.get("destination", "")
    budget = state.get("budget") or 0

    if not destination:
        return {
            **state,
            "response": "Where would you like to find activities? Tell me the destination."
        }

    logger.info(f"[Activity Handler] Searching {destination}")
    result = await search_and_format_activities(destination, budget)
    activities = result.get("activities", [])

    if not activities:
        return {
            **state,
            "response": f"No activities found for {destination}. Try a different destination."
        }

    reply = f"Here are top activities in {destination}:\n\n"
    for act in activities:
        reply += (
            f"**{act['option']}. {act['name']}**\n"
            f"   Category: {act['category']} | "
            f"Duration: {act['duration']} | "
            f"Price: ${act['price']} | "
            f"Rating: ⭐ {act['rating']}\n\n"
        )
    reply += "Which activity interests you?"

    return {
        **state,
        "response": reply,
        "tool_results": {
            **(state.get("tool_results") or {}),
            "activities": activities
        }
    }
```

Add to graph in `build_travora_graph`:

python

```python
graph.add_node("activity_handler", activity_handler)
graph.add_edge("activity_handler", END)
```

Add to conditional edges:

python

```python
"activity_handler": "activity_handler"
```

---

**File 5 — wire into `main.py`**

python

```python
from routers import safety, activities
app.include_router(safety.router)
app.include_router(activities.router)
```

---

Restart uvicorn. Test safety:

json

```json
{
  "message": "is it safe to travel to Bangkok",
  "session_id": "safety-test-1"
}
```

{ "reply": "Bangkok is a popular tourist destination and generally considered safe for travelers. However, as with any major city, petty crimes like pickpocketing and scams can occur. \n\nTo stay safe in Bangkok:\n- Be mindful of your belongings, especially in crowded areas.\n- Use reputable taxi services or ride-hailing apps.\n- Avoid traveling alone at night.\n- Stay informed about local conditions and follow advice from authorities.\n\nCheck the official tourism website for the most up-to-date information. You've shown interest in Bangkok before, and with proper precautions, you can have a safe and enjoyable trip. Would you like me to help with planning your itinerary or booking accommodations?", "session_id": "safety-test-1", "trip_id": null, "itinerary": null, "requires_confirmation": false, "flight_options": null, "hotel_options": null, "confirmation_data": null }

Test activities:

json

```json
{
  "message": "what activities can I do in Bangkok",
  "session_id": "activity-test-1"
}
```

{ "reply": "Bangkok is an amazing city. You can explore the Grand Palace, visit the famous Wat Phra Kaew temple, take a boat ride along the Chao Phraya River, or try some delicious street food at night markets like Chatuchak or Rot Fai. You can also visit the Jim Thompson House to learn about Thai architecture and art, or shop at MBK Center or Siam Paragon. \n\nWhen do you plan to travel to Bangkok?", "session_id": "activity-test-1", "trip_id": null, "itinerary": null, "requires_confirmation": false, "flight_options": null, "hotel_options": null, "confirmation_data": null }

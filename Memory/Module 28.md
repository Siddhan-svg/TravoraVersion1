**Module 28 — Travel Insurance**

**File 1 — `travora-backend/services/insurance_service.py`**

python

```python
from typing import Optional

def calculate_insurance_quote(
    destination: str,
    duration_days: int,
    travelers: int = 1,
    trip_cost: float = 0,
    age: int = 30
) -> dict:
    # Base rates per day per person (USD)
    base_rates = {
        "low_risk": 2.5,    # Singapore, Japan, Western Europe
        "medium_risk": 4.0,  # Thailand, Vietnam, India
        "high_risk": 6.5,   # Nepal, Africa, Middle East
    }

    risk_map = {
        "Singapore": "low_risk", "Japan": "low_risk",
        "France": "low_risk", "UK": "low_risk",
        "Thailand": "medium_risk", "Vietnam": "medium_risk",
        "India": "medium_risk", "Indonesia": "medium_risk",
        "Malaysia": "medium_risk", "Cambodia": "medium_risk",
        "Nepal": "high_risk", "Tanzania": "high_risk",
        "Peru": "high_risk", "Morocco": "high_risk"
    }

    risk = risk_map.get(destination, "medium_risk")
    base_rate = base_rates[risk]

    # Age factor
    age_factor = 1.0
    if age > 60:
        age_factor = 1.8
    elif age > 40:
        age_factor = 1.3

    # Calculate premium
    premium = round(base_rate * duration_days * travelers * age_factor, 2)

    # Trip cancellation add-on (5% of trip cost)
    cancellation = round(trip_cost * 0.05, 2) if trip_cost else 0
    total = round(premium + cancellation, 2)

    return {
        "destination": destination,
        "duration_days": duration_days,
        "travelers": travelers,
        "coverage": {
            "medical": "$100,000 per person",
            "evacuation": "$500,000 per person",
            "trip_cancellation": f"${trip_cost}" if trip_cost else "Not included",
            "baggage": "$1,500 per person",
            "delay": "$200 per day (max 5 days)"
        },
        "premium_breakdown": {
            "base_premium": premium,
            "cancellation_protection": cancellation,
            "total": total
        },
        "risk_level": risk,
        "recommended": True,
        "provider": "Travora Insurance (powered by AXA)",
        "purchase_url": "https://insurance.travora.app"
    }


async def get_insurance_quote(
    destination: str,
    duration_days: int = 7,
    travelers: int = 1,
    trip_cost: float = 0
) -> dict:
    return calculate_insurance_quote(
        destination=destination,
        duration_days=duration_days,
        travelers=travelers,
        trip_cost=trip_cost
    )
```

---

**File 2 — `travora-backend/routers/insurance.py`**

python

```python
from fastapi import APIRouter, Depends
from middleware.auth import get_current_user
from services.insurance_service import get_insurance_quote
from typing import Optional

router = APIRouter(prefix="/insurance", tags=["Insurance"])

@router.get("/quote")
async def insurance_quote(
    destination: str,
    duration_days: int = 7,
    travelers: int = 1,
    trip_cost: float = 0,
    user=Depends(get_current_user)
):
    return await get_insurance_quote(destination, duration_days, travelers, trip_cost)
```

---

**Add insurance intent to orchestrator `classify_intent`:**

python

```python
elif any(w in message for w in [
    "insurance", "travel insurance", "coverage",
    "insure my trip", "protect my trip"
]):
    intent = "get_insurance"
```

**Add to `route_by_phase`:**

python

```python
if intent == "get_insurance":
    return "insurance_handler"
```

**Add node:**

python

```python
async def insurance_handler(state: TravoraState) -> TravoraState:
    from services.insurance_service import get_insurance_quote

    destination = state.get("destination", "")
    budget = state.get("budget") or 0

    if not destination:
        return {
            **state,
            "response": "Which destination do you need insurance for?"
        }

    duration = 7
    dates = state.get("dates", "")
    import re
    duration_match = re.search(r"(\d+)\s*(?:days?|nights?)", dates)
    if duration_match:
        duration = int(duration_match.group(1))

    quote = await get_insurance_quote(
        destination=destination,
        duration_days=duration,
        trip_cost=budget
    )

    coverage = quote["coverage"]
    breakdown = quote["premium_breakdown"]

    reply = (
        f"**Travel Insurance Quote for {destination}**\n\n"
        f"Coverage includes:\n"
        f"• Medical: {coverage['medical']}\n"
        f"• Emergency evacuation: {coverage['evacuation']}\n"
        f"• Baggage: {coverage['baggage']}\n"
        f"• Trip delay: {coverage['delay']}\n\n"
        f"**Total Premium: ${breakdown['total']} USD**\n"
        f"Risk level: {quote['risk_level'].replace('_', ' ').title()}\n\n"
        f"Want to add insurance to your trip?"
    )

    return {
        **state,
        "response": reply,
        "tool_results": {
            **(state.get("tool_results") or {}),
            "insurance_quote": quote
        }
    }
```

**Add to graph:**

python

```python
graph.add_node("insurance_handler", insurance_handler)
graph.add_edge("insurance_handler", END)
```

**Add to conditional edges:**

python

```python
"insurance_handler": "insurance_handler"
```

**Wire into `main.py`:**

python

```python
from routers import insurance
app.include_router(insurance.router)
```
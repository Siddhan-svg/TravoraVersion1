**File 1 — `travora-backend/services/visa_service.py`**

python

```python
import httpx
from config import settings

# Static visa database — replace with IATA TIMATIC API in production
VISA_DATA = {
    ("US", "Thailand"): {"required": False, "duration": "30 days", "notes": "Visa on arrival available"},
    ("US", "Japan"): {"required": False, "duration": "90 days", "notes": "No visa required"},
    ("US", "India"): {"required": True, "duration": "varies", "notes": "e-Visa available online"},
    ("US", "Nepal"): {"required": True, "duration": "30-90 days", "notes": "Visa on arrival available"},
    ("US", "Vietnam"): {"required": True, "duration": "90 days", "notes": "e-Visa available"},
    ("US", "Indonesia"): {"required": False, "duration": "30 days", "notes": "Free visa on arrival"},
    ("US", "Singapore"): {"required": False, "duration": "90 days", "notes": "No visa required"},
    ("US", "Malaysia"): {"required": False, "duration": "90 days", "notes": "No visa required"},
    ("UK", "Thailand"): {"required": False, "duration": "30 days", "notes": "Visa on arrival"},
    ("UK", "India"): {"required": True, "duration": "varies", "notes": "e-Visa available"},
    ("UK", "Nepal"): {"required": True, "duration": "30-90 days", "notes": "Visa on arrival"},
    ("IN", "Thailand"): {"required": False, "duration": "30 days", "notes": "Visa on arrival"},
    ("IN", "Nepal"): {"required": False, "duration": "unlimited", "notes": "No visa required for Indians"},
    ("IN", "Singapore"): {"required": True, "duration": "30 days", "notes": "Apply in advance"},
    ("NP", "India"): {"required": False, "duration": "unlimited", "notes": "No visa required"},
    ("NP", "Thailand"): {"required": False, "duration": "30 days", "notes": "Visa on arrival"},
    ("NP", "Singapore"): {"required": True, "duration": "30 days", "notes": "Apply in advance"},
}

async def check_visa(passport_country: str, destination: str) -> dict:
    key = (passport_country.upper(), destination)
    
    # Try exact match
    visa_info = VISA_DATA.get(key)
    
    if not visa_info:
        # Default response
        return {
            "passport": passport_country,
            "destination": destination,
            "required": None,
            "duration": "Unknown",
            "notes": "Please check your country's embassy website for accurate visa requirements.",
            "source": "manual_check_required"
        }

    return {
        "passport": passport_country,
        "destination": destination,
        "required": visa_info["required"],
        "duration": visa_info["duration"],
        "notes": visa_info["notes"],
        "source": "travora_database"
    }
```

---

**File 2 — `travora-backend/routers/visa.py`**

python

```python
from fastapi import APIRouter, Depends
from middleware.auth import get_current_user
from services.visa_service import check_visa

router = APIRouter(prefix="/visa", tags=["Visa"])

@router.get("/check")
async def visa_check(
    passport: str,
    destination: str,
    user=Depends(get_current_user)
):
    return await check_visa(passport, destination)
```

---

**File 3 — add to orchestrator `classify_intent`:**

python

```python
elif any(w in message for w in [
    "visa", "passport", "entry requirement",
    "do i need visa", "visa required"
]):
    intent = "check_visa"
```

**Add to `route_by_phase`:**

python

```python
if intent == "check_visa":
    return "visa_handler"
```

**Add node:**

python

```python
async def visa_handler(state: TravoraState) -> TravoraState:
    from services.visa_service import check_visa

    destination = state.get("destination", "")
    message = state.get("current_message", "").lower()

    if not destination:
        return {
            **state,
            "response": "Which country are you traveling to? And what passport do you hold?"
        }

    # Try to extract passport country from message
    passport = "US"  # default
    passport_map = {
        "american": "US", "us passport": "US", "usa": "US",
        "british": "UK", "uk passport": "UK",
        "indian": "IN", "india passport": "IN",
        "nepali": "NP", "nepal passport": "NP",
        "australian": "AU", "canadian": "CA"
    }
    for keyword, code in passport_map.items():
        if keyword in message:
            passport = code
            break

    result = await check_visa(passport, destination)

    if result["required"] is None:
        reply = (
            f"I don't have specific visa data for {passport} passport holders "
            f"traveling to {destination}. Please check your country's official "
            f"embassy website or https://www.iatatravelcentre.com for accurate requirements."
        )
    elif result["required"]:
        reply = (
            f"**Visa required** for {destination} with a {passport} passport.\n\n"
            f"Duration: {result['duration']}\n"
            f"Notes: {result['notes']}"
        )
    else:
        reply = (
            f"**No visa required** for {destination} with a {passport} passport!\n\n"
            f"Stay duration: {result['duration']}\n"
            f"Notes: {result['notes']}"
        )

    return {**state, "response": reply}
```

**Add to graph:**

python

```python
graph.add_node("visa_handler", visa_handler)
graph.add_edge("visa_handler", END)
```

**Add to conditional edges:**

python

```python
"visa_handler": "visa_handler"
```

**Wire into `main.py`:**

python

```python
from routers import visa
app.include_router(visa.router)
```
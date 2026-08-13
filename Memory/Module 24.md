**Module 24 — Safety Alerts**

**File 1 — `travora-backend/services/safety_service.py`**

python

```python
import httpx
import os
from config import settings

async def get_safety_alerts(destination: str) -> dict:
    alerts = []

    # Tomorrow.io weather alerts
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            res = await client.get(
                "https://api.tomorrow.io/v4/weather/realtime",
                params={
                    "location": destination,
                    "apikey": settings.tomorrow_api_key,
                    "fields": "weatherCode,windSpeed,precipitationIntensity"
                }
            )
            if res.status_code == 200:
                data = res.json()
                values = data.get("data", {}).get("values", {})
                wind = values.get("windSpeed", 0)
                rain = values.get("precipitationIntensity", 0)

                if wind > 20:
                    alerts.append({
                        "type": "weather",
                        "severity": "high",
                        "message": f"Strong winds ({wind} m/s) in {destination}"
                    })
                if rain > 5:
                    alerts.append({
                        "type": "weather",
                        "severity": "medium",
                        "message": f"Heavy rain expected in {destination}"
                    })
    except Exception as e:
        print(f"[Safety] Weather check failed: {e}")

    # Mock travel advisory (replace with IATA in V3 full)
    advisories = {
        "Afghanistan": {"level": 4, "message": "Do not travel"},
        "Ukraine": {"level": 4, "message": "Do not travel — active conflict"},
        "Syria": {"level": 4, "message": "Do not travel"},
        "Iran": {"level": 3, "message": "Reconsider travel"},
        "Pakistan": {"level": 3, "message": "Reconsider travel"},
        "Egypt": {"level": 2, "message": "Exercise increased caution"},
        "Turkey": {"level": 2, "message": "Exercise increased caution"},
        "India": {"level": 2, "message": "Exercise increased caution"},
        "Nepal": {"level": 1, "message": "Exercise normal precautions"},
        "Thailand": {"level": 1, "message": "Exercise normal precautions"},
        "Japan": {"level": 1, "message": "Exercise normal precautions"},
        "Singapore": {"level": 1, "message": "Exercise normal precautions"},
    }

    advisory = advisories.get(destination)
    if advisory:
        severity = "high" if advisory["level"] >= 3 else "medium" if advisory["level"] == 2 else "low"
        alerts.append({
            "type": "advisory",
            "severity": severity,
            "level": advisory["level"],
            "message": advisory["message"]
        })

    return {
        "destination": destination,
        "alerts": alerts,
        "safe": all(a["severity"] != "high" for a in alerts),
        "alert_count": len(alerts)
    }
```

---

**File 2 — `travora-backend/routers/safety.py`**

python

```python
from fastapi import APIRouter, Depends
from middleware.auth import get_current_user
from services.safety_service import get_safety_alerts

router = APIRouter(prefix="/safety", tags=["Safety"])

@router.get("/alerts/{destination}")
async def safety_alerts(
    destination: str,
    user=Depends(get_current_user)
):
    return await get_safety_alerts(destination)
```

---

**File 3 — wire into orchestrator `info_handler`**

In `info_handler` in `orchestrator.py` add:

python

```python
async def info_handler(state: TravoraState) -> TravoraState:
    from services.safety_service import get_safety_alerts

    destination = state.get("destination", "")
    query = state["current_message"]

    # Check safety alerts if safety-related query
    safety_context = ""
    safety_keywords = ["safe", "safety", "danger", "alert", "warning", "advisory"]
    if any(k in query.lower() for k in safety_keywords) and destination:
        safety_data = await get_safety_alerts(destination)
        if safety_data["alerts"]:
            safety_context = "\n\nCurrent alerts:\n"
            for alert in safety_data["alerts"]:
                safety_context += f"- [{alert['severity'].upper()}] {alert['message']}\n"

    rag_context = retrieve(query)
    search_results = await search_travel_info(f"{destination} {query}")

    base_prompt = await build_system_prompt(
        state.get("user_id") or state.get("session_id"),
        query
    )

    system = f"""{base_prompt}
Answer the user's question accurately.
Destination: {destination}
RAG context: {rag_context}
Current info: {search_results[:500] if search_results else 'Not available'}
{safety_context}
Be honest about safety concerns."""

    reply = await call_llm(system, state.get("messages", []), query)
    return {**state, "response": reply}
```

---

**File 4 — wire into `main.py`**

python

```python
from routers import safety
app.include_router(safety.router)
```
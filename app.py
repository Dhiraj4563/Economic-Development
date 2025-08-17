from flask import Flask, render_template, jsonify, request
import requests
from datetime import datetime

app = Flask(__name__)

# ---- Static country list (ISO3 -> Name) for convenience ----
COUNTRIES = {
    "IND": "India", "USA": "United States", "CHN": "China", "JPN": "Japan",
    "DEU": "Germany", "GBR": "United Kingdom", "FRA": "France", "BRA": "Brazil",
    "RUS": "Russian Federation", "ZAF": "South Africa", "AUS": "Australia",
    "CAN": "Canada", "KOR": "Korea, Rep.", "IDN": "Indonesia", "MEX": "Mexico"
}

# World Bank indicators (see: https://data.worldbank.org/indicator)
INDICATORS = {
    "gdp_usd": ("NY.GDP.MKTP.CD", "GDP (current US$)"),
    "inflation_pct": ("FP.CPI.TOTL.ZG", "Inflation, consumer prices (annual %)"),
    "unemployment_pct": ("SL.UEM.TOTL.ZS", "Unemployment, total (% of total labor force)")
}

def fetch_indicator_series(iso3: str, indicator_code: str, per_page: int = 70):
    """Fetch time series data for a country/indicator from World Bank API."""
    url = f"https://api.worldbank.org/v2/country/{iso3}/indicator/{indicator_code}"
    params = {"format": "json", "per_page": per_page}
    try:
        r = requests.get(url, params=params, timeout=15)
        r.raise_for_status()
        payload = r.json()
        if not isinstance(payload, list) or len(payload) < 2 or payload[1] is None:
            return []
        rows = []
        for row in payload[1]:
            date = row.get("date")
            value = row.get("value")
            if date is None or value is None:
                continue
            try:
                rows.append({"date": int(date), "value": float(value)})
            except Exception:
                continue
        rows.sort(key=lambda x: x["date"])
        return rows
    except Exception:
        return []

@app.route("/")
def index():
    return render_template("index.html", countries=COUNTRIES)

@app.route("/factors")
def factors():
    return render_template("factors.html")

@app.route("/charts")
def charts():
    return render_template("charts.html", countries=COUNTRIES, indicators=INDICATORS)

@app.route("/news")
def news():
    # Static page (you can wire this to a news API later if you want)
    return render_template("news.html")

@app.route("/resources")
def resources():
    return render_template("resources.html")

# ---------- API endpoints ----------

@app.get("/api/countries")
def api_countries():
    """Return country map."""
    return jsonify(COUNTRIES)

@app.get("/api/compare")
def api_compare():
    """
    Compare two countries for GDP (US$), Inflation (%), Unemployment (%).
    Query params: country1=IND&country2=USA
    """
    c1 = (request.args.get("country1") or "IND").upper()
    c2 = (request.args.get("country2") or "USA").upper()
    if c1 not in COUNTRIES or c2 not in COUNTRIES:
        return jsonify({"error": "Unknown ISO3 code. Use /api/countries to see options."}), 400

    result = {
        "countries": {"c1": c1, "c2": c2, "names": {c1: COUNTRIES[c1], c2: COUNTRIES[c2]}},
        "data": {},
        "labels": {k: INDICATORS[k][1] for k in INDICATORS},
        "fetched_at": datetime.utcnow().isoformat() + "Z"
    }

    for key, (indicator_code, _label) in INDICATORS.items():
        result["data"][key] = {
            c1: fetch_indicator_series(c1, indicator_code),
            c2: fetch_indicator_series(c2, indicator_code),
        }

    return jsonify(result)

@app.get("/api/timeline")
def api_timeline():
    """Demo timeline points; you can later make this data-driven."""
    country = (request.args.get("country") or "IND").upper()
    demo = [
        {"year": 1991, "event": "Major liberalization & reforms."},
        {"year": 2008, "event": "Global Financial Crisis impact."},
        {"year": 2016, "event": "Digitalization push; fintech rises."},
        {"year": 2020, "event": "COVID-19 shock; fiscal & monetary response."},
        {"year": 2023, "event": "Post-pandemic recovery & inflation management."}
    ]
    return jsonify({"country": country, "timeline": demo})

if __name__ == "__main__":
    app.run(debug=True)

document.addEventListener("DOMContentLoaded", () => {
  // Footer year
  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  // Theme toggle
  const root = document.documentElement;
  const toggle = document.getElementById("themeToggle");
  const saved = localStorage.getItem("theme");
  if (saved) root.setAttribute("data-theme", saved);
  if (toggle) {
    toggle.addEventListener("click", () => {
      const cur = root.getAttribute("data-theme");
      const next = cur === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("theme", next);
    });
  }

  // Charts page logic
  const btn = document.getElementById("btnCompare");
  if (!btn) return;

  const c1 = document.getElementById("country1");
  const c2 = document.getElementById("country2");
  let gdpChart, inflationChart, unempChart;

  async function compare() {
    const url = `/api/compare?country1=${encodeURIComponent(c1.value)}&country2=${encodeURIComponent(c2.value)}`;
    const res = await fetch(url);
    const payload = await res.json();
    if (payload.error) {
      alert(payload.error);
      return;
    }
    const cc1 = payload.countries.c1;
    const cc2 = payload.countries.c2;

    function seriesToXY(series, years = 25) {
      const last = series.slice(-years);
      return {
        labels: last.map(d => d.date),
        values: last.map(d => d.value)
      };
    }

    // GDP
    const g1 = seriesToXY(payload.data.gdp_usd[cc1]);
    const g2 = seriesToXY(payload.data.gdp_usd[cc2]);
    if (gdpChart) gdpChart.destroy();
    gdpChart = new Chart(document.getElementById("gdpChart"), {
      type: "line",
      data: {
        labels: g1.labels,
        datasets: [
          { label: `GDP (US$) - ${cc1}`, data: g1.values },
          { label: `GDP (US$) - ${cc2}`, data: g2.values }
        ]
      },
      options: {
        responsive: true,
        interaction: { mode: "index", intersect: false },
        plugins: { title: { display: true, text: "GDP (current US$)" } },
        scales: { y: { ticks: { callback: v => Intl.NumberFormat().format(v) } } }
      }
    });

    // Inflation
    const i1 = seriesToXY(payload.data.inflation_pct[cc1]);
    const i2 = seriesToXY(payload.data.inflation_pct[cc2]);
    if (inflationChart) inflationChart.destroy();
    inflationChart = new Chart(document.getElementById("inflationChart"), {
      type: "line",
      data: {
        labels: i1.labels,
        datasets: [
          { label: `Inflation % - ${cc1}`, data: i1.values },
          { label: `Inflation % - ${cc2}`, data: i2.values }
        ]
      },
      options: {
        responsive: true,
        interaction: { mode: "index", intersect: false },
        plugins: { title: { display: true, text: "Inflation (CPI, annual %)" } },
        scales: { y: { ticks: { callback: v => `${v}%` } } }
      }
    });

    // Unemployment
    const u1 = seriesToXY(payload.data.unemployment_pct[cc1]);
    const u2 = seriesToXY(payload.data.unemployment_pct[cc2]);
    if (unempChart) unempChart.destroy();
    unempChart = new Chart(document.getElementById("unempChart"), {
      type: "line",
      data: {
        labels: u1.labels,
        datasets: [
          { label: `Unemployment % - ${cc1}`, data: u1.values },
          { label: `Unemployment % - ${cc2}`, data: u2.values }
        ]
      },
      options: {
        responsive: true,
        interaction: { mode: "index", intersect: false },
        plugins: { title: { display: true, text: "Unemployment (% of labor force)" } },
        scales: { y: { ticks: { callback: v => `${v}%` } } }
      }
    });

    // Timeline (demo)
    const tlRes = await fetch(`/api/timeline?country=${encodeURIComponent(cc1)}`);
    const tl = await tlRes.json();
    const list = document.getElementById("timelineList");
    list.innerHTML = "";
    tl.timeline.forEach(ev => {
      const li = document.createElement("li");
      li.className = "list-group-item";
      li.textContent = `${ev.year} — ${ev.event}`;
      list.appendChild(li);
    });
  }

  btn.addEventListener("click", compare);
  compare().catch(console.error); // initial load
});

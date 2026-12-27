import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Droplets, Globe, Moon, Sprout, Sun } from "lucide-react";
import api from "../api/axios";
import { type Lang, TRANSLATIONS } from "../i18n/translations";
import "./AllocationFairness.css";

interface PlotDemandInput {
  farmer_id: number;
  farmer_name: string;
  plot_id: number;
  plot_name: string;
  area_acres: number;
  crop_type: string;
  demand_litres: number;
  criticality_score: number;
}

interface AllocationRecord {
  farmer_id: number;
  farmer_name?: string;
  plot_id: number;
  plot_name?: string;
  demand_litres: number;
  criticality_score: number;
  debt_before_litres: number;
  min_share_litres: number;
  priority_share_litres: number;
  allocated_litres: number;
  debt_after_litres: number;
  priority_score: number;
  satisfaction_percent: number;
  explanation: string;
}

interface SimulationScenario {
  available_water_litres: number;
  total_demand_litres: number;
  equal_avg_satisfaction_percent: number;
  jalsetu_avg_satisfaction_percent: number;
  equal_critical_satisfaction_percent: number;
  jalsetu_critical_satisfaction_percent: number;
}

const SAMPLE_PLOTS: PlotDemandInput[] = [
  { farmer_id: 1, farmer_name: "Ramesh Patil", plot_id: 101, plot_name: "East Canal Plot", area_acres: 1.5, crop_type: "Rice (Flowering)", demand_litres: 6000, criticality_score: 0.92 },
  { farmer_id: 2, farmer_name: "Sita Devi", plot_id: 102, plot_name: "Well Plot A", area_acres: 1.2, crop_type: "Wheat (Tillering)", demand_litres: 4500, criticality_score: 0.78 },
  { farmer_id: 3, farmer_name: "Mohan Kumar", plot_id: 103, plot_name: "South Field", area_acres: 3.5, crop_type: "Sugarcane", demand_litres: 8000, criticality_score: 0.55 },
  { farmer_id: 4, farmer_name: "Lakshmi Bai", plot_id: 104, plot_name: "North Terrace", area_acres: 1.8, crop_type: "Vegetables", demand_litres: 3500, criticality_score: 0.85 },
];

export default function AllocationFairness() {
  const [theme, setTheme] = useState<"light" | "dark">(
    () => (localStorage.getItem("theme") as "light" | "dark") || "light"
  );
  const [lang, setLang] = useState<Lang>(
    () => (localStorage.getItem("lang") as Lang) || "en"
  );

  const [waterSourceId, setWaterSourceId] = useState<number>(1);
  const [availableWater, setAvailableWater] = useState<number>(13000);
  const [minSharePercent, setMinSharePercent] = useState<number>(30);
  const [criticalityWeight, setCriticalityWeight] = useState<number>(0.6);
  const [debtWeight, setDebtWeight] = useState<number>(0.4);
  const [smallFarmerBonus, setSmallFarmerBonus] = useState<boolean>(true);

  const [records, setRecords] = useState<AllocationRecord[]>([]);
  const [scenarios, setScenarios] = useState<SimulationScenario[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("lang", lang);
  }, [lang]);

  useEffect(() => {
    const syncLang = () => {
      const saved = (localStorage.getItem("lang") as Lang) || "en";
      setLang(saved);
    };
    window.addEventListener("langchange", syncLang);
    return () => window.removeEventListener("langchange", syncLang);
  }, []);

  const handleRunAllocation = async () => {
    setLoading(true);
    setStatusMsg("");
    try {
      await api.put(`/allocations/rules/${waterSourceId}`, {
        min_share_percent: minSharePercent,
        max_share_cap_percent: 100,
        criticality_weight: criticalityWeight,
        debt_weight: debtWeight,
        small_farmer_bonus_enabled: smallFarmerBonus,
        small_farmer_threshold_acres: 2.0,
        small_farmer_bonus_weight: 0.15,
      });
      const res = await api.post("/allocations/run", {
        water_source_id: waterSourceId,
        available_water_litres: availableWater,
        trigger_reason: "manual_reallocation",
        plot_demands: SAMPLE_PLOTS,
      });
      setRecords(res.data.records || []);
      setStatusMsg(`Allocation Round #${res.data.round_id} completed.`);
    } catch {
      setStatusMsg("Could not reach backend; please ensure the FastAPI server and water source exist.");
    } finally {
      setLoading(false);
    }
  };

  const handleRunSimulation = async () => {
    setLoading(true);
    setStatusMsg("");
    try {
      const res = await api.post("/allocations/simulate", {
        plot_demands: SAMPLE_PLOTS,
        rules: {
          min_share_percent: minSharePercent,
          max_share_cap_percent: 100,
          criticality_weight: criticalityWeight,
          debt_weight: debtWeight,
          small_farmer_bonus_enabled: smallFarmerBonus,
          small_farmer_threshold_acres: 2.0,
          small_farmer_bonus_weight: 0.15,
        },
      });
      setScenarios(res.data.scenarios || []);
      setStatusMsg("What-If Simulation completed across 25%–100% water availability.");
    } catch {
      setStatusMsg("Simulation request failed. Ensure backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const maxDemand = Math.max(...records.map((r) => r.demand_litres), 1);

  return (
    <div className="alloc-page" style={{ padding: "20px 16px 48px" }}>
      <div className="live-bg">
        <div className="live-orb live-orb-1" />
        <div className="live-orb live-orb-2" />
      </div>

      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        {/* Floating Pill Navbar */}
        <nav className="pill-nav" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 20px", marginBottom: 28, flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--accent)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Sprout size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{t.brand}</div>
              <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{t.subtitle}</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 999, background: "var(--accent-soft)" }}>
              <Globe size={15} />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Lang)}
                style={{ background: "transparent", border: "none", color: "var(--text-primary)", fontWeight: 600, fontSize: 13, cursor: "pointer", outline: "none" }}
              >
                <option value="en" style={{ color: "#000" }}>English</option>
                <option value="hi" style={{ color: "#000" }}>हिन्दी</option>
                <option value="mr" style={{ color: "#000" }}>मराठी</option>
              </select>
            </div>

            <button
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-label="Toggle theme"
              style={{ width: 36, height: 36, borderRadius: "50%", border: "1px solid var(--border-color)", background: "var(--bg-surface-solid)", color: "var(--text-primary)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>

            <Link to="/dashboard" style={{ padding: "8px 16px", borderRadius: 999, background: "var(--accent)", color: "#fff", textDecoration: "none", fontWeight: 600, fontSize: 13 }}>
              {t.backDashboard}
            </Link>
          </div>
        </nav>

        {/* Hero Banner */}
        <div className="glass-card" style={{ padding: "28px 28px", marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 20 }}>
          <div style={{ maxWidth: 640 }}>
            <h1 style={{ margin: "0 0 8px", fontSize: "clamp(1.6rem, 3vw, 2.3rem)", lineHeight: 1.15 }}>{t.heroTitle}</h1>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 15, lineHeight: 1.5 }}>{t.heroDesc}</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 20px", borderRadius: 16, background: "var(--accent-soft)" }}>
            <Droplets size={28} color="var(--accent)" />
            <div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{t.availableWater}</div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{availableWater.toLocaleString()} {t.litres}</div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="glass-card" style={{ padding: 22, marginBottom: 24 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 18 }}>
            <label>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>{t.waterSourceId}</div>
              <input type="number" value={waterSourceId} onChange={(e) => setWaterSourceId(Number(e.target.value))} style={{ width: "100%", padding: "10px 12px", marginTop: 6, borderRadius: 10, border: "1px solid var(--border-color)", background: "var(--bg-surface-solid)", color: "var(--text-primary)", fontSize: 15 }} />
            </label>
            <label>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>{t.availableWater}</div>
              <input type="number" value={availableWater} onChange={(e) => setAvailableWater(Number(e.target.value))} style={{ width: "100%", padding: "10px 12px", marginTop: 6, borderRadius: 10, border: "1px solid var(--border-color)", background: "var(--bg-surface-solid)", color: "var(--text-primary)", fontSize: 15 }} />
            </label>
            <label>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>{t.minShareFloor}: {minSharePercent}%</div>
              <input type="range" min={0} max={80} value={minSharePercent} onChange={(e) => setMinSharePercent(Number(e.target.value))} style={{ width: "100%", marginTop: 14, accentColor: "var(--accent)" }} />
            </label>
            <label>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>{t.criticalityWeight}: {criticalityWeight}</div>
              <input type="range" step={0.1} min={0} max={1} value={criticalityWeight} onChange={(e) => setCriticalityWeight(Number(e.target.value))} style={{ width: "100%", marginTop: 14, accentColor: "var(--accent)" }} />
            </label>
            <label>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>{t.debtWeight}: {debtWeight}</div>
              <input type="range" step={0.1} min={0} max={1} value={debtWeight} onChange={(e) => setDebtWeight(Number(e.target.value))} style={{ width: "100%", marginTop: 14, accentColor: "var(--accent)" }} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 18, cursor: "pointer" }}>
              <input type="checkbox" checked={smallFarmerBonus} onChange={(e) => setSmallFarmerBonus(e.target.checked)} style={{ width: 18, height: 18, accentColor: "var(--accent)" }} />
              <span style={{ fontSize: 14, fontWeight: 600 }}>{t.smallFarmerBonus}</span>
            </label>
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button onClick={handleRunAllocation} disabled={loading} style={{ padding: "12px 22px", background: "var(--accent)", color: "#fff", border: "none", borderRadius: 999, cursor: "pointer", fontWeight: 700, fontSize: 15 }}>
              {loading ? t.running : t.runAllocation}
            </button>
            <button onClick={handleRunSimulation} disabled={loading} style={{ padding: "12px 22px", background: "var(--secondary-btn)", color: "#fff", border: "none", borderRadius: 999, cursor: "pointer", fontWeight: 700, fontSize: 15 }}>
              {t.runSimulation}
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="glass-card" style={{ padding: "12px 18px", marginBottom: 20, background: "var(--accent-soft)", fontWeight: 600 }}>
            {statusMsg}
          </div>
        )}

        {/* Water Distribution Chart */}
        {records.length > 0 && (
          <div className="glass-card" style={{ padding: 24, marginBottom: 24 }}>
            <h2 style={{ marginTop: 0 }}>{t.distributionTitle}</h2>
            <div style={{ display: "flex", gap: 18, fontSize: 13, marginBottom: 16, flexWrap: "wrap" }}>
              <span><span style={{ display: "inline-block", width: 12, height: 12, background: "#94a3b8", borderRadius: 3, marginRight: 6 }} />{t.demand}</span>
              <span><span style={{ display: "inline-block", width: 12, height: 12, background: "#16a34a", borderRadius: 3, marginRight: 6 }} />{t.minShare}</span>
              <span><span style={{ display: "inline-block", width: 12, height: 12, background: "#0284c7", borderRadius: 3, marginRight: 6 }} />{t.priorityShare}</span>
            </div>
            {records.map((r) => {
              const demandW = (r.demand_litres / maxDemand) * 100;
              const minW = (r.min_share_litres / maxDemand) * 100;
              const prioW = (r.priority_share_litres / maxDemand) * 100;
              return (
                <div key={r.plot_id} style={{ marginBottom: 18 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 700, marginBottom: 6 }}>
                    <span>{r.farmer_name || `Farmer #${r.farmer_id}`} — {r.plot_name || `Plot #${r.plot_id}`}</span>
                    <span>{r.allocated_litres.toLocaleString()} {t.litres} / {r.demand_litres.toLocaleString()} {t.litres} ({r.satisfaction_percent}%)</span>
                  </div>
                  <div style={{ position: "relative", height: 24, background: "var(--accent-soft)", borderRadius: 999, overflow: "hidden" }}>
                    <div style={{ position: "absolute", width: `${demandW}%`, height: "100%", background: "rgba(148,163,184,0.45)" }} />
                    <div style={{ position: "absolute", width: `${minW}%`, height: "100%", background: "#16a34a" }} />
                    <div style={{ position: "absolute", left: `${minW}%`, width: `${prioW}%`, height: "100%", background: "#0284c7" }} />
                  </div>
                  <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 6 }}>{r.explanation}</div>
                </div>
              );
            })}
          </div>
        )}

        {/* What-If Simulation */}
        {scenarios.length > 0 && (
          <div className="glass-card" style={{ padding: 24 }}>
            <h2 style={{ marginTop: 0 }}>{t.simulationTitle}</h2>
            <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 18 }}>{t.simulationDesc}</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 16 }}>
              {scenarios.map((s) => (
                <div key={s.available_water_litres} style={{ padding: 16, borderRadius: 16, border: "1px solid var(--border-color)", background: "var(--bg-surface-solid)" }}>
                  <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 10 }}>
                    {t.supply}: {s.available_water_litres.toLocaleString()} {t.litres}
                  </div>
                  <div style={{ fontSize: 13, marginBottom: 8 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>{t.criticalCrops}</div>
                    <div>{t.equalSharing}: {s.equal_critical_satisfaction_percent}%</div>
                    <div style={{ height: 8, background: "var(--accent-soft)", borderRadius: 999, margin: "4px 0 8px" }}>
                      <div style={{ width: `${s.equal_critical_satisfaction_percent}%`, height: "100%", background: "#94a3b8", borderRadius: 999 }} />
                    </div>
                    <div>{t.jalsetu}: {s.jalsetu_critical_satisfaction_percent}%</div>
                    <div style={{ height: 8, background: "var(--accent-soft)", borderRadius: 999, marginTop: 4 }}>
                      <div style={{ width: `${s.jalsetu_critical_satisfaction_percent}%`, height: "100%", background: "#16a34a", borderRadius: 999 }} />
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 10 }}>
                    {t.avgSatisfaction}: {s.equal_avg_satisfaction_percent}% vs {s.jalsetu_avg_satisfaction_percent}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

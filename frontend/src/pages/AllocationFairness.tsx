import { useState } from "react";
import api from "../api/axios";
import Navbar from "../components/Navbar";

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
  equal_gini_index: number;
  jalsetu_gini_index: number;
}

const SAMPLE_PLOTS: PlotDemandInput[] = [
  { farmer_id: 1, farmer_name: "Ramesh Patil", plot_id: 101, plot_name: "East Canal Plot", area_acres: 1.5, crop_type: "Rice (Flowering)", demand_litres: 6000, criticality_score: 0.92 },
  { farmer_id: 2, farmer_name: "Sita Devi", plot_id: 102, plot_name: "Well Plot A", area_acres: 1.2, crop_type: "Wheat (Tillering)", demand_litres: 4500, criticality_score: 0.78 },
  { farmer_id: 3, farmer_name: "Mohan Kumar", plot_id: 103, plot_name: "South Field", area_acres: 3.5, crop_type: "Sugarcane", demand_litres: 8000, criticality_score: 0.55 },
  { farmer_id: 4, farmer_name: "Lakshmi Bai", plot_id: 104, plot_name: "North Terrace", area_acres: 1.8, crop_type: "Vegetables", demand_litres: 3500, criticality_score: 0.85 },
];

export default function AllocationFairness() {
  const [waterSourceId, setWaterSourceId] = useState<number>(1);
  const [availableWater, setAvailableWater] = useState<number>(13000);
  const [minSharePercent, setMinSharePercent] = useState<number>(30);
  const [criticalityWeight, setCriticalityWeight] = useState<number>(0.6);
  const [debtWeight, setDebtWeight] = useState<number>(0.4);
  const [smallFarmerBonus, setSmallFarmerBonus] = useState<boolean>(true);
  const [scheduleDate, setScheduleDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [scheduleStart, setScheduleStart] = useState("06:00");
  const [scheduleEnd, setScheduleEnd] = useState("18:00");
  const [canalCapacity, setCanalCapacity] = useState(1500);

  const [records, setRecords] = useState<AllocationRecord[]>([]);
  const [scenarios, setScenarios] = useState<SimulationScenario[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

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
        // The backend loads real farmers and plots from PostgreSQL.
        schedule_date: scheduleDate,
        schedule_day_start_time: scheduleStart,
        schedule_day_end_time: scheduleEnd,
        canal_capacity_litres_per_hour: canalCapacity,
      });
      setRecords(res.data.records || []);
      setStatusMsg(`Allocation Round #${res.data.round_id} completed. ${res.data.generated_schedule_count ?? 0} draft turn(s) generated automatically; ${res.data.unscheduled_plot_count ?? 0} plot(s) could not fit in the selected window. Ask the coordinator to review and publish the draft.`);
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
    <>
    <Navbar />
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0 }}>Water Allocation & Fairness Engine</h1>
          <p style={{ margin: "4px 0 0", color: "#555" }}>
            Module 3: Live allocation from PostgreSQL farmer/plot records, water debt tracking, explainability & What-If simulation
          </p>
        </div>
      </div>

      <div style={{ padding: 12, marginBottom: 16, background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 8, color: "#1e40af" }}>
        Real allocation uses registered farmers and plots stored in PostgreSQL. The separate What-If simulation uses illustrative sample data and does not save those sample records.
      </div>

      {/* Controls & Fairness Rules */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, padding: 16, background: "#f8fafc", borderRadius: 10, border: "1px solid #e2e8f0", marginBottom: 20 }}>
        <label>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Water Source ID</div>
          <input type="number" value={waterSourceId} onChange={(e) => setWaterSourceId(Number(e.target.value))} style={{ width: "100%", padding: 6, marginTop: 4 }} />
        </label>
        <label>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Available Water (Litres)</div>
          <input type="number" value={availableWater} onChange={(e) => setAvailableWater(Number(e.target.value))} style={{ width: "100%", padding: 6, marginTop: 4 }} />
        </label>
        <label>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Min Share Floor (%)</div>
          <input type="number" min={0} max={100} value={minSharePercent} onChange={(e) => setMinSharePercent(Number(e.target.value))} style={{ width: "100%", padding: 6, marginTop: 4 }} />
        </label>
        <label>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Criticality Weight (0–1)</div>
          <input type="number" step={0.1} min={0} max={1} value={criticalityWeight} onChange={(e) => setCriticalityWeight(Number(e.target.value))} style={{ width: "100%", padding: 6, marginTop: 4 }} />
        </label>
        <label>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Water Debt Weight (0–1)</div>
          <input type="number" step={0.1} min={0} max={1} value={debtWeight} onChange={(e) => setDebtWeight(Number(e.target.value))} style={{ width: "100%", padding: 6, marginTop: 4 }} />
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 18 }}>
          <input type="checkbox" checked={smallFarmerBonus} onChange={(e) => setSmallFarmerBonus(e.target.checked)} />
          <span style={{ fontSize: 13, fontWeight: 600 }}>Small Farmer Equity Bonus</span>
        </label>
        <label>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Schedule Date</div>
          <input type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} style={{ width: "100%", padding: 6, marginTop: 4 }} />
        </label>
        <label>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Irrigation Window Start</div>
          <input type="time" value={scheduleStart} onChange={(e) => setScheduleStart(e.target.value)} style={{ width: "100%", padding: 6, marginTop: 4 }} />
        </label>
        <label>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Irrigation Window End</div>
          <input type="time" value={scheduleEnd} onChange={(e) => setScheduleEnd(e.target.value)} style={{ width: "100%", padding: 6, marginTop: 4 }} />
        </label>
        <label>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Canal Delivery Rate (L/hour)</div>
          <input type="number" min={1} value={canalCapacity} onChange={(e) => setCanalCapacity(Number(e.target.value))} style={{ width: "100%", padding: 6, marginTop: 4 }} />
          <small style={{ color: "#64748b" }}>Coordinator-entered prototype value; use the known delivery rate.</small>
        </label>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
        <button onClick={handleRunAllocation} disabled={loading} style={{ padding: "10px 18px", background: "#0f766e", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}>
          {loading ? "Running..." : "Run / Reallocate Water"}
        </button>
        <button onClick={handleRunSimulation} disabled={loading} style={{ padding: "10px 18px", background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}>
          Run What-If Simulation (Equal vs. JalSetu)
        </button>
      </div>

      {statusMsg && (
        <div style={{ padding: 12, background: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: 6, marginBottom: 20, color: "#065f46" }}>
          {statusMsg}
        </div>
      )}

      {/* Chart 1: Water Distribution Among Farmers */}
      {records.length > 0 && (
        <div style={{ marginBottom: 28, padding: 18, border: "1px solid #e2e8f0", borderRadius: 10 }}>
          <h2 style={{ marginTop: 0 }}>Water Distribution Among Farmers</h2>
          <div style={{ display: "flex", gap: 16, fontSize: 13, marginBottom: 12 }}>
            <span><span style={{ display: "inline-block", width: 12, height: 12, background: "#cbd5e1", marginRight: 6 }} />Demand</span>
            <span><span style={{ display: "inline-block", width: 12, height: 12, background: "#0d9488", marginRight: 6 }} />Min Share</span>
            <span><span style={{ display: "inline-block", width: 12, height: 12, background: "#2563eb", marginRight: 6 }} />Priority Share</span>
          </div>
          {records.map((r) => {
            const demandW = (r.demand_litres / maxDemand) * 100;
            const minW = (r.min_share_litres / maxDemand) * 100;
            const prioW = (r.priority_share_litres / maxDemand) * 100;
            return (
              <div key={r.plot_id} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                  <span>{r.farmer_name || `Farmer #${r.farmer_id}`} — {r.plot_name || `Plot #${r.plot_id}`}</span>
                  <span>{r.allocated_litres.toLocaleString()} L / {r.demand_litres.toLocaleString()} L ({r.satisfaction_percent}%)</span>
                </div>
                <div style={{ position: "relative", height: 22, background: "#f1f5f9", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ position: "absolute", width: `${demandW}%`, height: "100%", background: "#cbd5e1" }} />
                  <div style={{ position: "absolute", width: `${minW}%`, height: "100%", background: "#0d9488" }} />
                  <div style={{ position: "absolute", left: `${minW}%`, width: `${prioW}%`, height: "100%", background: "#2563eb" }} />
                </div>
                <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>{r.explanation}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Chart 2: What-If Simulation Comparison */}
      {scenarios.length > 0 && (
        <div style={{ padding: 18, border: "1px solid #e2e8f0", borderRadius: 10 }}>
          <h2 style={{ marginTop: 0 }}>What-If Simulation: Equal Sharing vs. JalSetu</h2>
          <p style={{ fontSize: 13, color: "#475569" }}>
            Comparing critical-crop satisfaction (%) and overall satisfaction (%) as available water changes.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            {scenarios.map((s) => (
              <div key={s.available_water_litres} style={{ padding: 14, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>
                  Supply: {s.available_water_litres.toLocaleString()} L
                </div>
                <div style={{ fontSize: 12, marginBottom: 6 }}>
                  <strong>Critical Crops Satisfaction:</strong>
                  <div>Equal: {s.equal_critical_satisfaction_percent}%</div>
                  <div style={{ height: 8, background: "#e2e8f0", borderRadius: 4, marginBottom: 4 }}>
                    <div style={{ width: `${s.equal_critical_satisfaction_percent}%`, height: "100%", background: "#94a3b8", borderRadius: 4 }} />
                  </div>
                  <div>JalSetu: {s.jalsetu_critical_satisfaction_percent}%</div>
                  <div style={{ height: 8, background: "#e2e8f0", borderRadius: 4 }}>
                    <div style={{ width: `${s.jalsetu_critical_satisfaction_percent}%`, height: "100%", background: "#0d9488", borderRadius: 4 }} />
                  </div>
                </div>
                <div style={{ fontSize: 12, color: "#475569", marginTop: 8 }}>
                  Avg Satisfaction: Equal {s.equal_avg_satisfaction_percent}% vs JalSetu {s.jalsetu_avg_satisfaction_percent}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
    </>
  );
}

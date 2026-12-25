from typing import Dict, List, Tuple
from app.schemas.allocation import (
    AllocationRecordResponse,
    FairnessRuleBase,
    PlotDemandInput,
    SimulationFarmerResult,
    SimulationScenarioResult,
)


def compute_priority_score(
    plot: PlotDemandInput,
    debt_before: float,
    rules: FairnessRuleBase,
) -> Tuple[float, float, float]:
    """Compute (priority_score, debt_factor, small_farmer_bonus) for a plot."""
    debt_factor = min(debt_before / max(plot.demand_litres, 1.0), 1.0)
    bonus = (
        rules.small_farmer_bonus_weight
        if rules.small_farmer_bonus_enabled
        and plot.area_acres <= rules.small_farmer_threshold_acres
        else 0.0
    )
    score = (
        rules.criticality_weight * plot.criticality_score
        + rules.debt_weight * debt_factor
        + bonus
    )
    return round(score, 4), round(debt_factor, 4), round(bonus, 4)


def run_jalsetu_allocation(
    plots: List[PlotDemandInput],
    available_water_litres: float,
    debts_by_plot: Dict[int, float],
    rules: FairnessRuleBase,
) -> List[AllocationRecordResponse]:
    """
    Allocate limited water fairly using:
    1. Guaranteed minimum share per plot (scaled proportionally if total minimums exceed supply).
    2. Priority-based distribution of remaining water using crop criticality, water debt, and small-farmer equity.
    3. Iterative cap redistribution so no water is wasted when a plot reaches its max cap.
    """
    if not plots:
        return []

    available = max(0.0, available_water_litres)

    # Step 1: Guaranteed minimum share
    raw_mins = {
        p.plot_id: p.demand_litres * (rules.min_share_percent / 100.0)
        for p in plots
    }
    total_raw_min = sum(raw_mins.values())
    if total_raw_min > available and total_raw_min > 0:
        scale = available / total_raw_min
        min_shares = {pid: val * scale for pid, val in raw_mins.items()}
    else:
        min_shares = raw_mins

    allocated = {pid: min_shares[pid] for pid in min_shares}
    remaining = max(0.0, available - sum(allocated.values()))

    # Step 2: Priority scores
    priority_info = {}
    for p in plots:
        debt_before = debts_by_plot.get(p.plot_id, 0.0)
        score, debt_factor, bonus = compute_priority_score(p, debt_before, rules)
        priority_info[p.plot_id] = (score, debt_factor, bonus, debt_before)

    # Step 3: Iterative priority-weighted distribution up to max_share_cap_percent
    max_caps = {
        p.plot_id: p.demand_litres * (rules.max_share_cap_percent / 100.0)
        for p in plots
    }
    eligible = {
        p.plot_id
        for p in plots
        if allocated[p.plot_id] < max_caps[p.plot_id] - 1e-6
    }

    while remaining > 1e-4 and eligible:
        total_weight = sum(max(priority_info[pid][0], 0.01) for pid in eligible)
        if total_weight <= 0:
            break

        distributed_this_round = 0.0
        newly_capped = set()

        for pid in list(eligible):
            weight = max(priority_info[pid][0], 0.01)
            share = remaining * (weight / total_weight)
            headroom = max_caps[pid] - allocated[pid]
            if share >= headroom - 1e-6:
                allocated[pid] += headroom
                distributed_this_round += headroom
                newly_capped.add(pid)
            else:
                allocated[pid] += share
                distributed_this_round += share

        remaining = max(0.0, remaining - distributed_this_round)
        eligible -= newly_capped
        if distributed_this_round < 1e-6:
            break

    # Step 4: Build explainable records
    results: List[AllocationRecordResponse] = []
    for p in plots:
        pid = p.plot_id
        min_s = round(min_shares[pid], 2)
        total_s = round(allocated[pid], 2)
        prio_s = round(max(0.0, total_s - min_s), 2)
        score, _, bonus, debt_before = priority_info[pid]
        debt_after = round(max(0.0, debt_before + (p.demand_litres - total_s)), 2)
        sat_pct = round((total_s / p.demand_litres * 100.0) if p.demand_litres > 0 else 100.0, 1)

        reasons = [
            f"guaranteed minimum {min_s:,.0f} L ({rules.min_share_percent:.0f}% floor)"
        ]
        if prio_s > 0:
            reasons.append(
                f"+ {prio_s:,.0f} L priority share (criticality {p.criticality_score:.2f}"
                + (f", prior debt {debt_before:,.0f} L" if debt_before > 0 else "")
                + (f", small-farmer bonus +{bonus:.2f}" if bonus > 0 else "")
                + ")"
            )
        explanation = (
            f"Received {total_s:,.0f} L ({sat_pct}% of {p.demand_litres:,.0f} L demand): "
            + " ".join(reasons)
            + (f". Updated water debt: {debt_after:,.0f} L." if debt_after > 0 else ". No remaining water debt.")
        )

        results.append(
            AllocationRecordResponse(
                farmer_id=p.farmer_id,
                farmer_name=p.farmer_name,
                plot_id=p.plot_id,
                plot_name=p.plot_name,
                demand_litres=round(p.demand_litres, 2),
                criticality_score=p.criticality_score,
                debt_before_litres=round(debt_before, 2),
                min_share_litres=min_s,
                priority_share_litres=prio_s,
                allocated_litres=total_s,
                debt_after_litres=debt_after,
                priority_score=score,
                satisfaction_percent=sat_pct,
                explanation=explanation,
            )
        )

    return results


def run_equal_sharing(
    plots: List[PlotDemandInput],
    available_water_litres: float,
) -> Dict[int, float]:
    """Divide available water equally among plots, capping at each plot's demand."""
    if not plots:
        return {}

    allocated = {p.plot_id: 0.0 for p in plots}
    remaining = max(0.0, available_water_litres)
    eligible = {p.plot_id for p in plots if p.demand_litres > 0}
    demands = {p.plot_id: p.demand_litres for p in plots}

    while remaining > 1e-4 and eligible:
        equal_slice = remaining / len(eligible)
        distributed = 0.0
        capped = set()
        for pid in list(eligible):
            headroom = demands[pid] - allocated[pid]
            if equal_slice >= headroom - 1e-6:
                allocated[pid] += headroom
                distributed += headroom
                capped.add(pid)
            else:
                allocated[pid] += equal_slice
                distributed += equal_slice
        remaining = max(0.0, remaining - distributed)
        eligible -= capped
        if distributed < 1e-6:
            break

    return {pid: round(val, 2) for pid, val in allocated.items()}


def compute_gini(values: List[float]) -> float:
    """Compute Gini coefficient (0 = perfect equality, 1 = max inequality)."""
    n = len(values)
    if n == 0 or sum(values) == 0:
        return 0.0
    sorted_vals = sorted(values)
    cum = sum((i + 1) * v for i, v in enumerate(sorted_vals))
    return round((2 * cum) / (n * sum(sorted_vals)) - (n + 1) / n, 4)


def run_what_if_simulation(
    plots: List[PlotDemandInput],
    water_levels_litres: List[float],
    debts_by_plot: Dict[int, float],
    rules: FairnessRuleBase,
) -> List[SimulationScenarioResult]:
    """Compare Equal Sharing vs JalSetu across varying water availability levels."""
    scenarios: List[SimulationScenarioResult] = []
    total_demand = round(sum(p.demand_litres for p in plots), 2)

    for level in water_levels_litres:
        equal_map = run_equal_sharing(plots, level)
        jalsetu_records = run_jalsetu_allocation(plots, level, debts_by_plot, rules)
        jalsetu_map = {r.plot_id: r for r in jalsetu_records}

        farmer_results: List[SimulationFarmerResult] = []
        eq_sats: List[float] = []
        js_sats: List[float] = []
        eq_crit_sats: List[float] = []
        js_crit_sats: List[float] = []

        for p in plots:
            eq_val = equal_map.get(p.plot_id, 0.0)
            js_rec = jalsetu_map[p.plot_id]
            eq_sat = round((eq_val / p.demand_litres * 100.0) if p.demand_litres > 0 else 100.0, 1)
            js_sat = js_rec.satisfaction_percent

            eq_sats.append(eq_sat)
            js_sats.append(js_sat)
            if p.criticality_score >= 0.7:
                eq_crit_sats.append(eq_sat)
                js_crit_sats.append(js_sat)

            farmer_results.append(
                SimulationFarmerResult(
                    farmer_id=p.farmer_id,
                    farmer_name=p.farmer_name,
                    plot_id=p.plot_id,
                    plot_name=p.plot_name,
                    demand_litres=round(p.demand_litres, 2),
                    criticality_score=p.criticality_score,
                    equal_share_litres=eq_val,
                    jalsetu_share_litres=js_rec.allocated_litres,
                    equal_satisfaction_percent=eq_sat,
                    jalsetu_satisfaction_percent=js_sat,
                    explanation=js_rec.explanation,
                )
            )

        scenarios.append(
            SimulationScenarioResult(
                available_water_litres=round(level, 2),
                total_demand_litres=total_demand,
                equal_total_allocated=round(sum(equal_map.values()), 2),
                jalsetu_total_allocated=round(sum(r.allocated_litres for r in jalsetu_records), 2),
                equal_avg_satisfaction_percent=round(sum(eq_sats) / len(eq_sats), 1) if eq_sats else 0.0,
                jalsetu_avg_satisfaction_percent=round(sum(js_sats) / len(js_sats), 1) if js_sats else 0.0,
                equal_critical_satisfaction_percent=round(sum(eq_crit_sats) / len(eq_crit_sats), 1) if eq_crit_sats else 0.0,
                jalsetu_critical_satisfaction_percent=round(sum(js_crit_sats) / len(js_crit_sats), 1) if js_crit_sats else 0.0,
                equal_gini_index=compute_gini(eq_sats),
                jalsetu_gini_index=compute_gini(js_sats),
                farmers=farmer_results,
            )
        )

    return scenarios

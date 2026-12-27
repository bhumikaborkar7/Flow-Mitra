import { useEffect, useState } from "react";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import { useLang } from "../i18n/useLang";

interface AllocationRecord { farmer_id: number; plot_id: number; allocated_litres: number; }
interface AllocationRound { round_id: number; total_allocated_litres: number; total_demand_litres: number; records: AllocationRecord[]; }
interface Turn {
  turn_id: number; round_id?: number; farmer_id: number; farmer_name?: string;
  plot_id: number; plot_name?: string; crop_type?: string; turn_date: string;
  start_time: string; end_time: string; duration_minutes: number;
  allocated_litres: number; status: string; explanation?: string;
}
interface ComplaintItem { complaint_id: number; category: string; description: string; status: string; farmer_name?: string; village?: string; }
interface ChangeRequestItem { request_id: number; request_type: string; description: string; status: string; farmer_name?: string; village?: string; }
interface ProposalItem { proposal_id: number; title: string; description: string; status: string; yes_votes: number; no_votes: number; proposed_by_name?: string; }

export default function CoordinatorDashboard() {
  const lang = useLang();
  const ct = {
    en: { title: "Coordinator Dashboard", sub: "Review automatically generated irrigation schedules, publish approved turns, and manage community requests.", rounds: "Allocation Rounds", review: "Schedule Review", community: "Community Management", complaints: "Complaints", requests: "Change Requests", proposals: "Open Community Proposals", refreshRounds: "Refresh Allocation Rounds", loadDate: "Load Schedule for Date", loadPrefix: "Load", noRounds: "No allocation rounds found. Run an allocation first.", draftNote: "New turns remain in Draft until you publish them. Farmers cannot see draft turns.", noTurns: "No turns loaded. Select an allocation round to review its generated schedule." },
    hi: { title: "समन्वयक डैशबोर्ड", sub: "स्वचालित सिंचाई समय-सारणी की समीक्षा करें, बारी प्रकाशित करें और सामुदायिक अनुरोध प्रबंधित करें।", rounds: "जल आवंटन दौर", review: "समय-सारणी समीक्षा", community: "सामुदायिक प्रबंधन", complaints: "शिकायतें", requests: "बदलाव अनुरोध", proposals: "खुले सामुदायिक प्रस्ताव", refreshRounds: "आवंटन दौर रीफ़्रेश करें", loadDate: "तारीख के लिए लोड करें", loadPrefix: "लोड करें:", noRounds: "कोई आवंटन दौर नहीं मिला। पहले आवंटन चलाएं।", draftNote: "प्रकाशित होने तक नई बारी ड्राफ्ट में रहती है। किसान ड्राफ्ट नहीं देख सकते।", noTurns: "कोई बारी लोड नहीं हुई। समय-सारणी देखने के लिए आवंटन दौर चुनें।" },
    mr: { title: "समन्वयक डॅशबोर्ड", sub: "सिंचन वेळापत्रकाचे पुनरावलोकन करा, पाळ्या प्रसिद्ध करा आणि सामुदायिक विनंत्या व्यवस्थापित करा.", rounds: "पाणी वाटप फेऱ्या", review: "वेळापत्रक पुनरावलोकन", community: "सामुदायिक व्यवस्थापन", complaints: "तक्रारी", requests: "बदल विनंत्या", proposals: "खुले सामुदायिक प्रस्ताव", refreshRounds: "वाटप फेऱ्या रीफ्रेश करा", loadDate: "तारखेनुसार लोड करा", loadPrefix: "लोड करा:", noRounds: "कोणतीही वाटप फेरी सापडली नाही. प्रथम वाटप चालवा.", draftNote: "प्रसिद्ध होईपर्यंत नवीन पाळ्या मसुद्यात राहतात. शेतकरी मसुदा पाहू शकत नाहीत.", noTurns: "कोणत्याही पाळ्या लोड केल्या नाहीत. वेळापत्रक पाहण्यासाठी वाटप फेरी निवडा." },
  }[lang];
  const [waterSourceId, setWaterSourceId] = useState(1);
  const [turnDate, setTurnDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [rounds, setRounds] = useState<AllocationRound[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [selectedRoundId, setSelectedRoundId] = useState<number | null>(null);
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [changeRequests, setChangeRequests] = useState<ChangeRequestItem[]>([]);
  const [proposals, setProposals] = useState<ProposalItem[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const loadRounds = async () => {
    try {
      const res = await api.get(`/allocations/rounds/${waterSourceId}`);
      setRounds(res.data);
      if (res.data.length && selectedRoundId === null) setSelectedRoundId(res.data[0].round_id);
    } catch { setMessage("Could not load allocation rounds for this water source."); }
  };

  const loadDraft = async (roundId: number) => {
    setLoading(true);
    try {
      const res = await api.get(`/schedule/round/${roundId}`);
      setTurns(res.data);
      setSelectedRoundId(roundId);
      if (!res.data.length) setMessage("No schedule turns were generated for this round. Check that allocated water is greater than zero and the schedule window has enough time.");
      else setMessage(`Loaded ${res.data.length} generated turn(s). Review them before publishing.`);
    } catch (err: any) { setMessage(err.response?.data?.detail || "Could not load the generated draft."); }
    finally { setLoading(false); }
  };

  const publishSchedule = async () => {
    if (!selectedRoundId) return;
    setLoading(true); setMessage("");
    try {
      const res = await api.post(`/schedule/round/${selectedRoundId}/publish`);
      setTurns(res.data);
      setMessage(`Schedule for Round #${selectedRoundId} published. Farmers can now see their turns.`);
    } catch (err: any) { setMessage(err.response?.data?.detail || "Could not publish this schedule."); }
    finally { setLoading(false); }
  };

  const loadTurns = async () => {
    try {
      const res = await api.get(`/schedule/water-source/${waterSourceId}`, { params: { turn_date: turnDate, include_drafts: true } });
      setTurns(res.data);
    } catch { setMessage("Could not load the schedule for this water source."); }
  };
  const loadComplaints = async () => { try { setComplaints((await api.get("/coordinator/complaints")).data); } catch { setMessage("Could not load complaints."); } };
  const loadChangeRequests = async () => { try { setChangeRequests((await api.get("/coordinator/change-requests")).data); } catch { setMessage("Could not load change requests."); } };
  const loadProposals = async () => { try { setProposals((await api.get("/community/proposals", { params: { water_source_id: waterSourceId, status: "open" } })).data); } catch { setMessage("Could not load community proposals."); } };
  const resolveComplaint = async (id: number) => { try { await api.patch(`/coordinator/complaints/${id}/status`, { status: "resolved" }); loadComplaints(); } catch { setMessage("Could not update complaint status."); } };
  const resolveChangeRequest = async (id: number) => { try { await api.patch(`/coordinator/change-requests/${id}/status`, { status: "approved" }); loadChangeRequests(); } catch { setMessage("Could not update change request status."); } };
  const closeProposal = async (id: number) => { try { await api.patch(`/community/proposals/${id}/close`, { apply_if_passed: true }); loadProposals(); } catch { setMessage("Could not close the vote."); } };

  useEffect(() => { loadRounds(); }, [waterSourceId]);

  const draftCount = turns.filter((t) => t.status === "draft").length;
  const canPublish = draftCount > 0 && selectedRoundId !== null;

  return <><Navbar /><main className="fm-page"><div className="fm-container">
    <h1>{ct.title}</h1>
    <p>{ct.sub}</p>
    {message && <div className="fm-alert" role="status">{message}</div>}

    <section className="fm-panel" style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "end" }}>
      <label className="fm-field">Water Source ID<input type="number" value={waterSourceId} onChange={(e) => setWaterSourceId(Number(e.target.value))} /></label>
      <label className="fm-field">Schedule Date<input type="date" value={turnDate} onChange={(e) => setTurnDate(e.target.value)} /></label>
      <button className="fm-btn" onClick={loadRounds} disabled={loading}>{ct.refreshRounds}</button>
      <button className="fm-btn fm-btn-secondary" onClick={loadTurns} disabled={loading}>{ct.loadDate}</button>
    </section>

    <h2 style={{ marginTop: 26 }}>{ct.rounds}</h2>
    {rounds.length === 0 ? <div className="fm-empty"><p>{ct.noRounds}</p></div> : rounds.map((r) => <article key={r.round_id} className="fm-panel" style={{ margin: "10px 0" }}>
      <strong>Round #{r.round_id}</strong><p>{Number(r.total_allocated_litres).toLocaleString()} / {Number(r.total_demand_litres).toLocaleString()} L allocated · {r.records?.length || 0} plots</p>
      <button className="fm-btn" onClick={() => loadDraft(r.round_id)} disabled={loading}>Review generated schedule</button>
    </article>)}

    <section className="fm-panel" style={{ marginTop: 24 }}>
      <h2>{ct.review} {selectedRoundId ? `— Round #${selectedRoundId}` : ""}</h2>
      <p>{ct.draftNote}</p>
      {turns.length === 0 ? <p>{ct.noTurns}</p> : <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr>{["Farmer", "Plot / Crop", "Date", "Start", "End", "Water Share", "Duration", "Status"].map((x) => <th key={x} style={{ textAlign: "left", padding: 9, borderBottom: "1px solid #cbd5e1" }}>{x}</th>)}</tr></thead>
        <tbody>{turns.map((t) => <tr key={t.turn_id}><td style={{ padding: 9, borderBottom: "1px solid #e2e8f0" }}>{t.farmer_name || `Farmer #${t.farmer_id}`}</td><td style={{ padding: 9, borderBottom: "1px solid #e2e8f0" }}>{t.plot_name || `Plot #${t.plot_id}`} / {t.crop_type || "—"}</td><td style={{ padding: 9, borderBottom: "1px solid #e2e8f0" }}>{t.turn_date}</td><td style={{ padding: 9, borderBottom: "1px solid #e2e8f0" }}>{t.start_time}</td><td style={{ padding: 9, borderBottom: "1px solid #e2e8f0" }}>{t.end_time}</td><td style={{ padding: 9, borderBottom: "1px solid #e2e8f0" }}>{Math.round(t.allocated_litres).toLocaleString()} L</td><td style={{ padding: 9, borderBottom: "1px solid #e2e8f0" }}>{t.duration_minutes} min</td><td style={{ padding: 9, borderBottom: "1px solid #e2e8f0" }}>{t.status}</td></tr>)}</tbody>
      </table></div>}
      {canPublish && <button onClick={publishSchedule} disabled={loading} style={{ marginTop: 14, padding: "10px 18px", background: "#0f766e", color: "white", border: 0, borderRadius: 6 }}>{loading ? "Publishing…" : "Approve & Publish Schedule"}</button>}
      {draftCount === 0 && turns.length > 0 && <p>This schedule has no draft turns to publish. Check its current status above.</p>}
    </section>

    <section className="fm-panel" style={{ marginTop: 30 }}><h2>{ct.community}</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}><button className="fm-btn fm-btn-secondary" onClick={loadComplaints}>{ct.loadPrefix} {ct.complaints}</button><button className="fm-btn fm-btn-secondary" onClick={loadChangeRequests}>{ct.loadPrefix} {ct.requests}</button><button className="fm-btn fm-btn-secondary" onClick={loadProposals}>{ct.loadPrefix} {ct.proposals}</button></div>
      <h3>{ct.complaints}</h3>{complaints.map((c) => <article key={c.complaint_id} style={{ padding: 10, borderBottom: "1px solid #e2e8f0" }}><strong>{c.category}</strong> — {c.farmer_name || `Farmer #${c.complaint_id}`} ({c.village})<p>{c.description}</p><p>Status: {c.status}</p>{c.status !== "resolved" && <button className="fm-btn" onClick={() => resolveComplaint(c.complaint_id)}>Mark Resolved</button>}</article>)}
      <h3>{ct.requests}</h3>{changeRequests.map((r) => <article key={r.request_id} style={{ padding: 10, borderBottom: "1px solid #e2e8f0" }}><strong>{r.request_type}</strong> — {r.farmer_name || `Farmer #${r.request_id}`} ({r.village})<p>{r.description}</p><p>Status: {r.status}</p>{r.status !== "approved" && <button className="fm-btn" onClick={() => resolveChangeRequest(r.request_id)}>Approve</button>}</article>)}
      <h3>{ct.proposals}</h3>{proposals.map((p) => <article key={p.proposal_id} style={{ padding: 10, borderBottom: "1px solid #e2e8f0" }}><strong>{p.title}</strong> — {p.proposed_by_name || "a farmer"}<p>{p.description}</p><p>Yes: {p.yes_votes} · No: {p.no_votes}</p><button className="fm-btn" onClick={() => closeProposal(p.proposal_id)}>Close Vote &amp; Apply if Passed</button></article>)}
    </section>
  </div></main></>;
}

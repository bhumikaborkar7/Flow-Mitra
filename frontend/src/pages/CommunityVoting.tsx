import { useEffect, useState } from "react";
import { Vote, Plus, Droplets, RefreshCw, ThumbsUp, ThumbsDown, Users, Sprout, CheckCircle2, AlertTriangle, Scale } from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";
import "../styles/person4.css";

interface Proposal {
  proposal_id: number;
  water_source_id: number;
  proposed_by: number;
  proposed_by_name?: string | null;
  title: string;
  description: string;
  min_share_percent: number | null;
  criticality_weight: number | null;
  debt_weight: number | null;
  status: string;
  yes_votes: number;
  no_votes: number;
  my_vote: "yes" | "no" | null;
  created_at: string;
}

const emptyForm = { title: "", description: "", min_share_percent: "", criticality_weight: "", debt_weight: "" };

export default function CommunityVoting() {
  const [waterSourceId, setWaterSourceId] = useState(1);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const notify = (text: string, type: "success" | "error" = "success") => { setMessage(text); setMessageType(type); };

  const loadProposals = async () => {
    if (!Number.isInteger(waterSourceId) || waterSourceId <= 0) { notify("Enter a valid water source ID.", "error"); return; }
    try {
      setLoading(true);
      const res = await api.get("/community/proposals", { params: { water_source_id: waterSourceId } });
      setProposals(Array.isArray(res.data) ? res.data : []);
      setMessage("");
    } catch (err: any) {
      notify(err.response?.data?.detail || "Could not load proposals. Please check your login session and water source ID.", "error");
    } finally { setLoading(false); }
  };

  useEffect(() => { loadProposals(); }, []);

  const submitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/community/proposals", {
        water_source_id: waterSourceId,
        title: form.title.trim(),
        description: form.description.trim(),
        min_share_percent: form.min_share_percent ? Number(form.min_share_percent) : null,
        criticality_weight: form.criticality_weight ? Number(form.criticality_weight) : null,
        debt_weight: form.debt_weight ? Number(form.debt_weight) : null,
      });
      notify("Your rule proposal has been submitted to the community.");
      setShowForm(false); setForm(emptyForm); await loadProposals();
    } catch (err: any) { notify(err.response?.data?.detail || "Failed to submit proposal.", "error"); }
  };

  const castVote = async (proposalId: number, choice: "yes" | "no") => {
    try {
      await api.post(`/community/proposals/${proposalId}/vote`, { choice });
      notify(`Your ${choice.toUpperCase()} vote has been recorded.`);
      await loadProposals();
    } catch (err: any) { notify(err.response?.data?.detail || "Failed to cast vote.", "error"); }
  };

  const openCount = proposals.filter((p) => p.status === "open").length;
  const totalVotes = proposals.reduce((sum, p) => sum + p.yes_votes + p.no_votes, 0);
  const passedCount = proposals.filter((p) => p.status === "passed").length;
  const statusClass = (status: string) => status === "passed" ? "passed" : status === "rejected" ? "rejected" : "";

  return (
    <>
      <Navbar />
      <main className="fm-page"><div className="fm-container">
        <div className="fm-page-heading">
          <div>
            <div className="fm-eyebrow"><Sprout size={15} /> COMMUNITY DECISIONS</div>
            <h1 className="fm-page-title">Better water sharing, together.</h1>
            <p className="fm-page-subtitle">Discuss and vote on transparent water-sharing rules for your shared canal, well or water source.</p>
          </div>
          <div className="fm-actions"><button className="fm-btn" onClick={() => setShowForm((v) => !v)}><Plus size={16} /> {showForm ? "Close proposal" : "Propose a rule"}</button></div>
        </div>

        {message && <div className={`fm-alert ${messageType === "error" ? "error" : ""}`} role="status">{messageType === "error" ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}{message}</div>}

        <section className="fm-stats">
          <div className="fm-stat-card"><div className="fm-stat-icon"><Vote size={21} /></div><div><strong>{proposals.length}</strong><span>Community proposals</span></div></div>
          <div className="fm-stat-card"><div className="fm-stat-icon"><Users size={21} /></div><div><strong>{totalVotes}</strong><span>Votes cast</span></div></div>
          <div className="fm-stat-card"><div className="fm-stat-icon"><CheckCircle2 size={21} /></div><div><strong>{openCount}</strong><span>Open for voting · {passedCount} passed</span></div></div>
        </section>

        <section className="fm-source-bar">
          <div><div className="fm-eyebrow" style={{ marginBottom: 6 }}><Droplets size={14} /> WATER SOURCE</div><h2 className="fm-panel-title">Choose your community water source</h2><p className="fm-panel-description" style={{ margin: "4px 0 0" }}>Load proposals associated with a specific source.</p></div>
          <div className="fm-actions"><label className="fm-field fm-source-input">Water source ID<input type="number" min="1" value={waterSourceId} onChange={(e) => setWaterSourceId(Number(e.target.value))} /></label><button className="fm-btn" onClick={loadProposals} disabled={loading}><RefreshCw size={15} /> {loading ? "Loading…" : "Load proposals"}</button></div>
        </section>

        {showForm && <form className="fm-panel" style={{ marginTop: 17 }} onSubmit={submitProposal}>
          <div className="fm-eyebrow"><Scale size={14} /> COMMUNITY RULE PROPOSAL</div>
          <h2 className="fm-panel-title">Suggest a fairer way to share water</h2>
          <p className="fm-panel-description">Propose a change and explain how it could help farmers in your water-sharing group. Optional values can be left blank.</p>
          <div className="fm-form-grid">
            <label className="fm-field full">Proposal title<input required minLength={4} maxLength={160} placeholder="e.g. Guarantee a minimum water share for every farmer" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label className="fm-field full">Why should the community adopt this?<textarea required minLength={8} placeholder="Describe the problem this rule addresses and how it improves fairness…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            <label className="fm-field">Minimum share (%)<input type="number" min="0" max="100" step="0.1" placeholder="Optional" value={form.min_share_percent} onChange={(e) => setForm({ ...form, min_share_percent: e.target.value })} /></label>
            <label className="fm-field">Crop criticality weight<input type="number" min="0" max="1" step="0.05" placeholder="Optional · 0 to 1" value={form.criticality_weight} onChange={(e) => setForm({ ...form, criticality_weight: e.target.value })} /></label>
            <label className="fm-field">Water debt weight<input type="number" min="0" max="1" step="0.05" placeholder="Optional · 0 to 1" value={form.debt_weight} onChange={(e) => setForm({ ...form, debt_weight: e.target.value })} /></label>
          </div>
          <div className="fm-form-actions"><button className="fm-btn" type="submit"><Plus size={15} /> Submit proposal</button><button className="fm-btn fm-btn-secondary" type="button" onClick={() => { setShowForm(false); setForm(emptyForm); }}>Cancel</button></div>
        </form>}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, margin: "28px 0 13px" }}>
          <div><h2 className="fm-panel-title" style={{ fontSize: 20 }}>Community proposals</h2><p className="fm-panel-description" style={{ margin: "5px 0 0" }}>Review the ideas and make your voice count.</p></div>
          <button className="fm-btn fm-btn-secondary" onClick={loadProposals} disabled={loading}><RefreshCw size={15} /> Refresh</button>
        </div>

        {loading ? <div className="fm-empty"><div className="fm-empty-icon"><RefreshCw size={25} /></div><h3>Loading proposals</h3><p>Checking the latest community decisions…</p></div> : proposals.length === 0 ? <div className="fm-empty"><div className="fm-empty-icon"><Vote size={26} /></div><h3>No proposals for this water source yet</h3><p>Be the first to suggest a water-sharing rule. Your proposal will be visible to other farmers in this community.</p><button className="fm-btn" style={{ marginTop: 17 }} onClick={() => setShowForm(true)}><Plus size={15} /> Create first proposal</button></div> : (
          <div className="fm-proposal-list">{proposals.map((proposal) => {
            const votes = proposal.yes_votes + proposal.no_votes;
            const yesPercent = votes ? (proposal.yes_votes / votes) * 100 : 0;
            const noPercent = votes ? (proposal.no_votes / votes) * 100 : 0;
            return <article className="fm-proposal-card" key={proposal.proposal_id}>
              <div className="fm-card-top"><div><span className={`fm-status ${statusClass(proposal.status)}`}>{proposal.status}</span><h3 className="fm-card-title">{proposal.title}</h3><p className="fm-card-meta">Proposed by <strong>{proposal.proposed_by_name || `Farmer #${proposal.proposed_by}`}</strong> · Proposal #{proposal.proposal_id}</p></div><div className="fm-vote-counts"><span className="yes"><ThumbsUp size={14} /> {proposal.yes_votes}</span><span className="no"><ThumbsDown size={14} /> {proposal.no_votes}</span></div></div>
              <p className="fm-proposal-description">{proposal.description}</p>
              <div className="fm-vote-track" aria-label={`${Math.round(yesPercent)} percent yes and ${Math.round(noPercent)} percent no`}><div className="fm-vote-yes" style={{ width: `${yesPercent}%` }} /><div className="fm-vote-no" style={{ width: `${noPercent}%` }} /></div>
              <div className="fm-vote-caption"><span>{Math.round(yesPercent)}% yes</span><span>{votes} total {votes === 1 ? "vote" : "votes"}</span><span>{Math.round(noPercent)}% no</span></div>
              <div className="fm-proposal-footer"><span className="fm-muted">{proposal.created_at ? new Date(proposal.created_at).toLocaleDateString() : "Date not available"} · Water source #{proposal.water_source_id}</span>
                {proposal.status === "open" ? <div className="fm-card-actions" style={{ marginTop: 0 }}><button className="fm-btn" onClick={() => castVote(proposal.proposal_id, "yes")}><ThumbsUp size={15} /> {proposal.my_vote === "yes" ? "You voted yes" : "Vote yes"}</button><button className="fm-btn fm-btn-danger" onClick={() => castVote(proposal.proposal_id, "no")}><ThumbsDown size={15} /> {proposal.my_vote === "no" ? "You voted no" : "Vote no"}</button></div> : <span className="fm-muted">Voting closed</span>}
              </div>
            </article>;
          })}</div>
        )}
      </div></main>
    </>
  );
}

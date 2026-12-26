import { useEffect, useState } from "react";
import { Volume2, Mic, CheckCircle2, AlertTriangle, CalendarClock, Droplets, Clock3, ListChecks, Sprout, RefreshCw, CalendarDays } from "lucide-react";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import "../styles/person4.css";

interface Turn {
  turn_id: number;
  water_source_name: string | null;
  plot_name: string | null;
  crop_type: string | null;
  allocated_litres: number;
  duration_minutes: number;
  scheduled_start: string;
  scheduled_end: string;
  farmer_availability_window: string;
  status: string;
  explanation: string | null;
  missed_reason: string | null;
}

interface FarmerSession { farmer_id?: number; full_name?: string; village?: string; }

export default function MySchedule() {
  let farmer: FarmerSession = {};
  try { farmer = JSON.parse(localStorage.getItem("farmer") || "{}"); } catch { farmer = {}; }

  const [turns, setTurns] = useState<Turn[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");
  const [listening, setListening] = useState(false);
  const [missTurnId, setMissTurnId] = useState<number | null>(null);
  const [missReason, setMissReason] = useState("");
  const [showChangeForm, setShowChangeForm] = useState(false);
  const [changeDesc, setChangeDesc] = useState("");
  const [changeDate, setChangeDate] = useState("");

  const notify = (text: string, type: "success" | "error" = "success") => { setMessage(text); setMessageType(type); };

  const fetchTurns = async () => {
    try {
      setLoading(true);
      const res = await api.get("/schedule/my-turns");
      setTurns(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      notify(err.response?.data?.detail || "Could not load your irrigation turns. Please check your login session and try again.", "error");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchTurns(); }, []);

  const handleConfirm = async (turnId: number) => {
    try {
      await api.post(`/schedule/turns/${turnId}/confirm`, { note: "Confirmed by farmer" });
      notify(`Irrigation turn #${turnId} confirmed successfully.`);
      await fetchTurns();
    } catch (err: any) { notify(err.response?.data?.detail || "Failed to confirm turn.", "error"); }
  };

  const handleReportMissed = async (turnId: number) => {
    if (!missReason.trim()) { notify("Please enter a reason before submitting.", "error"); return; }
    try {
      await api.post(`/schedule/turns/${turnId}/miss`, { reason: missReason, request_reschedule: true });
      notify(`Missed turn #${turnId} reported. A reschedule has been requested.`);
      setMissTurnId(null); setMissReason(""); await fetchTurns();
    } catch (err: any) { notify(err.response?.data?.detail || "Failed to report missed turn.", "error"); }
  };

  const handleChangeRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/change-requests/", { request_type: "Schedule Change", description: changeDesc, requested_date: changeDate || null });
      notify("Your schedule change request has been submitted.");
      setShowChangeForm(false); setChangeDesc(""); setChangeDate("");
    } catch (err: any) { notify(err.response?.data?.detail || "Failed to submit change request.", "error"); }
  };

  const speakTurn = (turn: Turn) => {
    if (!("speechSynthesis" in window)) { notify("Text-to-speech is not supported in this browser.", "error"); return; }
    window.speechSynthesis.cancel();
    const startStr = new Date(turn.scheduled_start).toLocaleString();
    const text = `Hello ${farmer.full_name || "Farmer"}. Your irrigation turn for ${turn.plot_name || "your plot"}, growing ${turn.crop_type || "crops"}, is scheduled at ${startStr} for ${turn.duration_minutes} minutes. Your water share is ${Math.round(turn.allocated_litres)} litres. Status is ${turn.status}. ${turn.explanation || ""}`;
    const utterance = new SpeechSynthesisUtterance(text); utterance.rate = 0.95; window.speechSynthesis.speak(utterance);
  };

  const handleVoiceCommand = () => {
    const speechWindow = window as Window & { SpeechRecognition?: any; webkitSpeechRecognition?: any };
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) { notify("Voice recognition is not supported here. Try Chrome or Edge.", "error"); return; }
    const recognition = new Recognition(); recognition.lang = "en-IN"; recognition.interimResults = false;
    recognition.onstart = () => { setListening(true); notify("Listening… Say ‘confirm turn’, ‘listen’, or ‘change request’. "); };
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript.toLowerCase(); notify(`Heard: “${transcript}”`);
      if (transcript.includes("confirm") && turns.length) { const pending = turns.find((t) => t.status === "published" || t.status === "scheduled"); if (pending) handleConfirm(pending.turn_id); else notify("You have no pending turn to confirm."); }
      else if (transcript.includes("listen") || transcript.includes("read")) { if (turns.length) speakTurn(turns[0]); else notify("There are no irrigation turns to read."); }
      else if (transcript.includes("change")) setShowChangeForm(true);
    };
    recognition.onerror = (event: any) => {
      setListening(false);
      const reason = event?.error;
      console.error("Speech recognition error:", reason);
      const messages: Record<string, string> = {
        "not-allowed": "Microphone access is blocked. Please allow microphone permission for this site in your browser settings and try again.",
        "service-not-allowed": "Microphone access is blocked. Please allow microphone permission for this site and try again.",
        "no-speech": "No speech was detected. Click the button and start speaking immediately.",
        "audio-capture": "No microphone was found. Please connect a microphone and try again.",
        "network": "A network error occurred. Voice recognition needs an active internet connection.",
        "aborted": "Voice recognition was stopped before it could hear anything.",
      };
      notify(messages[reason] || `Voice recognition stopped (${reason || "unknown reason"}).`, "error");
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const scheduledCount = turns.filter((t) => t.status === "published" || t.status === "scheduled").length;
  const confirmedCount = turns.filter((t) => t.status === "confirmed").length;
  const totalLitres = turns.reduce((sum, t) => sum + Number(t.allocated_litres || 0), 0);
  const statusClass = (status: string) => status.toLowerCase() === "confirmed" ? "confirmed" : status.toLowerCase() === "missed" ? "missed" : "";

  return (
    <>
      <Navbar />
      <main className="fm-page"><div className="fm-container">
        <div className="fm-page-heading">
          <div>
            <div className="fm-eyebrow"><Sprout size={15} /> FARMER IRRIGATION PORTAL</div>
            <h1 className="fm-page-title">Your water, your schedule.</h1>
            <p className="fm-page-subtitle">Welcome{farmer.full_name ? `, ${farmer.full_name}` : " back"}. Keep track of your shared water turns and manage your irrigation plans.</p>
          </div>
          <div className="fm-actions">
            <button className="fm-btn fm-btn-secondary" onClick={handleVoiceCommand}><Mic size={16} /> {listening ? "Listening…" : "Voice assistant"}</button>
            <button className="fm-btn" onClick={() => setShowChangeForm((v) => !v)}><CalendarDays size={16} /> Request a change</button>
          </div>
        </div>

        {message && <div className={`fm-alert ${messageType === "error" ? "error" : ""}`} role="status">{messageType === "error" ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}{message}</div>}

        <section className="fm-stats">
          <div className="fm-stat-card"><div className="fm-stat-icon"><ListChecks size={21} /></div><div><strong>{turns.length}</strong><span>Total irrigation turns</span></div></div>
          <div className="fm-stat-card"><div className="fm-stat-icon"><Clock3 size={21} /></div><div><strong>{scheduledCount}</strong><span>Awaiting confirmation</span></div></div>
          <div className="fm-stat-card"><div className="fm-stat-icon"><Droplets size={21} /></div><div><strong>{Math.round(totalLitres).toLocaleString()} L</strong><span>Total allocated water · {confirmedCount} confirmed</span></div></div>
        </section>

        {showChangeForm && <form className="fm-panel" onSubmit={handleChangeRequest}>
          <h2 className="fm-panel-title">Request an irrigation schedule change</h2>
          <p className="fm-panel-description">Tell the coordinator what needs to change and, if applicable, your preferred date.</p>
          <div className="fm-form-grid">
            <label className="fm-field full">Reason for change<textarea required value={changeDesc} onChange={(e) => setChangeDesc(e.target.value)} placeholder="Explain why you need a different irrigation slot…" /></label>
            <label className="fm-field">Preferred date (optional)<input type="date" value={changeDate} onChange={(e) => setChangeDate(e.target.value)} /></label>
          </div>
          <div className="fm-form-actions"><button className="fm-btn" type="submit">Submit request</button><button className="fm-btn fm-btn-secondary" type="button" onClick={() => setShowChangeForm(false)}>Cancel</button></div>
        </form>}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, margin: "28px 0 13px" }}>
          <div><h2 className="fm-panel-title" style={{ fontSize: 20 }}>Upcoming & previous turns</h2><p className="fm-panel-description" style={{ margin: "5px 0 0" }}>Your assigned irrigation slots and water allocation.</p></div>
          <button className="fm-btn fm-btn-secondary" onClick={fetchTurns} disabled={loading}><RefreshCw size={15} /> Refresh</button>
        </div>

        {loading ? <div className="fm-empty"><div className="fm-empty-icon"><RefreshCw size={25} /></div><h3>Loading your schedule</h3><p>Fetching your latest irrigation turns…</p></div> : turns.length === 0 ? <div className="fm-empty"><div className="fm-empty-icon"><CalendarClock size={27} /></div><h3>No irrigation turns scheduled yet</h3><p>Your coordinator is preparing the schedule. Your assigned time, plot and water share will appear here after it is reviewed and published.</p></div> : (
          <div className="fm-turn-list">{turns.map((turn) => <article className="fm-turn-card" key={turn.turn_id}>
            <div className="fm-card-top"><div>
              <span className={`fm-status ${statusClass(turn.status)}`}>{turn.status}</span>
              <h3 className="fm-card-title">{turn.plot_name || `Plot #${turn.turn_id}`} · {turn.crop_type || "Crop not specified"}</h3>
              <p className="fm-card-meta">Water source: <strong>{turn.water_source_name || "Shared canal"}</strong> · Availability: {turn.farmer_availability_window || "Not specified"}</p>
            </div><div className="fm-turn-water">{Math.round(turn.allocated_litres).toLocaleString()} L<small>Allocated water · {turn.duration_minutes} min</small></div></div>
            <div className="fm-turn-details">
              <div><span className="fm-detail-label">Irrigation starts</span><span className="fm-detail-value">{new Date(turn.scheduled_start).toLocaleString()}</span></div>
              <div><span className="fm-detail-label">Irrigation ends</span><span className="fm-detail-value">{new Date(turn.scheduled_end).toLocaleString()}</span></div>
              <div><span className="fm-detail-label">Turn reference</span><span className="fm-detail-value">FM-TURN-{turn.turn_id}</span></div>
            </div>
            {turn.explanation && <p className="fm-card-meta" style={{ marginTop: 13 }}> <strong>Allocation explanation:</strong> {turn.explanation}</p>}
            {turn.missed_reason && <p className="fm-card-meta" style={{ marginTop: 8, color: "#b34337" }}><strong>Missed-turn reason:</strong> {turn.missed_reason}</p>}
            <div className="fm-card-actions">
              <button className="fm-btn fm-btn-secondary" onClick={() => speakTurn(turn)}><Volume2 size={15} /> Listen to details</button>
              {(turn.status === "published" || turn.status === "scheduled") && <><button className="fm-btn" onClick={() => handleConfirm(turn.turn_id)}><CheckCircle2 size={15} /> Confirm turn</button><button className="fm-btn fm-btn-danger" onClick={() => setMissTurnId(missTurnId === turn.turn_id ? null : turn.turn_id)}><AlertTriangle size={15} /> Report missed</button></>}
            </div>
            {missTurnId === turn.turn_id && <div className="fm-inline-form"><label className="fm-field">Why was this turn missed?<input value={missReason} onChange={(e) => setMissReason(e.target.value)} placeholder="Enter a short reason…" /></label><div className="fm-form-actions"><button className="fm-btn fm-btn-danger" type="button" onClick={() => handleReportMissed(turn.turn_id)}>Submit report</button><button className="fm-btn fm-btn-secondary" type="button" onClick={() => setMissTurnId(null)}>Cancel</button></div></div>}
          </article>)}</div>
        )}
      </div></main>
    </>
  );
}

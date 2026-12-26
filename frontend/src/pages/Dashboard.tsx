import {
  Sprout,
  Droplets,
  MessageCircle,
  CalendarClock,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";

export default function Dashboard() {
  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("farmer");
    navigate("/login");
  };

  const farmer = JSON.parse(localStorage.getItem("farmer") || "{}");

  const [plots, setPlots] = useState<any[]>([]);
  const [sources, setSources] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);

  const [showPlotForm, setShowPlotForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [plotForm, setPlotForm] = useState({
    plot_name: "",
    village: farmer.village || "",
    crop_type: "",
    area_acres: "",
    sowing_date: "",
    last_irrigation_date: "",
  });

  const [showSourceForm, setShowSourceForm] = useState(false);

  const [sourceForm, setSourceForm] = useState({
    source_name: "",
    source_type: "canal",
    total_capacity_litres: "",
    available_water_litres: "",
  });

  const [showComplaintForm, setShowComplaintForm] = useState(false);
const [showRequestForm, setShowRequestForm] = useState(false);

const [complaintForm, setComplaintForm] = useState({
  category: "Water shortage",
  description: "",
});

const [requestForm, setRequestForm] = useState({
  plot_id: "",
  request_type: "Schedule change",
  description: "",
  requested_date: "",
});

  useEffect(() => {
    const loadData = async () => {
      try {
        const results = await Promise.all([
          api.get("/plots/"),
          api.get("/water-sources/"),
          api.get("/complaints/"),
          api.get("/change-requests/"),
        ]);

        setPlots(results[0].data);
        setSources(results[1].data);
        setComplaints(results[2].data);
        setRequests(results[3].data);
      } catch (error) {
        console.error("Dashboard loading failed:", error);
        setMessage("Could not load dashboard data.");
      }
    };

    loadData();
  }, []);

  const handlePlotChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setPlotForm({
      ...plotForm,
      [e.target.name]: e.target.value,
    });
  };

  const addPlot = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      await api.post("/plots/", {
        ...plotForm,
        area_acres: Number(plotForm.area_acres),
        last_irrigation_date: plotForm.last_irrigation_date || null,
      });

      const response = await api.get("/plots/");
      setPlots(response.data);

      setPlotForm({
        plot_name: "",
        village: farmer.village || "",
        crop_type: "",
        area_acres: "",
        sowing_date: "",
        last_irrigation_date: "",
      });

      setShowPlotForm(false);
      setMessage("Plot added successfully! 🌱");
    } catch (error: any) {
      console.error("Plot creation failed:", error);
      setMessage(
        error.response?.data?.detail || "Failed to add plot."
      );
    } finally {
      setLoading(false);
    }
  };

  const addWaterSource = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  setLoading(true);
  setMessage("");

  const total = Number(sourceForm.total_capacity_litres);
  const available = Number(sourceForm.available_water_litres);

  if (available > total) {
    setMessage("Available water cannot exceed total capacity.");
    setLoading(false);
    return;
  }

  try {
    await api.post("/water-sources/", {
      ...sourceForm,
      total_capacity_litres: total,
      available_water_litres: available,
    });

    const response = await api.get("/water-sources/");
    setSources(response.data);

    setSourceForm({
      source_name: "",
      source_type: "canal",
      total_capacity_litres: "",
      available_water_litres: "",
    });

    setShowSourceForm(false);
    setMessage("Water source added successfully! 💧");
  } catch (error: any) {
    console.error("Water source creation failed:", error);
    setMessage(
      error.response?.data?.detail || "Failed to add water source."
    );
  } finally {
    setLoading(false);
  }
};

  const addComplaint = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  setLoading(true);
  setMessage("");

  try {
    await api.post("/complaints/", complaintForm);

    const response = await api.get("/complaints/");
    setComplaints(response.data);

    setComplaintForm({
      category: "Water shortage",
      description: "",
    });

    setShowComplaintForm(false);
    setMessage("Complaint submitted successfully!");
  } catch (error: any) {
    console.error("Complaint submission failed:", error);
    setMessage(
      error.response?.data?.detail || "Failed to submit complaint."
    );
  } finally {
    setLoading(false);
  }
};

  const addChangeRequest = async (
  e: React.FormEvent<HTMLFormElement>
) => {
  e.preventDefault();
  setLoading(true);
  setMessage("");

  try {
    await api.post("/change-requests/", {
      ...requestForm,
      plot_id: requestForm.plot_id
        ? Number(requestForm.plot_id)
        : null,
      requested_date: requestForm.requested_date || null,
    });

    const response = await api.get("/change-requests/");
    setRequests(response.data);

    setRequestForm({
      plot_id: "",
      request_type: "Schedule change",
      description: "",
      requested_date: "",
    });

    setShowRequestForm(false);
    setMessage("Change request submitted successfully!");
  } catch (error: any) {
    console.error("Change request failed:", error);
    setMessage(
      error.response?.data?.detail || "Failed to submit change request."
    );
  } finally {
    setLoading(false);
  }
};

  return (
    <>
      <Navbar />
      <div className="dashboard-page">
      <div className="dashboard">
      <h1>Welcome, {farmer.full_name}!</h1>
      <p>{farmer.village}</p>

      <div className="stats">
  <div className="fm-stat-card">
    <div className="fm-stat-icon"><Sprout size={23} /></div>
    <div>
      <strong>{plots.length}</strong>
      <span>My Plots</span>
    </div>
  </div>

  <div className="fm-stat-card">
    <div className="fm-stat-icon"><Droplets size={23} /></div>
    <div>
      <strong>{sources.length}</strong>
      <span>Water Sources</span>
    </div>
  </div>

  <div className="fm-stat-card">
    <div className="fm-stat-icon"><MessageCircle size={23} /></div>
    <div>
      <strong>{complaints.length}</strong>
      <span>Complaints</span>
    </div>
  </div>

  <div className="fm-stat-card">
    <div className="fm-stat-icon"><CalendarClock size={23} /></div>
    <div>
      <strong>{requests.length}</strong>
      <span>Change Requests</span>
    </div>
  </div>
</div>

      <div className="dashboard-section-heading">
  <Sprout size={21} />
  <h2>My Plots</h2>
</div>

      <button
  className={`fm-btn ${showPlotForm ? "fm-btn-secondary" : ""}`}
  onClick={() => setShowPlotForm(!showPlotForm)}
>
  {showPlotForm ? "Cancel" : "+ Add Plot"}
</button>

      {message && <p>{message}</p>}

      {showPlotForm && (
        <form onSubmit={addPlot} className="item fm-panel">
          <h3>Add New Plot</h3>

          <label>Plot Name</label>
          <input
            name="plot_name"
            value={plotForm.plot_name}
            onChange={handlePlotChange}
            placeholder="e.g. North Field"
            required
          />

          <label>Village</label>
          <input
            name="village"
            value={plotForm.village}
            onChange={handlePlotChange}
            required
          />

          <label>Crop Type</label>
          <input
            name="crop_type"
            value={plotForm.crop_type}
            onChange={handlePlotChange}
            placeholder="e.g. Rice"
            required
          />

          <label>Land Area (acres)</label>
          <input
            type="number"
            name="area_acres"
            value={plotForm.area_acres}
            onChange={handlePlotChange}
            min="0.01"
            step="0.01"
            required
          />

          <label>Sowing Date</label>
          <input
            type="date"
            name="sowing_date"
            value={plotForm.sowing_date}
            onChange={handlePlotChange}
            required
          />

          <label>Last Irrigation Date (optional)</label>
          <input
            type="date"
            name="last_irrigation_date"
            value={plotForm.last_irrigation_date}
            onChange={handlePlotChange}
          />

          <button
  type="submit"
  className="fm-btn"
  disabled={loading}
>
  {loading ? "Adding..." : "Save Plot"}
</button>
        </form>
      )}

      {plots.length === 0 ? (
  <div className="item">
    <p>No plots added yet. Add your first plot to get started!</p>
  </div>
) : (
  plots.map((plot) => (
    <div className="item" key={plot.plot_id}>
      <strong>{plot.plot_name}</strong>
      <p>{plot.crop_type} · {plot.area_acres} acres</p>
    </div>
  ))
)}

      <div className="dashboard-section-heading">
  <Droplets size={21} />
  <h2>Community Water Sources</h2>
</div>

<button
  className={`fm-btn ${showSourceForm ? "fm-btn-secondary" : ""}`}
  onClick={() => setShowSourceForm(!showSourceForm)}
>
  {showSourceForm ? "Cancel" : "+ Add Water Source"}
</button>

{showSourceForm && (
  <form onSubmit={addWaterSource} className="item fm-panel">
    <h3>Register Water Source</h3>

    <label>Source Name</label>
    <input
      type="text"
      value={sourceForm.source_name}
      onChange={(e) =>
        setSourceForm({ ...sourceForm, source_name: e.target.value })
      }
      required
      placeholder="e.g. Shahapur Community Canal"
    />

    <label>Source Type</label>
    <select
      value={sourceForm.source_type}
      onChange={(e) =>
        setSourceForm({ ...sourceForm, source_type: e.target.value })
      }
    >
      <option value="canal">Canal</option>
      <option value="well">Well</option>
    </select>

    <label>Total Capacity (litres)</label>
    <input
      type="number"
      min="1"
      value={sourceForm.total_capacity_litres}
      onChange={(e) =>
        setSourceForm({
          ...sourceForm,
          total_capacity_litres: e.target.value,
        })
      }
      required
    />

    <label>Available Water (litres)</label>
    <input
      type="number"
      min="0"
      value={sourceForm.available_water_litres}
      onChange={(e) =>
        setSourceForm({
          ...sourceForm,
          available_water_litres: e.target.value,
        })
      }
      required
    />

    <button type="submit" className="fm-btn" disabled={loading}>
      {loading ? "Saving..." : "Save Water Source"}
    </button>
  </form>
)}

{sources.length === 0 ? (
  <div className="item">
    <p>No water sources added yet. Add your first water source to get started!</p>
  </div>
) : (
  sources.map((source) => (
    <div className="item" key={source.source_id}>
      <strong>{source.source_name}</strong>
      <p>
        {source.source_type} · {source.available_water_litres} litres available
      </p>
        </div>
      )))}

      <div className="dashboard-section-heading">
  <MessageCircle size={21} />
  <h2>My Complaints</h2>
</div>

<button
  className={`fm-btn ${showComplaintForm ? "fm-btn-secondary" : ""}`}
  onClick={() => setShowComplaintForm(!showComplaintForm)}
  >
  {showComplaintForm ? "Cancel" : "+ Submit Complaint"}
</button>

{showComplaintForm && (
  <form onSubmit={addComplaint} className="item fm-panel">
    <h3>Report an Issue</h3>

    <label>Complaint Category</label>
    <select
      value={complaintForm.category}
      onChange={(e) =>
        setComplaintForm({
          ...complaintForm,
          category: e.target.value,
        })
      }
    >
      <option>Water shortage</option>
      <option>Unfair allocation</option>
      <option>Canal maintenance</option>
      <option>Other</option>
    </select>

    <label>Description</label>
    <textarea
      value={complaintForm.description}
      onChange={(e) =>
        setComplaintForm({
          ...complaintForm,
          description: e.target.value,
        })
      }
      placeholder="Describe the issue..."
      required
    />

    <button type="submit" className="fm-btn" disabled={loading}>
      {loading ? "Submitting..." : "Submit Complaint"}
    </button>
  </form>
)}

{complaints.length === 0 ? (
  <div className="item">
    <p>
      No complaints submitted yet. Facing an issue with your water
      supply? You can report it here!
    </p>
  </div>
) : (
  complaints.map((item) => (
    <div className="item" key={item.complaint_id}>
      <strong>{item.category}</strong>
      <p>{item.description}</p>
      <p>Status: {item.status}</p>
    </div>
  ))
)}

      <div className="dashboard-section-heading">
  <CalendarClock size={21} />
  <h2>My Change Requests</h2>
</div>

<button
  className={`fm-btn ${showRequestForm ? "fm-btn-secondary" : ""}`}
  onClick={() => setShowRequestForm(!showRequestForm)}
>
  {showRequestForm ? "Cancel" : "+ Request Schedule Change"}
</button>

{showRequestForm && (
  <form onSubmit={addChangeRequest} className="item fm-panel">
    <h3>Request a Change</h3>

    <label>Select Plot (optional)</label>
    <select
      value={requestForm.plot_id}
      onChange={(e) =>
        setRequestForm({
          ...requestForm,
          plot_id: e.target.value,
        })
      }
    >
      <option value="">General request</option>

      {plots.map((plot) => (
        <option key={plot.plot_id} value={plot.plot_id}>
          {plot.plot_name} - {plot.crop_type}
        </option>
      ))}
    </select>

    <label>Request Type</label>
    <select
      value={requestForm.request_type}
      onChange={(e) =>
        setRequestForm({
          ...requestForm,
          request_type: e.target.value,
        })
      }
    >
      <option>Schedule change</option>
      <option>Water quantity change</option>
      <option>Change irrigation date</option>
      <option>Other</option>
    </select>

    <label>Requested Date (optional)</label>
    <input
      type="date"
      value={requestForm.requested_date}
      onChange={(e) =>
        setRequestForm({
          ...requestForm,
          requested_date: e.target.value,
        })
      }
    />

    <label>Reason for Request</label>
    <textarea
      value={requestForm.description}
      onChange={(e) =>
        setRequestForm({
          ...requestForm,
          description: e.target.value,
        })
      }
      placeholder="Explain why you need this change..."
      required
    />

    <button type="submit" className="fm-btn" disabled={loading}>
      {loading ? "Submitting..." : "Submit Request"}
    </button>
  </form>
)}

{requests.length === 0 ? (
  <div className="item">
    <p>
      No change requests yet. Need to modify your irrigation
      schedule? Submit a request here!
    </p>
  </div>
) : (
  requests.map((item) => (
    <div className="item" key={item.request_id}>
      <strong>{item.request_type}</strong>
      <p>{item.description}</p>
      <p>Status: {item.status}</p>
    </div>
  ))
)}
      </div>
      </div>
    </>
  );
}

import { NavLink, useNavigate } from "react-router-dom";
import { Sprout, LogOut, UserRound, LayoutDashboard, CalendarDays, Vote, ClipboardList, Scale } from "lucide-react";

type Role = "farmer" | "coordinator";

interface FarmerSession {
  farmer_id?: number;
  full_name?: string;
  village?: string;
}

export default function Navbar() {
  const navigate = useNavigate();
  const role = (localStorage.getItem("role") as Role) || "farmer";

  let farmer: FarmerSession = {};
  try {
    farmer = JSON.parse(localStorage.getItem("farmer") || "{}");
  } catch {
    farmer = {};
  }

  const links = role === "coordinator"
    ? [
        { to: "/coordinator", label: "Coordinator", icon: LayoutDashboard },
        { to: "/allocations", label: "Allocation & Fairness", icon: Scale },
      ]
    : [
        { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { to: "/schedule", label: "My Schedule", icon: CalendarDays },
        { to: "/voting", label: "Community Voting", icon: Vote },
      ];

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("farmer");
    localStorage.removeItem("role");
    navigate("/login", { replace: true });
  };

  return (
    <header className="fm-navbar">
      <div className="fm-navbar-inner">
        <button className="fm-brand" onClick={() => navigate(role === "coordinator" ? "/coordinator" : "/dashboard")} aria-label="FlowMitra home">
          <span className="fm-brand-mark"><Sprout size={22} /></span>
          <span>FlowMitra</span>
          <span className="fm-brand-dot">.</span>
        </button>

        <nav className="fm-nav-links" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `fm-nav-link${isActive ? " active" : ""}`}>
              <Icon size={16} strokeWidth={2.1} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="fm-navbar-actions">
          <div className="fm-user-chip" title={farmer.full_name || (role === "coordinator" ? "Coordinator" : "Signed-in user")}>
            <span className="fm-user-icon"><UserRound size={16} /></span>
            <span className="fm-user-copy">
              <strong>{role === "coordinator" ? "Coordinator" : farmer.farmer_id != null ? `Farmer #${farmer.farmer_id}` : "Farmer account"}</strong>
              <small>{farmer.full_name || (role === "coordinator" ? "Management" : "Signed in")}</small>
            </span>
          </div>
          <button className="fm-logout" onClick={logout}>
            <LogOut size={16} /> <span>Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}

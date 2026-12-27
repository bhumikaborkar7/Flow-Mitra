import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Globe, LayoutDashboard, CalendarDays, Vote, Scale, Sun, Moon, LogOut, UserRound } from "lucide-react";
import { transliterateText } from "../i18n/useLang";

type Role = "farmer" | "coordinator";

interface FarmerSession {
  farmer_id?: number;
  full_name?: string;
  village?: string;
}

export default function Navbar() {
  const navigate = useNavigate();
  const role = (localStorage.getItem("role") as Role) || "farmer";
  const [theme, setTheme] = useState<"light" | "dark">(
    () => (localStorage.getItem("theme") as "light" | "dark") || "light"
  );
  const [lang, setLang] = useState<"en" | "hi" | "mr">(
    () => (localStorage.getItem("lang") as "en" | "hi" | "mr") || "en"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("lang", lang);
    window.dispatchEvent(new Event("langchange"));
  }, [lang]);

  const navLabels = {
    en: { brand: "FlowMitra", farmerPrefix: "Farmer", dashboard: "Dashboard", allocations: "Water Share", schedule: "My Schedule", voting: "Community Voting", coordinator: "Coordinator", logout: "Logout" },
    hi: { brand: "फ्लोमित्र", farmerPrefix: "किसान", dashboard: "डैशबोर्ड", allocations: "जल हिस्सा", schedule: "मेरा समय", voting: "सामुदायिक मतदान", coordinator: "समन्वयक", logout: "लॉग आउट" },
    mr: { brand: "फ्लोमित्र", farmerPrefix: "शेतकरी", dashboard: "डॅशबोर्ड", allocations: "पाणी वाटा", schedule: "माझे वेळापत्रक", voting: "सामुदायिक मतदान", coordinator: "समन्वयक", logout: "बाहेर पडा" },
  }[lang];

  let farmer: FarmerSession = {};
  try {
    farmer = JSON.parse(localStorage.getItem("farmer") || "{}");
  } catch {
    farmer = {};
  }

  const links = role === "coordinator"
    ? [
        { to: "/coordinator", label: navLabels.coordinator, icon: LayoutDashboard },
        { to: "/allocations", label: navLabels.allocations, icon: Scale },
      ]
    : [
        { to: "/dashboard", label: navLabels.dashboard, icon: LayoutDashboard },
        { to: "/allocations", label: navLabels.allocations, icon: Scale },
        { to: "/schedule", label: navLabels.schedule, icon: CalendarDays },
        { to: "/voting", label: navLabels.voting, icon: Vote },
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
          <span className="fm-brand-mark">
            <svg width="24" height="16" viewBox="0 0 80 48" fill="none">
              <path d="M4 26c10-14 24-14 34 0s22 12 30-4c-3-11-15-13-22-6 5-12 22-12 26 4-5 18-22 20-34 8S18 18 4 26z" fill="#14553b" stroke="#14553b" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M12 36c10-7 22-7 32 0s20 7 26-3c-5 11-17 13-27 6s-19-7-31-3z" fill="#14553b" stroke="#14553b" strokeWidth="1.2" strokeLinejoin="round" opacity="0.85" />
            </svg>
          </span>
          <span>{navLabels.brand}</span>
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
              <strong>{role === "coordinator" ? navLabels.coordinator : farmer.farmer_id != null ? `${navLabels.farmerPrefix} #${farmer.farmer_id}` : navLabels.farmerPrefix}</strong>
              <small>{farmer.full_name ? transliterateText(farmer.full_name, lang) : (role === "coordinator" ? "Management" : "Signed in")}</small>
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 10, background: "rgba(255,255,255,0.14)", color: "#fff" }}>
            <Globe size={15} />
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as "en" | "hi" | "mr")}
              style={{ background: "transparent", border: "none", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer", outline: "none" }}
            >
              <option value="en" style={{ color: "#000" }}>English</option>
              <option value="hi" style={{ color: "#000" }}>हिन्दी</option>
              <option value="mr" style={{ color: "#000" }}>मराठी</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label="Toggle theme"
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: "rgba(255,255,255,0.14)",
              color: "#fff",
              display: "grid",
              placeItems: "center",
            }}
          >
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button className="fm-logout" onClick={logout}>
            <LogOut size={16} /> <span>{navLabels.logout}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

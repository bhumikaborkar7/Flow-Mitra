
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Globe, Moon, Sun } from "lucide-react";
import api from "../api/axios";
import type { Lang } from "../i18n/translations";

const COORDINATOR_PHONE = "coordinator";
const COORDINATOR_PASSWORD = "password123";

export default function Login() {
  const navigate = useNavigate();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(
    () => (localStorage.getItem("theme") as "light" | "dark") || "light"
  );
  const [lang, setLang] = useState<Lang>(
    () => (localStorage.getItem("lang") as Lang) || "en"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("lang", lang);
    window.dispatchEvent(new Event("langchange"));
  }, [lang]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const isCoordinator =
      phone.trim().toLowerCase() === COORDINATOR_PHONE &&
      password === COORDINATOR_PASSWORD;

    if (isCoordinator) {
      localStorage.setItem("role", "coordinator");
      localStorage.setItem(
        "farmer",
        JSON.stringify({
          full_name: "Coordinator",
          village: "All Villages",
        })
      );

      navigate("/coordinator");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/farmers/login", {
        phone_number: phone,
        password,
      });

      localStorage.setItem("access_token", response.data.access_token);
      localStorage.setItem("farmer", JSON.stringify(response.data.farmer));
      localStorage.setItem("role", "farmer");

      navigate("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const lt = {
    en: { brand: "FlowMitra", title: "Welcome Back", sub: "Login to your FlowMitra account", phone: "Phone Number", pass: "Password", btn: "Login", loggingIn: "Logging in...", newHere: "New to FlowMitra?", register: "Register" },
    hi: { brand: "फ्लोमित्र", title: "वापसी पर स्वागत है", sub: "अपने फ्लोमित्र खाते में लॉग इन करें", phone: "फ़ोन नंबर", pass: "पासवर्ड", btn: "लॉग इन करें", loggingIn: "लॉग इन हो रहा है...", newHere: "फ्लोमित्र पर नए हैं?", register: "पंजीकरण करें" },
    mr: { brand: "फ्लोमित्र", title: "पुन्हा स्वागत आहे", sub: "तुमच्या फ्लोमित्र खात्यात लॉग इन करा", phone: "फोन नंबर", pass: "पासवर्ड", btn: "लॉग इन करा", loggingIn: "लॉग इन होत आहे...", newHere: "फ्लोमित्रवर नवीन आहात?", register: "नोंदणी करा" },
  }[lang];

  return (
    <div className="auth-page" style={{ background: "transparent", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, position: "relative" }}>
      <div style={{ position: "fixed", top: 18, right: 20, display: "flex", alignItems: "center", gap: 8, zIndex: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 999, background: theme === "light" ? "rgba(255, 255, 255, 0.82)" : "rgba(10, 28, 18, 0.72)", backdropFilter: "blur(12px)", border: theme === "light" ? "1px solid rgba(20, 83, 45, 0.2)" : "1px solid rgba(255,255,255,0.2)", color: theme === "light" ? "#0f2419" : "#fff" }}>
          <Globe size={15} />
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} style={{ background: "transparent", border: "none", color: theme === "light" ? "#0f2419" : "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer", outline: "none" }}>
            <option value="en" style={{ color: "#000" }}>English</option>
            <option value="hi" style={{ color: "#000" }}>हिन्दी</option>
            <option value="mr" style={{ color: "#000" }}>मराठी</option>
          </select>
        </div>
        <button type="button" onClick={() => setTheme(theme === "light" ? "dark" : "light")} aria-label="Toggle theme" style={{ width: 38, height: 38, borderRadius: "50%", background: theme === "light" ? "rgba(255, 255, 255, 0.82)" : "rgba(10, 28, 18, 0.72)", backdropFilter: "blur(12px)", border: theme === "light" ? "1px solid rgba(20, 83, 45, 0.2)" : "1px solid rgba(255,255,255,0.2)", color: theme === "light" ? "#0f2419" : "#fff", display: "grid", placeItems: "center" }}>
          {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
        </button>
      </div>
      <div className="auth-wrapper" style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginBottom: 20 }}>
          <svg width="52" height="36" viewBox="0 0 80 48" fill="none">
            <path d="M4 26c10-14 24-14 34 0s22 12 30-4c-3-11-15-13-22-6 5-12 22-12 26 4-5 18-22 20-34 8S18 18 4 26z" fill="#ffffff" stroke="#ffffff" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M12 36c10-7 22-7 32 0s20 7 26-3c-5 11-17 13-27 6s-19-7-31-3z" fill="#ffffff" stroke="#ffffff" strokeWidth="1.4" strokeLinejoin="round" opacity="0.85" />
          </svg>
          <h1 className="auth-brand" style={{ margin: 0, color: "#f0fdf4", fontFamily: "'Berkshire Swash', cursive", fontSize: 36, fontWeight: 400, letterSpacing: "0.01em", textShadow: "0 2px 12px rgba(0,0,0,0.4)" }}>{lt.brand}</h1>
        </div>

        <form className="auth-card" onSubmit={handleSubmit} style={{ background: theme === "light" ? "rgba(255, 255, 255, 0.76)" : "rgba(10, 28, 18, 0.76)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", border: theme === "light" ? "1px solid rgba(20, 83, 45, 0.18)" : "1px solid rgba(163, 230, 53, 0.25)", borderRadius: 24, padding: "32px 28px", color: theme === "light" ? "#0f2419" : "#f0fdf4", boxShadow: "0 24px 60px rgba(0,0,0,0.35)" }}>
          <h1 style={{ margin: "0 0 6px", color: theme === "light" ? "#0f2419" : "#f0fdf4", fontFamily: "'Berkshire Swash', cursive", fontSize: 30, fontWeight: 400 }}>{lt.title}</h1>
          <p>{lt.sub}</p>

          <input
            placeholder={lt.phone}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder={lt.pass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p className="error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? lt.loggingIn : lt.btn}
          </button>

          <p>
            {lt.newHere} <Link to="/register">{lt.register}</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

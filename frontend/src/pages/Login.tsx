
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

const COORDINATOR_PHONE = "coordinator";
const COORDINATOR_PASSWORD = "password123";

export default function Login() {
  const navigate = useNavigate();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

  return (
    <div className="auth-page">
      <div className="auth-wrapper">
        <h1 className="auth-brand">FlowMitra</h1>

        <form className="auth-card" onSubmit={handleSubmit}>
          <h1>Welcome Back 🌾</h1>
          <p>Login to your FlowMitra account</p>

          <input
            placeholder="Phone Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p className="error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>

          <p>
            New to FlowMitra? <Link to="/register">Register</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

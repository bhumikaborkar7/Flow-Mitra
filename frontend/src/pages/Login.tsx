import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function Login() {
  const navigate = useNavigate();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const response = await api.post("/farmers/login", {
        phone_number: phone,
        password,
      });

      localStorage.setItem("access_token", response.data.access_token);
      localStorage.setItem("farmer", JSON.stringify(response.data.farmer));

      navigate("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Login failed");
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Welcome Back 🌾</h1>
        <p>Login to your FlowMitra account</p>

        <input placeholder="Phone Number" value={phone}
          onChange={(e) => setPhone(e.target.value)} required />

        <input type="password" placeholder="Password" value={password}
          onChange={(e) => setPassword(e.target.value)} required />

        {error && <p className="error">{error}</p>}

        <button type="submit">Login</button>

        <p>New to FlowMitra? <Link to="/register">Register</Link></p>
      </form>
    </div>
  );
}
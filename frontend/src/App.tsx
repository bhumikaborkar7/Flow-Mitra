import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import AllocationFairness from "./pages/AllocationFairness";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return localStorage.getItem("access_token")
    ? children
    : <Navigate to="/login" />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={
          <ProtectedRoute><Dashboard /></ProtectedRoute>
        } />
        <Route path="/allocations" element={
          <ProtectedRoute><AllocationFairness /></ProtectedRoute>
        } />
      </Routes>
    </BrowserRouter>
  );
}
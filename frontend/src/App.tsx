import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import type { ReactNode } from "react";

import LoadingScreen from "./components/LoadingScreen";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import MySchedule from "./pages/MySchedule";
import CoordinatorDashboard from "./pages/CoordinatorDashboard";
import AllocationFairness from "./pages/AllocationFairness";
import CommunityVoting from "./pages/CommunityVoting";

interface ProtectedRouteProps {
  children: ReactNode;
  allow?: ("farmer" | "coordinator")[];
}

function ProtectedRoute({ children, allow }: ProtectedRouteProps) {
  const role = localStorage.getItem("role");
  const accessToken = localStorage.getItem("access_token");

  const isLoggedIn =
    !!role &&
    (role === "coordinator" || !!accessToken);

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  if (allow && !allow.includes(role as "farmer" | "coordinator")) {
    return (
      <Navigate
        to={role === "coordinator" ? "/coordinator" : "/dashboard"}
        replace
      />
    );
  }

  return <>{children}</>;
}

export default function App() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allow={["farmer"]}>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/schedule"
          element={
            <ProtectedRoute allow={["farmer"]}>
              <MySchedule />
            </ProtectedRoute>
          }
        />

        <Route
          path="/voting"
          element={
            <ProtectedRoute allow={["farmer"]}>
              <CommunityVoting />
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator"
          element={
            <ProtectedRoute allow={["coordinator"]}>
              <CoordinatorDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/allocations"
          element={
            <ProtectedRoute allow={["farmer", "coordinator"]}>
              <AllocationFairness />
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
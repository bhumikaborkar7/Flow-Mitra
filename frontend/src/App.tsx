
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import type { ReactNode } from "react";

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

function ProtectedRoute({
  children,
  allow,
}: ProtectedRouteProps) {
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
  return (
    <BrowserRouter>
      <Routes>
        {/* Default route */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Farmer routes */}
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

        {/* Coordinator routes */}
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
            <ProtectedRoute allow={["coordinator"]}>
              <AllocationFairness />
            </ProtectedRoute>
          }
        />

        {/* Unknown routes */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

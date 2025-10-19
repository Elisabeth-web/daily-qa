// src/App.tsx
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import PairPage from "./pages/PairPage";
import Today from "./pages/Today";
import { useSession } from "./hooks/useSession";

// Schützt Seiten, die nur mit Login sichtbar sind
function Protected({ children }: { children: React.ReactElement }) {
  const { session, loading } = useSession();
  if (loading) return <div style={{ padding: 24 }}>Lade…</div>;
  if (!session) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      {/* ⬇️ Startseite leitet ab jetzt IMMER zu /pair */}
      <Route path="/" element={<Protected><Navigate to="/pair" replace /></Protected>} />

      {/* geschützte Seiten */}
      <Route path="/pair" element={<Protected><PairPage /></Protected>} />
      <Route path="/today" element={<Protected><Today /></Protected>} />

      {/* Login ist öffentlich */}
      <Route path="/login" element={<AuthPage />} />

      {/* Unbekannte URLs -> Start */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

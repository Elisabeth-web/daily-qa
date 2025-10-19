// src/pages/Dashboard.tsx
import { supabase } from "../lib/supabaseClient";
import { useSession } from "../hooks/useSession";

export default function Dashboard() {
  const { user, loading } = useSession();

  if (loading) {
    return <div style={{ padding: 24 }}>Lade…</div>;
  }

  return (
    <div style={{ padding: 24, lineHeight: 1.6 }}>
      <h1>👋 Willkommen</h1>
      <p>Du bist angemeldet als <b>{user?.email}</b>.</p>
      <button
        onClick={() => supabase.auth.signOut()}
        style={{ marginTop: 12, padding: "8px 12px" }}
      >
        Abmelden
      </button>
    </div>
  );
}

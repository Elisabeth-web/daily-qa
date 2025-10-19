// src/pages/AuthPage.tsx
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useSession } from "../hooks/useSession";
import { useNavigate } from "react-router-dom";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const { session, loading } = useSession();
  const navigate = useNavigate();

  // ✅ Wenn schon eingeloggt → direkt zu /pair
  useEffect(() => {
    if (!loading && session) {
      navigate("/pair", { replace: true });
    }
  }, [loading, session, navigate]);

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: "http://localhost:5173/" },
    });
    if (error) setErr(error.message);
    else setMsg("Magic-Link gesendet. Bitte E-Mails (auch Spam) prüfen.");
  }

  return (
    <div style={{ maxWidth: 480, margin: "48px auto", lineHeight: 1.6 }}>
      <h1>Einloggen</h1>
      <form onSubmit={sendLink}>
        <input
          type="email"
          placeholder="email@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 8 }}
        />
        <button type="submit" style={{ marginTop: 8, padding: "8px 12px" }}>
          Link senden
        </button>
      </form>
      {msg && <p style={{ marginTop: 12 }}>{msg}</p>}
      {err && <p style={{ marginTop: 12, color: "crimson" }}>{err}</p>}
    </div>
  );
}

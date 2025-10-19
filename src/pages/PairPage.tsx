import { useEffect, useState } from "react";
import { useSession } from "../hooks/useSession";
import { ensureProfile, getMyPair, createPair, joinPairByCode } from "../lib/db";

function genCode(len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export default function PairPage() {
  const { user, loading } = useSession();
  const [pair, setPair] = useState<{ id: string; code: string } | null>(null);
  const [joinCode, setJoinCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    ensureProfile(user.email!, user.id).catch(console.error);
    getMyPair().then(setPair).catch(console.error);
  }, [user]);

  if (loading) return <div style={{ padding: 24 }}>Lade…</div>;

  async function handleCreate() {
    if (!user) return;
    setErr(null); setMsg(null);
    try {
      const p = await createPair(genCode(), user.id);
      setPair(p);
      setMsg(`Paar erstellt. Euer Code: ${p.code}`);
    } catch (e:any) { setErr(e.message ?? String(e)); }
  }

  async function handleJoin() {
    if (!user) return;
    setErr(null); setMsg(null);
    try {
      const p = await joinPairByCode(joinCode.trim().toUpperCase(), user.id);
      setPair(p);
      setMsg("Beigetreten!");
    } catch (e:any) { setErr(e.message ?? String(e)); }
  }

  return (
    <div style={{ maxWidth: 520, margin: "40px auto", lineHeight: 1.6 }}>
      <h1>Paar verbinden</h1>

      {pair ? (
        <div>
          <p>✅ Verbunden. Euer Code: <b>{pair.code}</b></p>
          <p><a href="/today">Zur Frage des Tages</a></p>
        </div>
      ) : (
        <>
          <button onClick={handleCreate} style={{ padding: "8px 12px" }}>Neues Paar erstellen</button>

          <div style={{ marginTop: 16 }}>
            <input
              placeholder="Code eingeben (z.B. 7FQ2BK)"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 8 }}
            />
            <button onClick={handleJoin} style={{ marginTop: 8, padding: "8px 12px" }}>
              Paar beitreten
            </button>
          </div>
        </>
      )}

      {msg && <div style={{ marginTop: 12 }}>{msg}</div>}
      {err && <div style={{ marginTop: 12, color: "crimson" }}>{err}</div>}
    </div>
  );
}

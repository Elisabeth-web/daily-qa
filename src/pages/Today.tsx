import { useEffect, useMemo, useState } from "react";
import { useSession } from "../hooks/useSession";
import { ensureProfile, getMyPair, listQuestions, addQuestion, upsertAnswer, getAnswers } from "../lib/db";
import { cyrb53 } from "../lib/hash";

export default function Today() {
  const { user, loading } = useSession();
  const [pair, setPair] = useState<{id:string; code:string} | null>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [todayIdx, setTodayIdx] = useState<number | null>(null);
  const [newQ, setNewQ] = useState("");
  const [answer, setAnswer] = useState("");
  const [answers, setAnswers] = useState<any[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    ensureProfile(user.email!, user.id).catch(console.error);
    getMyPair().then(setPair);
  }, [user]);

  useEffect(() => {
    if (!pair || !user) return;
    listQuestions(pair.id).then((qs) => {
      setQuestions(qs);
      if (qs.length > 0) {
        const key = new Date().toISOString().slice(0,10) + "|" + pair.code;
        setTodayIdx(cyrb53(key) % qs.length);
      } else {
        setTodayIdx(null);
      }
    });
  }, [pair, user]);

  const todayQ = useMemo(() => (todayIdx != null ? questions[todayIdx] : null), [todayIdx, questions]);

  useEffect(() => {
    if (!pair || !todayQ) return;
    getAnswers(pair.id, todayQ.id).then(setAnswers);
  }, [pair, todayQ]);

  if (loading) return <div style={{ padding: 24 }}>Lade…</div>;
  if (!pair) return <div style={{ padding: 24 }}>Kein Paar verbunden. <a href="/pair">Hier verbinden</a>.</div>;

  async function handleAddQuestion() {
    if (!user || !pair || !newQ.trim()) return;
    await addQuestion(pair.id, newQ.trim(), user.id);
    setNewQ("");
    const qs = await listQuestions(pair.id);
    setQuestions(qs);
    const key = new Date().toISOString().slice(0,10) + "|" + pair.code;
    setTodayIdx(cyrb53(key) % qs.length);
  }

  async function submitAnswer() {
    if (!user || !pair || !todayQ || !answer.trim()) return;
    await upsertAnswer(pair.id, todayQ.id, user.id, answer.trim());
    setMsg("Antwort gespeichert! ❤️");
    setAnswer("");
    const a = await getAnswers(pair.id, todayQ.id);
    setAnswers(a);
    setTimeout(() => setMsg(null), 2000);
  }

  return (
    <div style={{ maxWidth: 720, margin: "32px auto", lineHeight: 1.6 }}>
      <h1>Frage des Tages</h1>

      {todayQ ? (
        <>
          <p style={{ fontSize: 20, margin: "12px 0" }}>🗓️ {todayQ.text}</p>

          <textarea
            placeholder="Deine Antwort…"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={4}
            style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #ccc" }}
          />
          <button onClick={submitAnswer} style={{ marginTop: 8, padding: "8px 12px" }}>
            Antwort speichern
          </button>
          {msg && <div style={{ marginTop: 8 }}>{msg}</div>}

          <div style={{ marginTop: 24 }}>
            <h3>Antworten heute</h3>
            {answers.length === 0 ? (
              <div>Noch keine Antworten.</div>
            ) : (
              answers.map((a, i) => (
                <div key={i} style={{ padding: 8, borderBottom: "1px solid #eee" }}>
                  <div style={{ opacity: 0.7, fontSize: 12 }}>{new Date(a.created_at).toLocaleTimeString()}</div>
                  <div>{a.content}</div>
                </div>
              ))
            )}
          </div>
        </>
      ) : (
        <div>
          <p>Für euer Paar gibt es noch keine Fragen. Lege die erste an:</p>
          <input
            placeholder="Neue Frage eingeben…"
            value={newQ}
            onChange={(e) => setNewQ(e.target.value)}
            style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 8 }}
          />
          <button onClick={handleAddQuestion} style={{ marginTop: 8, padding: "8px 12px" }}>
            Frage hinzufügen
          </button>
        </div>
      )}
    </div>
  );
}

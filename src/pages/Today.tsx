import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useSession } from "../hooks/useSession";

// Hilfsfunktion: Tag-im-Jahr (0..365)
function dayOfYear(d = new Date()) {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((+d - +start) / (1000 * 60 * 60 * 24));
}

type Q = { id: number; text: string };
type A = { author_id: string; content: string; created_at: string };

export default function Today() {
  const { user } = useSession();
  const [question, setQuestion] = useState<Q | null>(null);
  const [pairId, setPairId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [myAnswer, setMyAnswer] = useState("");
  const [saving, setSaving] = useState(false);
  const [answers, setAnswers] = useState<A[]>([]);

  const today = useMemo(() => dayOfYear(new Date()), []);

  // 1) Frage des Tages laden (aus question_bank)
  useEffect(() => {
    let cancelled = false;

    async function loadQuestion() {
      setLoading(true);
      setErr(null);
      try {
        const { data, error } = await supabase
          .from("question_bank")
          .select("id,text");

        if (error) throw error;
        if (!data || data.length === 0) {
          throw new Error("Keine Fragen in question_bank gefunden.");
        }

        const idx = today % data.length;
        const q = data[idx] as Q;
        if (!cancelled) setQuestion(q);
      } catch (e: any) {
        if (!cancelled) setErr(e.message ?? "Fehler beim Laden der Frage.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadQuestion();
    return () => {
      cancelled = true;
    };
  }, [today]);

  // 2) pair_id des aktuellen Users laden (aus profiles)
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function loadPair() {
      try {
        const { data, error } = await supabase
          .from("profiles")
          // Achtung: In deinem Schema heißt der Primärschlüssel der profiles-Tabelle id = auth.uid()
          .select("pair_id")
          .eq("id", user.id)
          .single();

        if (error) throw error;
        if (!cancelled) setPairId(data?.pair_id ?? null);
      } catch (e: any) {
        if (!cancelled) setErr("Konnte pair_id nicht laden. Bitte /pair verbinden.");
      }
    }

    loadPair();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // 3) Antworten für diese Frage laden
  useEffect(() => {
    if (!pairId || !question) return;

    let cancelled = false;

    async function loadAnswers() {
      const { data, error } = await supabase
        .from("answers")
        .select("author_id, content, created_at")
        .eq("pair_id", pairId)
        .eq("question_id", question.id)
        .order("created_at", { ascending: true });

      if (!cancelled) {
        if (error) {
          setErr("Konnte Antworten nicht laden (RLS/Policy?).");
        } else {
          setAnswers((data ?? []) as A[]);
        }
      }
    }

    loadAnswers();
    return () => {
      cancelled = true;
    };
  }, [pairId, question]);

  async function handleSave() {
    if (!user) return;
    if (!pairId) {
      setErr("Kein Paar verbunden. Bitte auf /pair verbinden.");
      return;
    }
    if (!question) return;
    if (!myAnswer.trim()) return;

    setSaving(true);
    setErr(null);
    try {
      const { error } = await supabase.from("answers").insert([
        {
          pair_id: pairId,
          author_id: user.id,
          question_id: question.id,
          content: myAnswer.trim(),
        },
      ]);

      if (error) throw error;

      setMyAnswer("");
      // Antworten neu laden
      const { data } = await supabase
        .from("answers")
        .select("author_id, content, created_at")
        .eq("pair_id", pairId)
        .eq("question_id", question.id)
        .order("created_at", { ascending: true });
      setAnswers((data ?? []) as A[]);
    } catch (e: any) {
      setErr(e.message ?? "Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ padding: 24, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif" }}>
      <h1>Frage des Tages</h1>

      {loading && <p>Frage wird geladen…</p>}
      {err && <p style={{ color: "crimson" }}>{err}</p>}

      {!loading && !question && !err && <p>Keine Frage gefunden.</p>}

      {question && (
        <div
          style={{
            marginTop: 12,
            padding: "12px 16px",
            background: "#f6f7f9",
            borderRadius: 10,
            maxWidth: 640,
          }}
        >
          <p style={{ fontSize: 18, lineHeight: 1.5, margin: 0 }}>{question.text}</p>
        </div>
      )}

      {/* Hinweis, falls kein Paar verbunden ist */}
      {!pairId && (
        <p style={{ marginTop: 16 }}>
          Du bist noch mit keinem Paar verbunden. Gehe zu <a href="/pair">/pair</a> und verbinde euch.
        </p>
      )}

      {/* Antwortfeld */}
      {question && pairId && user && (
        <div style={{ marginTop: 20, maxWidth: 640 }}>
          <textarea
            value={myAnswer}
            onChange={(e) => setMyAnswer(e.target.value)}
            placeholder="Deine Antwort…"
            rows={4}
            style={{
              width: "100%",
              padding: 12,
              border: "1px solid #ccc",
              borderRadius: 8,
              resize: "vertical",
            }}
          />
          <div style={{ marginTop: 8 }}>
            <button
              onClick={handleSave}
              disabled={saving || !myAnswer.trim()}
              style={{
                padding: "8px 14px",
                borderRadius: 8,
                border: "none",
                background: saving ? "#9aa" : "#111827",
                color: "white",
                cursor: saving ? "default" : "pointer",
              }}
            >
              {saving ? "Speichern…" : "Antwort speichern"}
            </button>
          </div>
        </div>
      )}

      {/* Antwortenliste */}
      {answers.length > 0 && (
        <div style={{ marginTop: 24, maxWidth: 640 }}>
          <h3 style={{ marginBottom: 8 }}>Eure Antworten</h3>
          <ul style={{ paddingLeft: 18, margin: 0 }}>
            {answers.map((a, i) => (
              <li key={i} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 14, color: "#555" }}>
                  {a.author_id === user?.id ? "Du" : "Partner/in"} ·{" "}
                  {new Date(a.created_at).toLocaleString()}
                </div>
                <div style={{ whiteSpace: "pre-wrap" }}>{a.content}</div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

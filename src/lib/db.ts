import { supabase } from "./supabaseClient";

export type Pair = { id: string; code: string };

export async function ensureProfile(email: string, user_id: string) {
  await supabase.from("profiles").upsert({ user_id, email });
}

export async function getMyPair(): Promise<Pair | null> {
  const { data: u } = await supabase.auth.getUser();
  const uid = u?.user?.id;
  if (!uid) return null;

  const { data, error } = await supabase
    .from("pair_members")
    .select("pairs(id, code)")
    .eq("user_id", uid)
    .limit(1)
    .maybeSingle();

  if (error && (error as any).code !== "PGRST116") throw error;
  const pair = (data as any)?.pairs as Pair | undefined;
  return pair ?? null;
}

export async function createPair(code: string, user_id: string) {
  const { data: pair, error } = await supabase
    .from("pairs")
    .insert({ code, created_by: user_id })
    .select()
    .single();
  if (error) throw error;

  const { error: e2 } = await supabase
    .from("pair_members")
    .insert({ pair_id: pair.id, user_id });
  if (e2) throw e2;

  return pair as Pair;
}

export async function joinPairByCode(code: string, user_id: string) {
  const { data: pair, error } = await supabase
    .from("pairs")
    .select("id, code")
    .eq("code", code)
    .single();
  if (error || !pair) throw error ?? new Error("Code nicht gefunden");

  const { error: e2 } = await supabase
    .from("pair_members")
    .insert({ pair_id: pair.id, user_id })
    .select()
    .single();
  if (e2) throw e2;

  return pair as Pair;
}

export async function listQuestions(pair_id: string) {
  const { data, error } = await supabase
    .from("questions")
    .select("*")
    .eq("pair_id", pair_id)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function addQuestion(pair_id: string, text: string, author_id: string) {
  const { error } = await supabase
    .from("questions")
    .insert({ pair_id, text, author_id });
  if (error) throw error;
}

export async function upsertAnswer(pair_id: string, question_id: string, author_id: string, content: string) {
  const { error } = await supabase
    .from("answers")
    .upsert({ pair_id, question_id, author_id, content });
  if (error) throw error;
}

export async function getAnswers(pair_id: string, question_id: string) {
  const { data, error } = await supabase
    .from("answers")
    .select("author_id, content, created_at")
    .eq("pair_id", pair_id)
    .eq("question_id", question_id)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

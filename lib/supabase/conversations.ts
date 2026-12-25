
import { createClient } from "./client";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ChatSession = {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
};

export async function getConversations() {
  const supabase = createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;
  if (!authData.user) throw new Error("Utilizador não autenticado.");

  const { data, error } = await supabase
    .from("conversations")
    .select("id, title, messages, updated_at")
    .eq("user_id", authData.user.id)
    .order("updated_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    messages: item.messages as ChatMessage[],
    updatedAt: new Date(item.updated_at).getTime(),
  }));
}

export async function saveConversation(chat: ChatSession) {
  const supabase = createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;
  if (!authData.user) throw new Error("Utilizador não autenticado.");

  const { error } = await supabase
    .from("conversations")
    .upsert(
      {
        id: chat.id,
        user_id: authData.user.id,
        title: chat.title,
        messages: chat.messages,
        updated_at: new Date(chat.updatedAt).toISOString(),
      },
      { onConflict: "id" }
    );

  if (error) throw error;
}

export async function deleteConversation(id: string) {
  const supabase = createClient();

  const { error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", id);

  if (error) throw error;
}

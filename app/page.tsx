
"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUp,
  BrainCircuit,
  Plus,
  Sparkles,
  MessageSquare,
  Trash2,
  Menu,
  X,
} from "lucide-react";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatSession = {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [memory, setMemory] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const activeChat = chats.find((chat) => chat.id === activeChatId);
  const messages = activeChat?.messages ?? [];

  useEffect(() => {
    try {
      const saved = localStorage.getItem("nizadspace-chats");

      if (saved) {
        const data = JSON.parse(saved);
        if (Array.isArray(data)) setChats(data);
      }

      const savedMemory = localStorage.getItem("nizadspace-memory");
      if (savedMemory) setMemory(savedMemory);
    } catch {
      console.error("Não foi possível carregar os dados.");
    }

    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) {
      localStorage.setItem("nizadspace-chats", JSON.stringify(chats));
      localStorage.setItem("nizadspace-memory", memory);
    }
  }, [chats, memory, ready]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  function newChat() {
    setActiveChatId(null);
    setPrompt("");
    setError("");
    setShowHistory(false);
    inputRef.current?.focus();
  }

  function openChat(id: string) {
    setActiveChatId(id);
    setPrompt("");
    setError("");
    setShowHistory(false);
  }

  function deleteChat(id: string) {
    setChats((current) => current.filter((chat) => chat.id !== id));

    if (activeChatId === id) {
      setActiveChatId(null);
    }
  }

  async function updateAutomaticMemory(conversation: ChatMessage[]) {
    try {
      const currentMemory =
        localStorage.getItem("nizadspace-memory") || "";

      const response = await fetch("/api/memory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: conversation.slice(-10),
          memory: currentMemory,
        }),
      });

      if (!response.ok) return;

      const data = await response.json();

      if (typeof data.memory !== "string") return;

      localStorage.setItem("nizadspace-memory", data.memory);
      setMemory(data.memory);
    } catch {
      // Uma falha na memória não deve interromper a conversa.
      console.error("Não foi possível atualizar a memória automática.");
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const message = prompt.trim();
    if (!message || loading) return;

    const chatId = activeChatId || Date.now().toString();
    const existingChat = chats.find((chat) => chat.id === chatId);

    const updatedMessages: ChatMessage[] = [
      ...(existingChat?.messages ?? []),
      { role: "user", content: message },
    ];

    const updatedChat: ChatSession = {
      id: chatId,
      title: existingChat?.title ?? message.slice(0, 38),
      messages: updatedMessages,
      updatedAt: Date.now(),
    };

    setChats((current) => {
      const exists = current.some((chat) => chat.id === chatId);

      if (exists) {
        return current.map((chat) =>
          chat.id === chatId ? updatedChat : chat
        );
      }

      return [updatedChat, ...current];
    });

    setActiveChatId(chatId);
    setPrompt("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: updatedMessages.slice(-10),
          memory: localStorage.getItem("nizadspace-memory") || "",
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(
          data.error || "Não foi possível obter uma resposta."
        );
      }

      if (!response.body) {
        throw new Error("O servidor não iniciou a transmissão.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";
      let streamedReply = "";

      function addStreamedText(chunk: string) {
        streamedReply += chunk;

        setChats((current) =>
          current.map((chat) => {
            if (chat.id !== chatId) return chat;

            const chatMessages = [...chat.messages];
            const lastMessage = chatMessages[chatMessages.length - 1];

            if (lastMessage?.role === "assistant") {
              chatMessages[chatMessages.length - 1] = {
                role: "assistant",
                content: streamedReply,
              };
            } else {
              chatMessages.push({
                role: "assistant",
                content: streamedReply,
              });
            }

            return {
              ...chat,
              messages: chatMessages,
              updatedAt: Date.now(),
            };
          })
        );
      }

      function processLine(line: string) {
        const trimmed = line.trim();

        if (!trimmed.startsWith("data:")) return;

        const payload = trimmed.slice(5).trim();

        if (!payload || payload === "[DONE]") return;

        const data = JSON.parse(payload);

        if (data.error?.message) {
          throw new Error(data.error.message);
        }

        const chunk = data.choices?.[0]?.delta?.content;

        if (typeof chunk === "string" && chunk.length > 0) {
          addStreamedText(chunk);
        }
      }

      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          processLine(line);
        }
      }

      buffer += decoder.decode();

      if (buffer.trim()) {
        processLine(buffer);
      }

      if (!streamedReply) {
        throw new Error(
          "A inteligência artificial não devolveu uma resposta."
        );
      }

      // Atualiza a memória em segundo plano, sem atrasar a resposta.
      const completedConversation: ChatMessage[] = [
        ...updatedMessages,
        {
          role: "assistant",
          content: streamedReply,
        },
      ];

      void updateAutomaticMemory(completedConversation);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocorreu um erro. Tenta novamente."
      );
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  return (
    <main className="app-shell">
      <header className="chat-header">
        <button
          className="history-toggle"
          onClick={() => setShowHistory(!showHistory)}
          aria-label="Abrir histórico"
        >
          {showHistory ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div className="brand">
          <BrainCircuit size={23} />
          <span>
            NIZADSPACE <strong>AI</strong>
          </span>
        </div>

        <button className="new-chat" onClick={newChat}>
          <Plus size={17} />
          <span>Nova conversa</span>
        </button>
      </header>

      <div className="app-layout">
        <aside className={`sidebar ${showHistory ? "mobile-open" : ""}`}>
          <div className="sidebar-heading">
            <span>Histórico</span>
            <span className="history-count">{chats.length}</span>
          </div>

          <button className="sidebar-new-chat" onClick={newChat}>
            <Plus size={17} />
            Nova conversa
          </button>

          <div className="history-list">
            {chats.length === 0 ? (
              <p className="empty-history">
                As tuas conversas aparecerão aqui.
              </p>
            ) : (
              chats.map((chat) => (
                <div
                  key={chat.id}
                  className={`history-item ${
                    activeChatId === chat.id ? "selected" : ""
                  }`}
                >
                  <button
                    className="history-open"
                    onClick={() => openChat(chat.id)}
                  >
                    <MessageSquare size={15} />
                    <span>{chat.title}</span>
                  </button>

                  <button
                    className="delete-chat"
                    onClick={() => deleteChat(chat.id)}
                    aria-label="Apagar conversa"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        <section className="chat-area">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-icon">
                <Sparkles size={25} />
              </div>

              <h1>Como posso ajudar?</h1>

              <p>
                Sou Nadir Ibraimo. Estou aqui para conversar,
                aprender e transformar as tuas ideias.
              </p>

              <div
                style={{
                  width: "100%",
                  maxWidth: "500px",
                  marginTop: "24px",
                  textAlign: "left",
                }}
              >
                <label
                  style={{
                    display: "block",
                    marginBottom: "8px",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  Memória do Nadir
                </label>

                <textarea
                  value={memory}
                  onChange={(e) => setMemory(e.target.value)}
                  placeholder="Escreve informações importantes que o Nadir deve recordar..."
                  rows={4}
                  style={{
                    width: "100%",
                    padding: "12px",
                    border: "1px solid #ddd",
                    borderRadius: "12px",
                    resize: "vertical",
                    font: "inherit",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />

                <button
                  type="button"
                  onClick={() => setMemory("")}
                  style={{
                    marginTop: "8px",
                    padding: "7px 12px",
                    border: "1px solid #ddd",
                    borderRadius: "8px",
                    background: "white",
                    cursor: "pointer",
                  }}
                >
                  Apagar memória
                </button>
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((item, index) => (
                <div
                  key={index}
                  className={`message-row ${item.role}`}
                >
                  {item.role === "assistant" && (
                    <div className="assistant-avatar">
                      <BrainCircuit size={17} />
                    </div>
                  )}

                  <div className="message-content">
                    {item.role === "assistant" && (
                      <span className="message-name">
                        Nadir Ibraimo
                      </span>
                    )}

                    <div className="message-text markdown-content">
                      {item.role === "assistant" ? (
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {item.content}
                        </ReactMarkdown>
                      ) : (
                        item.content
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {loading &&
                messages[messages.length - 1]?.role !== "assistant" && (
                  <div className="message-row assistant">
                    <div className="assistant-avatar">
                      <BrainCircuit size={17} />
                    </div>

                    <div className="typing">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                )}

              <div ref={bottomRef} />
            </div>
          )}
        </section>
      </div>

      <footer className="composer-area">
        {error && <div className="error-message">{error}</div>}

        <form className="composer" onSubmit={handleSubmit}>
          <textarea
            ref={inputRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Envia uma mensagem..."
            rows={1}
            aria-label="Escreve a tua mensagem"
          />

          <button
            className="send-button"
            type="submit"
            disabled={loading || !prompt.trim()}
            aria-label="Enviar mensagem"
          >
            <ArrowUp size={19} />
          </button>
        </form>

        <p className="disclaimer">
          Nadir Ibraimo pode cometer erros. Verifica informações importantes.
        </p>
      </footer>
    </main>
  );
}

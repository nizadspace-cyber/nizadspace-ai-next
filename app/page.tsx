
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

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const activeChat = chats.find((chat) => chat.id === activeChatId);
  const messages = activeChat?.messages ?? [];

  useEffect(() => {
    try {
      const saved = localStorage.getItem("nizadspace-chats");

      if (saved) {
        const data = JSON.parse(saved);
        if (Array.isArray(data)) {
          setChats(data);
        }
      }
    } catch {
      console.error("Não foi possível carregar o histórico.");
    }

    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) {
      localStorage.setItem("nizadspace-chats", JSON.stringify(chats));
    }
  }, [chats, ready]);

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
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Não foi possível obter uma resposta."
        );
      }

      setChats((current) =>
        current.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  {
                    role: "assistant",
                    content: data.reply || "Não recebi uma resposta.",
                  },
                ],
                updatedAt: Date.now(),
              }
            : chat
        )
      );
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

              {loading && (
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

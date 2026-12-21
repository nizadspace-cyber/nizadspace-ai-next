
"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUp,
  BrainCircuit,
  Plus,
  MessageSquare,
  Trash2,
  Menu,
  X,
  Home,
  History,
  UserRound,
  Settings,
  Pencil,
  Save,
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

type Tab = "home" | "history" | "profile";

export default function HomePage() {
  const [prompt, setPrompt] = useState("");
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [memory, setMemory] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("home");
  const [profileName, setProfileName] = useState("Utilizador");
  const [editingProfile, setEditingProfile] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const activeChat = chats.find((chat) => chat.id === activeChatId);
  const messages = activeChat?.messages ?? [];

  function resizeComposer() {
    const textarea = inputRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    const maxHeight = window.innerHeight * 0.4;
    textarea.style.height = `${Math.min(textarea.scrollHeight, maxHeight)}px`;
    textarea.style.overflowY =
      textarea.scrollHeight > maxHeight ? "auto" : "hidden";
  }

  function resetComposer() {
    if (!inputRef.current) return;
    inputRef.current.style.height = "25px";
    inputRef.current.style.overflowY = "hidden";
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem("nizadspace-chats");
      if (saved) {
        const data = JSON.parse(saved);
        if (Array.isArray(data)) setChats(data);
      }

      const savedMemory = localStorage.getItem("nizadspace-memory");
      if (savedMemory) setMemory(savedMemory);

      setProfileName(
        localStorage.getItem("nizadspace-profile-name") || "Utilizador"
      );
    } catch {
      console.error("Não foi possível carregar os dados.");
    }

    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem("nizadspace-chats", JSON.stringify(chats));
    localStorage.setItem("nizadspace-memory", memory);
  }, [chats, memory, ready]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  function newChat() {
    setActiveTab("home");
    setActiveChatId(null);
    setPrompt("");
    resetComposer();
    setError("");
    setShowHistory(false);
    inputRef.current?.focus();
  }

  function goHome() {
    setActiveTab("home");
    setShowHistory(false);
  }

  function openHistory() {
    setActiveTab("history");
    setShowHistory(false);
  }

  function openProfile() {
    setActiveTab("profile");
    setShowHistory(false);
    setError("");
  }

  function openChat(id: string) {
    setActiveTab("home");
    setActiveChatId(id);
    setPrompt("");
    resetComposer();
    setError("");
    setShowHistory(false);
  }

  function deleteChat(id: string) {
    setChats((current) => current.filter((chat) => chat.id !== id));
    if (activeChatId === id) setActiveChatId(null);
  }

  function saveProfile() {
    const cleanName = profileName.trim() || "Utilizador";
    setProfileName(cleanName);
    localStorage.setItem("nizadspace-profile-name", cleanName);
    setEditingProfile(false);
  }

  async function updateAutomaticMemory(conversation: ChatMessage[]) {
    try {
      const currentMemory =
        localStorage.getItem("nizadspace-memory") || "";

      const response = await fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
      return exists
        ? current.map((chat) =>
            chat.id === chatId ? updatedChat : chat
          )
        : [updatedChat, ...current];
    });

    setActiveChatId(chatId);
    setActiveTab("home");
    setPrompt("");
    resetComposer();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
        if (data.error?.message) throw new Error(data.error.message);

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

        for (const line of lines) processLine(line);
      }

      buffer += decoder.decode();
      if (buffer.trim()) processLine(buffer);

      if (!streamedReply) {
        throw new Error(
          "A inteligência artificial não devolveu uma resposta."
        );
      }

      await updateAutomaticMemory([
        ...updatedMessages,
        { role: "assistant", content: streamedReply },
      ]);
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

  function historyItems() {
    if (chats.length === 0) {
      return (
        <p className="empty-history">
          Ainda não tens conversas guardadas.
        </p>
      );
    }

    return chats.map((chat) => (
      <div className="desktop-history-item" key={chat.id}>
        <button
          className="desktop-history-open"
          onClick={() => openChat(chat.id)}
        >
          <MessageSquare size={17} />
          <span>{chat.title}</span>
        </button>

        <button
          className="desktop-history-delete"
          onClick={() => deleteChat(chat.id)}
          aria-label="Apagar conversa"
        >
          <Trash2 size={16} />
        </button>
      </div>
    ));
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

        <div className="header-spacer" />
      </header>

      <div className="app-layout">
        <aside className={`sidebar ${showHistory ? "mobile-open" : ""}`}>
          <nav className="desktop-nav">
            <button
              className={activeTab === "home" ? "selected" : ""}
              onClick={goHome}
            >
              <Home size={19} />
              <span>Início</span>
            </button>

            <button
              className={activeTab === "history" ? "selected" : ""}
              onClick={openHistory}
            >
              <History size={19} />
              <span>Histórico</span>
            </button>

            <button onClick={newChat}>
              <Plus size={19} />
              <span>New</span>
            </button>

            <button
              className={activeTab === "profile" ? "selected" : ""}
              onClick={openProfile}
            >
              <UserRound size={19} />
              <span>Perfil</span>
            </button>
          </nav>

          <div className="sidebar-heading">
            <span>Conversas recentes</span>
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
          {activeTab === "history" ? (
            <div className="desktop-history-page">
              <h1>Histórico</h1>
              <p>As tuas conversas anteriores.</p>
              <div className="desktop-history-list">
                {historyItems()}
              </div>
            </div>
          ) : activeTab === "profile" ? (
            <div className="profile-page">
              <div className="profile-heading">
                <h1>O teu perfil</h1>
                <p>Gere as tuas informações e preferências.</p>
              </div>

              <div className="profile-card">
                <div className="profile-initial">
                  {profileName.charAt(0).toUpperCase()}
                </div>

                {editingProfile ? (
                  <div className="profile-edit">
                    <label htmlFor="profile-name">Nome</label>
                    <input
                      id="profile-name"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      placeholder="Escreve o teu nome"
                    />
                    <button
                      className="profile-save"
                      onClick={saveProfile}
                    >
                      <Save size={16} />
                      Guardar alterações
                    </button>
                  </div>
                ) : (
                  <>
                    <h2>{profileName}</h2>
                    <p className="profile-subtitle">
                      Conta NIZADSPACE AI
                    </p>
                    <button
                      className="profile-edit-button"
                      onClick={() => setEditingProfile(true)}
                    >
                      <Pencil size={15} />
                      Editar perfil
                    </button>
                  </>
                )}
              </div>

              <div className="profile-settings">
                <h3>
                  <Settings size={18} /> Configurações
                </h3>

                <div className="settings-row">
                  <div>
                    <strong>Preferências da aplicação</strong>
                    <span>
                      Interface escura e experiência de utilização.
                    </span>
                  </div>
                  <span className="settings-status">Escuro</span>
                </div>

                <div className="settings-row">
                  <div>
                    <strong>Memória inteligente</strong>
                    <span>Contexto guardado neste dispositivo.</span>
                  </div>
                  <span className="settings-status">
                    {memory ? "Ativa" : "Disponível"}
                  </span>
                </div>

                <div className="settings-row">
                  <div>
                    <strong>Conversas guardadas</strong>
                    <span>Histórico disponível neste dispositivo.</span>
                  </div>
                  <span className="settings-status">{chats.length}</span>
                </div>
              </div>

              <p className="profile-note">
                As informações deste perfil são guardadas neste dispositivo.
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="welcome">
              <img
                src="/file_000000002c5c8211a6594170869d3d5f.png"
                alt="Robô NIZADSPACE AI"
                className="welcome-robot"
              />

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

      {activeTab === "home" && (
        <footer className="composer-area">
          {error && <div className="error-message">{error}</div>}

          <form className="composer" onSubmit={handleSubmit}>
            <textarea
              ref={inputRef}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                resizeComposer();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Envia uma mensagem..."
              rows={1}
              aria-label="Escreve a tua mensagem"
              style={{
                overflowY: "hidden",
                minHeight: "25px",
                maxHeight: "40dvh",
              }}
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
      )}

      <nav className="bottom-nav">
        <button
          className={activeTab === "home" ? "active" : ""}
          onClick={goHome}
        >
          <Home size={21} />
          <span>Início</span>
        </button>

        <button
          className={activeTab === "history" || showHistory ? "active" : ""}
          onClick={() => {
            setActiveTab("home");
            setShowHistory(!showHistory);
          }}
        >
          <History size={21} />
          <span>Histórico</span>
        </button>

        <button onClick={newChat}>
          <Plus size={22} />
          <span>New</span>
        </button>

        <button
          className={activeTab === "profile" ? "active" : ""}
          onClick={openProfile}
        >
          <UserRound size={21} />
          <span>Perfil</span>
    
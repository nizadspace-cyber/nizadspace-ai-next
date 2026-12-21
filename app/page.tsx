
"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUp,
  BrainCircuit,
  Plus,
  Sparkles,
} from "lucide-react";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const message = prompt.trim();
    if (!message || loading) return;

    const updatedMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: message },
    ];

    setMessages(updatedMessages);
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

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: data.reply || "Não recebi uma resposta.",
        },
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

  function newChat() {
    setMessages([]);
    setError("");
    setPrompt("");
    inputRef.current?.focus();
  }

  return (
    <main className="app-shell">
      <header className="chat-header">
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

      <footer className="composer-area">
        {error && (
          <div className="error-message">{error}</div>
        )}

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

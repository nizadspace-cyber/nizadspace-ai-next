
"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowUp,
  BrainCircuit,
  Sparkles,
  Code2,
  Image,
  BookOpen,
  MessageSquare,
  Zap,
  Shield,
} from "lucide-react";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const features = [
  {
    icon: MessageSquare,
    title: "Conversar com IA",
    description: "Obtém respostas e explora novas ideias.",
  },
  {
    icon: Code2,
    title: "Programação",
    description: "Desenvolve projetos e aprende a programar.",
  },
  {
    icon: Image,
    title: "Criatividade",
    description: "Transforma ideias em novos conceitos.",
  },
  {
    icon: BookOpen,
    title: "Aprendizagem",
    description: "Expande os teus conhecimentos.",
  },
  {
    icon: Zap,
    title: "Produtividade",
    description: "Organiza tarefas e poupa tempo.",
  },
  {
    icon: Shield,
    title: "Segurança",
    description: "Uma experiência pensada para proteger os utilizadores.",
  },
];

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
          messages: updatedMessages.slice(-20),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Não foi possível obter uma resposta."
        );
      }

      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: data.reply,
      };

      setMessages((current) => [
        ...current,
        assistantMessage,
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocorreu um erro. Tenta novamente."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="main">
      <header className="header">
        <div className="logo">
          <BrainCircuit size={29} />
          <span>
            NIZADSPACE <b>AI</b>
          </span>
        </div>

        <button
          className="login"
          onClick={() => alert("Autenticação em preparação.")}
        >
          Entrar
        </button>
      </header>

      <section className="hero">
        <div className="tag">
          <Sparkles size={15} />
          O FUTURO DA INTELIGÊNCIA
        </div>

        <h1>
          O teu espaço.
          <span>Inteligência sem limites.</span>
        </h1>

        <p>
          Aprende, cria, descobre e transforma as tuas ideias.
          Bem-vindo a uma nova experiência de inteligência artificial.
        </p>

        <form className="chat" onSubmit={handleSubmit}>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Pergunta qualquer coisa ao NIZADSPACE AI..."
            aria-label="Escreve a tua pergunta"
          />

          <button
            type="submit"
            aria-label="Enviar pergunta"
            disabled={loading}
          >
            {loading ? "..." : <ArrowUp size={22} />}
          </button>
        </form>

        {messages.length > 0 && (
          <div style={{ marginTop: "25px", textAlign: "left" }}>
            {messages.map((item, index) => (
              <div
                key={index}
                style={{
                  marginBottom: "15px",
                  padding: "18px",
                  borderRadius: "14px",
                  background:
                    item.role === "assistant"
                      ? "rgba(130, 70, 255, 0.12)"
                      : "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(160, 100, 255, 0.3)",
                  color: "#ffffff",
                  lineHeight: "1.7",
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                }}
              >
                <strong
                  style={{
                    color:
                      item.role === "assistant"
                        ? "#c5a2ff"
                        : "#ffffff",
                  }}
                >
                  {item.role === "assistant"
                    ? "NADIR IBRAIMO"
                    : "TU"}
                </strong>

                <p style={{ marginTop: "10px" }}>
                  {item.content}
                </p>
              </div>
            ))}
          </div>
        )}

        {loading && (
          <p style={{ marginTop: "15px" }}>
            Nadir Ibraimo está a preparar a resposta...
          </p>
        )}

        {error && (
          <div
            style={{
              marginTop: "20px",
              padding: "15px",
              borderRadius: "12px",
              background: "rgba(255, 0, 70, 0.12)",
              color: "#ff8da8",
              textAlign: "left",
            }}
          >
            {error}
          </div>
        )}

        <small>✦ A tua próxima grande ideia começa aqui.</small>
      </section>

      <section className="features">
        <h2>Explora o poder da IA</h2>

        <div className="cards">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <article key={feature.title}>
                <Icon />
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      <footer>
        © 2026 NIZADSPACE AI. Todos os direitos reservados.
      </footer>
    </main>
  );
}

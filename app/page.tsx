"use client";

import { useState } from "react";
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

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!prompt.trim()) return;

    alert("O motor de inteligência artificial será ligado numa próxima etapa.");
  }

  return (
    <main className="main">
      <header className="header">
        <div className="logo">
          <BrainCircuit size={29} />
          <span>NIZADSPACE <b>AI</b></span>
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

          <button type="submit" aria-label="Enviar pergunta">
            <ArrowUp size={22} />
          </button>
        </form>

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
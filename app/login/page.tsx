
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const supabase = createClient();

      if (mode === "register") {
        if (!name.trim()) {
          throw new Error("Escreve o teu nome.");
        }

        if (password.length < 6) {
          throw new Error("A palavra-passe deve ter pelo menos 6 caracteres.");
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim(),
            },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        if (error) throw error;

        if (data.session) {
          router.replace("/");
          router.refresh();
          return;
        }

        setMessage(
          "Conta criada! Verifica o teu email e confirma o endereço para entrar."
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        router.replace("/");
        router.refresh();
        return;
      }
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
    <main style={{
      minHeight: "100dvh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
      background: "#080812",
      color: "#fff",
    }}>
      <section style={{
        width: "100%",
        maxWidth: "420px",
        padding: "32px 24px",
        border: "1px solid #29243e",
        borderRadius: "20px",
        background: "#11101d",
        boxShadow: "0 20px 70px #0008",
      }}>
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <div style={{
            fontSize: "27px",
            fontWeight: 800,
            letterSpacing: "1px",
          }}>
            NIZADSPACE <span style={{ color: "#a78bfa" }}>AI</span>
          </div>

          <p style={{ color: "#aaa4bb", marginTop: "10px" }}>
            O teu espaço de inteligência.
          </p>
        </div>

        <div style={{
          display: "flex",
          gap: "8px",
          padding: "5px",
          borderRadius: "12px",
          background: "#080812",
          marginBottom: "24px",
        }}>
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
              setMessage("");
            }}
            style={{
              flex: 1,
              padding: "12px",
              border: 0,
              borderRadius: "9px",
              color: "#fff",
              background: mode === "login" ? "#713bea" : "transparent",
              cursor: "pointer",
            }}
          >
            Entrar
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
              setMessage("");
            }}
            style={{
              flex: 1,
              padding: "12px",
              border: 0,
              borderRadius: "9px",
              color: "#fff",
              background: mode === "register" ? "#713bea" : "transparent",
              cursor: "pointer",
            }}
          >
            Criar conta
          </button>
        </div>

        <h1 style={{ fontSize: "23px", marginBottom: "8px" }}>
          {mode === "login" ? "Bem-vindo de volta" : "Cria a tua conta"}
        </h1>

        <p style={{ color: "#aaa4bb", fontSize: "14px", marginBottom: "22px" }}>
          {mode === "login"
            ? "Entra para continuares as tuas conversas."
            : "Junta-te ao NIZADSPACE AI."}
        </p>

        <form onSubmit={handleSubmit}>
          {mode === "register" && (
            <label style={{ display: "block", marginBottom: "16px" }}>
              <span style={{ display: "block", marginBottom: "8px" }}>
                Nome
              </span>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="O teu nome"
                autoComplete="name"
                required
                style={inputStyle}
              />
            </label>
          )}

          <label style={{ display: "block", marginBottom: "16px" }}>
            <span style={{ display: "block", marginBottom: "8px" }}>
              Email
            </span>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="nome@email.com"
              autoComplete="email"
              required
              style={inputStyle}
            />
          </label>

          <label style={{ display: "block", marginBottom: "20px" }}>
            <span style={{ display: "block", marginBottom: "8px" }}>
              Palavra-passe
            </span>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="A tua palavra-passe"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              minLength={6}
              required
              style={inputStyle}
            />
          </label>

          {error && (
            <p style={{ color: "#ff7777", fontSize: "14px", marginBottom: "14px" }}>
              {error}
            </p>
          )}

          {message && (
            <p style={{ color: "#86efac", fontSize: "14px", marginBottom: "14px" }}>
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "15px",
              border: 0,
              borderRadius: "11px",
              background: loading ? "#51416f" : "#713bea",
              color: "#fff",
              fontSize: "16px",
              fontWeight: 700,
              cursor: loading ? "wait" : "pointer",
            }}
          >
            {loading
              ? "Aguarda..."
              : mode === "login"
                ? "Entrar na minha conta"
                : "Criar conta"}
          </button>
        </form>

        <p style={{
          color: "#777185",
          textAlign: "center",
          fontSize: "12px",
          marginTop: "24px",
        }}>
          NIZADSPACE AI · A tua inteligência, o teu espaço.
        </p>
      </section>
    </main>
  );
}

const inputStyle = {
  width: "100%",
  padding: "14px",
  border: "1px solid #39334c",
  borderRadius: "10px",
  background: "#090914",
  color: "#fff",
  outline: "none",
  fontSize: "15px",
  boxSizing: "border-box" as const,
};

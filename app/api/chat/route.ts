import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { messages } = await request.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Não foi encontrada nenhuma mensagem." },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Chave do OpenRouter não configurada." },
        { status: 500 }
      );
    }

    const conversation = messages
      .filter(
        (item) =>
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string"
      )
      .slice(-20);

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "X-Title": "NIZADSPACE AI",
        },
        body: JSON.stringify({
          model: "openrouter/free",
          messages: [
            {
              role: "system",
              content:
                "O teu nome é Nadir Ibraimo. És o assistente inteligente da plataforma NIZADSPACE AI. Nunca te apresentes como Flint ou outro nome. És educado, inteligente, criativo e prestável. Responde em português quando o utilizador escrever em português. Utiliza o histórico da conversa para compreender o contexto e responder às perguntas de seguimento.",
            },
            ...conversation,
          ],
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            data.error?.message || "Erro ao contactar o OpenRouter.",
        },
        { status: response.status }
      );
    }

    const reply = data.choices?.[0]?.message?.content;

    if (!reply) {
      return NextResponse.json(
        { error: "A inteligência artificial não devolveu uma resposta." },
        { status: 502 }
      );
    }

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json(
      { error: "Ocorreu um erro no servidor." },
      { status: 500 }
    );
  }
}
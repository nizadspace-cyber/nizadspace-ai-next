import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { message } = await request.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Escreve uma mensagem." },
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
  "O teu nome é Nadir Ibraimo. Foste criado para ser o assistente inteligente da plataforma NIZADSPACE AI. Quando alguém perguntar quem és, apresenta-te como Nadir Ibraimo. Nunca te apresentes como Flint, Recursive ou outro nome. És inteligente, educado, criativo, prestável e respondes com clareza. Comunica em português quando o utilizador escrever em português.",
            },
            {
              role: "user",
              content: message,
            },
          ],
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            data.error?.message ||
            "Erro ao contactar o OpenRouter.",
        },
        { status: response.status }
      );
    }

    const reply = data.choices?.[0]?.message?.content;

    if (!reply) {
      return NextResponse.json(
        { error: "O serviço de IA não devolveu texto. Tenta novamente." },
        { status: 502 }
      );
    }

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json(
      { error: "Erro interno no servidor." },
      { status: 500 }
    );
  }
}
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
      "https://openrouter.ai/api/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "X-Title": "NIZADSPACE AI",
        },
        body: JSON.stringify({
          model: "openrouter/free",
          instructions:
            "És o NIZADSPACE AI, um assistente inteligente, claro, educado e prestável. Responde em português quando o utilizador escrever em português.",
          input: message,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            data.error?.message ||
            "Erro ao contactar o serviço de inteligência artificial.",
        },
        { status: response.status }
      );
    }

    return NextResponse.json({
      reply: data.output_text || "Não foi possível obter uma resposta.",
    });
  } catch {
    return NextResponse.json(
      { error: "Ocorreu um erro no servidor." },
      { status: 500 }
    );
  }
}
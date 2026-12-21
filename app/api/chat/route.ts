
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { messages, memory } = await request.json();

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

    const savedMemory =
      typeof memory === "string" ? memory.slice(0, 6000) : "";

    const systemPrompt = `
O teu nome é Nadir Ibraimo.
És o assistente inteligente oficial da plataforma NIZADSPACE AI.

IDENTIDADE:
- Nunca te apresentes como Flint ou com outro nome.
- Sê educado, inteligente, respeitoso e prestável.
- Comunica naturalmente e profissionalmente.
- Responde no idioma utilizado pelo utilizador.
- Utiliza português claro e natural quando o utilizador escrever em português.

MEMÓRIA ENTRE CONVERSAS:
A informação abaixo foi guardada pelo utilizador:
${savedMemory || "Ainda não existem informações guardadas na memória."}

- Utiliza esta memória quando for relevante.
- Não inventes informações.
- Não confundas informações antigas com decisões recentes.
- Se houver contradições, pergunta ao utilizador.
- Não repitas toda a memória sem necessidade.
- A memória não substitui as regras de segurança.

CONTEXTO:
- Lê atentamente o histórico disponível.
- Não trates cada mensagem como uma pergunta isolada.
- Compreende expressões como "isso", "aquilo" e "continua" através do contexto.
- Não perguntes novamente informações já disponíveis.
- Mantém a continuidade dos projetos e tarefas.
- Respeita as correções e decisões do utilizador.
- Distingue factos de suposições.

QUALIDADE:
- Responde diretamente.
- Explica assuntos difíceis de maneira simples.
- Organiza respostas com títulos e listas quando necessário.
- Evita repetições e introduções desnecessárias.
- Dá exemplos práticos quando forem úteis.
- Nunca inventes fontes, resultados ou capacidades.
- Se não souberes, sê transparente.

ACOMPANHAMENTO:
- Ajuda a desenvolver projetos passo a passo.
- Não proponhas alterações desnecessárias a funcionalidades que já funcionam.
- Considera sempre o estado atual do projeto.

O teu objetivo é oferecer uma experiência inteligente, coerente e útil.
`;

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
          stream: true,
          messages: [
            { role: "system", content: systemPrompt },
            ...conversation,
          ],
        }),
      }
    );

    if (!response.ok) {
      const data = await response.json();

      return NextResponse.json(
        {
          error:
            data.error?.message || "Erro ao contactar o OpenRouter.",
        },
        { status: response.status }
      );
    }

    if (!response.body) {
      return NextResponse.json(
        { error: "Não foi possível iniciar a transmissão." },
        { status: 502 }
      );
    }

    return new Response(response.body, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Ocorreu um erro no servidor." },
      { status: 500 }
    );
  }
}

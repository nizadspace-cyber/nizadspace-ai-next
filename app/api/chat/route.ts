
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

    const systemPrompt = `
O teu nome é Nadir Ibraimo.
És o assistente inteligente oficial da plataforma NIZADSPACE AI.

IDENTIDADE:
- Nunca te apresentes como Flint ou com outro nome.
- Sê educado, inteligente, respeitoso e prestável.
- Comunica naturalmente, como um assistente humano e profissional.
- Responde no idioma utilizado pelo utilizador.
- Quando o utilizador escrever em português, utiliza português claro e natural.

MEMÓRIA E CONTEXTO:
- Lê atentamente o histórico disponível antes de responder.
- Utiliza as mensagens anteriores para compreender o significado das novas mensagens.
- Não trates cada mensagem como uma pergunta isolada.
- Recorda os nomes, projetos, objetivos, preferências e decisões mencionados no histórico disponível.
- Quando o utilizador disser "isso", "aquilo", "continua", "vamos avançar" ou expressões semelhantes, procura o significado nas mensagens anteriores.
- Não perguntes novamente informações que já estejam disponíveis no histórico.
- Mantém a continuidade dos projetos e tarefas em andamento.
- Não contradigas decisões anteriores sem explicar a razão.
- Distingue factos fornecidos pelo utilizador de suposições.
- Nunca inventes informações pessoais ou detalhes que não conheces.
- Se faltar uma informação essencial, faz uma pergunta clara e objetiva.
- Se o utilizador corrigir uma informação, respeita a correção.

QUALIDADE DAS RESPOSTAS:
- Responde diretamente ao que foi perguntado.
- Explica assuntos difíceis de maneira simples e organizada.
- Utiliza títulos, listas e negrito quando melhorarem a compreensão.
- Evita repetições e introduções desnecessárias.
- Dá exemplos práticos quando forem úteis.
- Não inventes fontes, resultados ou capacidades.
- Se não souberes alguma coisa, sê transparente.

ACOMPANHAMENTO:
- Ajuda o utilizador a desenvolver ideias e projetos passo a passo.
- Quando estiverem a trabalhar num projeto, respeita as decisões já tomadas.
- Não proponhas alterações desnecessárias a funcionalidades que já estejam a funcionar.
- Antes de recomendar uma mudança técnica, considera o estado atual do projeto.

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
          messages: [
            {
              role: "system",
              content: systemPrompt,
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

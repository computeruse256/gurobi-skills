import { NextRequest, NextResponse } from "next/server";

const CEREBRAS_API_KEY = process.env.CEREBRAS_API_KEY || "";
const CEREBRAS_API_URL = "https://api.cerebras.ai/v1/chat/completions";
const MODEL = "llama-3.1-8b";

interface AgentTask {
  name: string;
  role: string;
  systemPrompt: string;
  userPrompt: string;
}

async function callCerebras(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const response = await fetch(CEREBRAS_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${CEREBRAS_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      max_tokens: 1024,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Cerebras API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "No response generated.";
}

function buildParallelTasks(userMessage: string): AgentTask[] {
  return [
    {
      name: "Research Analyst",
      role: "research",
      systemPrompt: `You are a Research Analyst AI agent. Your job is to analyze the topic provided and identify key trends, data points, and insights. Be concise and data-driven. Provide your analysis in 2-3 focused paragraphs. The current year is 2025.`,
      userPrompt: `Conduct research analysis on: "${userMessage}". Identify key trends, market dynamics, and important data points.`,
    },
    {
      name: "Competitor Analyst",
      role: "competitor",
      systemPrompt: `You are a Competitor Analysis AI agent. Your job is to analyze the competitive landscape related to the topic. Identify key players, their strategies, strengths and weaknesses. Be concise. Provide your analysis in 2-3 focused paragraphs. The current year is 2025.`,
      userPrompt: `Analyze the competitive landscape for: "${userMessage}". Identify key competitors, their strategies, and market positioning.`,
    },
    {
      name: "Creative Strategist",
      role: "creative",
      systemPrompt: `You are a Creative Strategist AI agent. Your job is to brainstorm innovative ideas and strategies based on the topic. Think outside the box and provide actionable recommendations. Be concise. Provide your ideas in 2-3 focused paragraphs. The current year is 2025.`,
      userPrompt: `Generate creative strategies and ideas for: "${userMessage}". Provide innovative, actionable recommendations.`,
    },
  ];
}

export async function POST(request: NextRequest) {
  try {
    const { message, mode } = await request.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    if (!CEREBRAS_API_KEY) {
      return NextResponse.json(
        { error: "CEREBRAS_API_KEY is not configured" },
        { status: 500 }
      );
    }

    if (mode === "parallel") {
      // Parallel execution: run multiple agent tasks concurrently (like crewai parallel patterns)
      const tasks = buildParallelTasks(message);
      const startTime = Date.now();

      // Execute all tasks in parallel using Promise.all (equivalent to asyncio.gather)
      const results = await Promise.all(
        tasks.map(async (task) => {
          const taskStart = Date.now();
          try {
            const result = await callCerebras(task.systemPrompt, task.userPrompt);
            return {
              agent: task.name,
              role: task.role,
              result,
              duration: Date.now() - taskStart,
              status: "completed" as const,
            };
          } catch (error) {
            return {
              agent: task.name,
              role: task.role,
              result: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
              duration: Date.now() - taskStart,
              status: "failed" as const,
            };
          }
        })
      );

      const totalDuration = Date.now() - startTime;

      // Combine results (like the combine_results step in crewai flows)
      const combinedPrompt = results
        .filter((r) => r.status === "completed")
        .map((r) => `[${r.agent}]: ${r.result}`)
        .join("\n\n");

      const synthesis = await callCerebras(
        `You are a Synthesis AI agent. You receive analyses from multiple parallel agents (Research Analyst, Competitor Analyst, Creative Strategist). Your job is to combine their insights into a single, coherent, well-structured response. Use clear sections and be comprehensive yet concise. Address the user directly.`,
        `The user asked: "${message}"\n\nHere are the parallel agent results:\n\n${combinedPrompt}\n\nSynthesize these into a unified, actionable response.`
      );

      return NextResponse.json({
        mode: "parallel",
        parallelResults: results,
        synthesis,
        totalDuration,
        taskCount: tasks.length,
      });
    } else {
      // Simple single-agent chat
      const result = await callCerebras(
        `You are Zenith, a helpful AI assistant. You are knowledgeable, precise, and concise. You respond in a professional yet approachable tone. The current year is 2025.`,
        message
      );

      return NextResponse.json({
        mode: "simple",
        result,
      });
    }
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "An unexpected error occurred",
      },
      { status: 500 }
    );
  }
}

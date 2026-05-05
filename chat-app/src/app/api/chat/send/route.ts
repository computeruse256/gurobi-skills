import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const { sessionId, userId, message } = await req.json();

    if (!sessionId || !userId || !message) {
      return NextResponse.json(
        { error: "sessionId, userId, and message are required" },
        { status: 400 }
      );
    }

    // Verify user is active in queue
    const queueEntry = await sql`
      SELECT * FROM chat_queue WHERE user_id = ${userId} AND status = 'active'
    `;

    if (queueEntry.length === 0) {
      return NextResponse.json(
        { error: "You are not the active user. Please wait in queue." },
        { status: 403 }
      );
    }

    // Save user message
    await sql`
      INSERT INTO messages (session_id, role, content)
      VALUES (${sessionId}, 'user', ${message})
    `;

    // Get all messages for context
    const allMessages = await sql`
      SELECT role, content FROM messages
      WHERE session_id = ${sessionId}
      ORDER BY created_at ASC
    `;

    const formattedMessages = allMessages.map((m) => ({
      role: m.role as string,
      content: m.content as string,
    }));

    // Call Cerebras directly
    const res = await fetch("https://api.cerebras.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.CEREBRAS_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama3.1-8b",
        messages: formattedMessages,
        max_tokens: 1024,
        temperature: 0.7,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { error: `Cerebras API error: ${res.status} - ${errText}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const assistantContent = data.choices[0].message.content;

    // Save assistant message
    await sql`
      INSERT INTO messages (session_id, role, content)
      VALUES (${sessionId}, 'assistant', ${assistantContent})
    `;

    return NextResponse.json({
      role: "assistant",
      content: assistantContent,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

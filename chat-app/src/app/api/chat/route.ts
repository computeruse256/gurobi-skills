import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";
import { inngest } from "@/lib/inngest/client";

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
      role: m.role,
      content: m.content,
    }));

    // Send to Inngest for background processing
    await inngest.send({
      name: "chat/message.sent",
      data: {
        sessionId,
        userId,
        messages: formattedMessages,
      },
    });

    return NextResponse.json({ success: true, queued: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Get messages for a session
export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("sessionId");

  if (!sessionId) {
    return NextResponse.json(
      { error: "sessionId required" },
      { status: 400 }
    );
  }

  try {
    const messages = await sql`
      SELECT role, content, created_at FROM messages
      WHERE session_id = ${sessionId}
      ORDER BY created_at ASC
    `;

    return NextResponse.json({ messages });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

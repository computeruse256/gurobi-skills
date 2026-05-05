import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";
import { inngest } from "@/lib/inngest/client";

export async function POST(req: NextRequest) {
  try {
    const { sessionId, userId } = await req.json();

    if (!sessionId || !userId) {
      return NextResponse.json(
        { error: "sessionId and userId required" },
        { status: 400 }
      );
    }

    // Verify user owns this session
    const session = await sql`
      SELECT * FROM chat_sessions
      WHERE id = ${sessionId} AND user_id = ${userId} AND status = 'active'
    `;

    if (session.length === 0) {
      return NextResponse.json(
        { error: "Session not found or not active" },
        { status: 404 }
      );
    }

    // Send completion event to Inngest
    await inngest.send({
      name: "chat/session.complete",
      data: { sessionId, userId },
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

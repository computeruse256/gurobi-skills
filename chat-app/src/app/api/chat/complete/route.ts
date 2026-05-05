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

    // PRIMARY PATH: Do the critical work directly in the API route
    // Mark session as completed
    await sql`
      UPDATE chat_sessions
      SET status = 'completed', completed_at = NOW()
      WHERE id = ${sessionId}
    `;

    // Remove user from queue
    await sql`
      DELETE FROM chat_queue WHERE user_id = ${userId}
    `;

    // Promote next user in queue
    const nextUsers = await sql`
      SELECT user_id FROM chat_queue
      WHERE status = 'waiting'
      ORDER BY position ASC
      LIMIT 1
    `;

    if (nextUsers.length > 0) {
      await sql`
        UPDATE chat_queue
        SET status = 'active'
        WHERE user_id = ${nextUsers[0].user_id}
      `;
    }

    // SECONDARY PATH: Also fire to Inngest for any additional background processing
    // This is fire-and-forget; if Inngest isn't synced, the critical work above already happened
    try {
      await inngest.send({
        name: "chat/session.complete",
        data: { sessionId, userId },
      });
    } catch (inngestError) {
      // Log but don't fail - the critical DB work is already done
      console.warn("Inngest send failed (non-critical):", inngestError);
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

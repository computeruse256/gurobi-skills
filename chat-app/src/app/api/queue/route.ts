import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";

// Join queue or check queue status
export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json();

    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    // Check if user is already in queue
    const existing = await sql`
      SELECT * FROM chat_queue WHERE user_id = ${userId}
    `;

    if (existing.length > 0) {
      return NextResponse.json({
        status: existing[0].status,
        position: existing[0].position,
      });
    }

    // Check if there's any active user
    const activeUsers = await sql`
      SELECT * FROM chat_queue WHERE status = 'active'
    `;

    const maxPos = await sql`
      SELECT COALESCE(MAX(position), 0) as max_pos FROM chat_queue
    `;

    const newPosition = (maxPos[0].max_pos as number) + 1;
    const newStatus = activeUsers.length === 0 ? "active" : "waiting";

    await sql`
      INSERT INTO chat_queue (user_id, position, status)
      VALUES (${userId}, ${newPosition}, ${newStatus})
    `;

    // If active, create a session
    let sessionId = null;
    if (newStatus === "active") {
      const { v4: uuidv4 } = await import("uuid");
      sessionId = uuidv4();
      await sql`
        INSERT INTO chat_sessions (id, user_id, status)
        VALUES (${sessionId}, ${userId}, 'active')
      `;
    }

    return NextResponse.json({
      status: newStatus,
      position: newPosition,
      sessionId,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Check queue status
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId");

  if (!userId) {
    return NextResponse.json({ error: "userId required" }, { status: 400 });
  }

  try {
    const queueEntry = await sql`
      SELECT * FROM chat_queue WHERE user_id = ${userId}
    `;

    if (queueEntry.length === 0) {
      return NextResponse.json({ status: "not_in_queue" });
    }

    // Get active session if user is active
    let sessionId = null;
    if (queueEntry[0].status === "active") {
      const sessions = await sql`
        SELECT id FROM chat_sessions
        WHERE user_id = ${userId} AND status = 'active'
        ORDER BY created_at DESC LIMIT 1
      `;
      if (sessions.length > 0) {
        sessionId = sessions[0].id;
      } else {
        // Create session if active but no session exists
        const { v4: uuidv4 } = await import("uuid");
        sessionId = uuidv4();
        await sql`
          INSERT INTO chat_sessions (id, user_id, status)
          VALUES (${sessionId}, ${userId}, 'active')
        `;
      }
    }

    // Count how many are ahead
    const ahead = await sql`
      SELECT COUNT(*) as count FROM chat_queue
      WHERE position < ${queueEntry[0].position} AND status = 'waiting'
    `;

    return NextResponse.json({
      status: queueEntry[0].status,
      position: queueEntry[0].position,
      ahead: ahead[0].count,
      sessionId,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

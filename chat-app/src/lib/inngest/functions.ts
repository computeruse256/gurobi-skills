import { inngest } from "./client";
import sql from "../db";

// Background function: process chat completion via Cerebras
export const processChatCompletion = inngest.createFunction(
  { id: "process-chat-completion" },
  { event: "chat/message.sent" },
  async ({ event, step }) => {
    const { sessionId, messageId, messages } = event.data;

    const completion = await step.run("call-cerebras", async () => {
      const res = await fetch("https://api.cerebras.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.CEREBRAS_API_KEY}`,
        },
        body: JSON.stringify({
          model: "llama3.1-8b",
          messages,
          max_tokens: 1024,
          temperature: 0.7,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Cerebras API error: ${res.status} - ${errText}`);
      }

      const data = await res.json();
      return data.choices[0].message.content;
    });

    await step.run("save-response", async () => {
      await sql`
        INSERT INTO messages (session_id, role, content)
        VALUES (${sessionId}, 'assistant', ${completion})
      `;
    });

    return { completion };
  }
);

// Background function: manage session completion and queue advancement
export const completeSession = inngest.createFunction(
  { id: "complete-session" },
  { event: "chat/session.complete" },
  async ({ event, step }) => {
    const { sessionId, userId } = event.data;

    await step.run("mark-session-complete", async () => {
      await sql`
        UPDATE chat_sessions
        SET status = 'completed', completed_at = NOW()
        WHERE id = ${sessionId}
      `;
      await sql`
        DELETE FROM chat_queue WHERE user_id = ${userId}
      `;
    });

    await step.run("advance-queue", async () => {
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
    });

    return { completed: true };
  }
);

export const functions = [processChatCompletion, completeSession];

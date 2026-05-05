"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

type AppState = "init" | "joining" | "waiting" | "active" | "completed";

export default function Home() {
  const [state, setState] = useState<AppState>("init");
  const [userId, setUserId] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queuePosition, setQueuePosition] = useState(0);
  const [dbReady, setDbReady] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatRef = useRef<NodeJS.Timeout | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Init DB on load
  useEffect(() => {
    fetch("/api/init", { method: "POST" })
      .then((r) => r.json())
      .then(() => setDbReady(true))
      .catch(() => setDbReady(true)); // tables might already exist
  }, []);

  const pollQueueStatus = useCallback(() => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    pollingRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/queue?userId=${userId}`);
        const data = await res.json();
        if (data.status === "active" && data.sessionId) {
          setSessionId(data.sessionId);
          setState("active");
          if (pollingRef.current) clearInterval(pollingRef.current);
        } else if (data.status === "waiting") {
          setQueuePosition(data.ahead || 0);
        }
      } catch {
        // ignore polling errors
      }
    }, 3000);
  }, [userId]);

  // Heartbeat: keep-alive signal every 10s while active
  useEffect(() => {
    if (state === "active" && userId) {
      // Send initial heartbeat immediately
      fetch("/api/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      }).catch(() => {});

      heartbeatRef.current = setInterval(() => {
        fetch("/api/heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        }).catch(() => {});
      }, 10000);
    }

    return () => {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    };
  }, [state, userId]);

  // beforeunload: try to complete session when user closes tab/browser
  useEffect(() => {
    const handleUnload = () => {
      if (state === "active" && sessionId && userId) {
        // Use sendBeacon with Blob for proper content-type on page unload
        const blob = new Blob(
          [JSON.stringify({ sessionId, userId })],
          { type: "application/json" }
        );
        navigator.sendBeacon("/api/chat/complete", blob);
      }
    };

    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, [state, sessionId, userId]);

  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  const joinQueue = async () => {
    if (!userId.trim()) return;
    setState("joining");
    setError(null);

    try {
      const res = await fetch("/api/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: userId.trim() }),
      });
      const data = await res.json();

      if (data.error) {
        setError(data.error);
        setState("init");
        return;
      }

      if (data.status === "active") {
        setSessionId(data.sessionId);
        setState("active");
      } else {
        setQueuePosition(data.position);
        setState("waiting");
        pollQueueStatus();
      }
    } catch {
      setError("Failed to join queue");
      setState("init");
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || !sessionId || loading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/chat/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          userId,
          message: userMessage,
        }),
      });

      const data = await res.json();

      if (data.error) {
        setError(data.error);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.content },
        ]);
      }
    } catch {
      setError("Failed to send message");
    } finally {
      setLoading(false);
    }
  };

  const completeSession = async () => {
    if (!sessionId) return;

    try {
      await fetch("/api/chat/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, userId }),
      });
      setState("completed");
    } catch {
      setError("Failed to complete session");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!dbReady) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: "#F2F0EB" }}
      >
        <div className="mono text-sm text-gray-500 animate-pulse">
          INITIALIZING SYSTEM...
        </div>
      </div>
    );
  }

  // Landing / Join screen
  if (state === "init" || state === "joining") {
    return (
      <section
        className="min-h-screen flex flex-col"
        style={{ backgroundColor: "#F2F0EB", color: "#1C1C1B" }}
      >
        <header className="w-full max-w-4xl mx-auto px-8 py-8 flex justify-between items-center border-b border-black/10">
          <div className="serif text-2xl font-semibold tracking-tighter">
            ZENITH.
          </div>
          <div className="mono text-[10px] border border-black px-5 py-2">
            SYSTEM_READY
          </div>
        </header>

        <main className="flex-grow flex flex-col items-center justify-center px-8 py-20 text-center max-w-4xl mx-auto">
          <div className="animate-entry">
            <div className="mono text-[11px] mb-6 text-[#C9A690] font-bold uppercase tracking-widest">
              ◆ Cerebras LLM Interface
            </div>

            <h1 className="serif text-7xl md:text-8xl leading-[0.85] mb-8 font-light">
              Think at
              <br />
              <span className="italic text-[#2A382E]">speed</span>.
            </h1>

            <p className="text-lg md:text-xl max-w-xl mx-auto mb-10 text-gray-600 font-light leading-relaxed">
              Powered by Cerebras Llama 3.1 8B. Enter your identifier to begin
              a conversation session. One user at a time -- queued for
              precision.
            </p>

            <div className="flex flex-col items-center gap-4 mb-16">
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && joinQueue()}
                placeholder="Enter your user ID..."
                className="mono text-sm bg-transparent border border-black/20 px-6 py-4 w-full max-w-sm text-center focus:outline-none focus:border-black transition-colors"
                style={{ backgroundColor: "transparent" }}
                disabled={state === "joining"}
              />
              <button
                onClick={joinQueue}
                disabled={state === "joining" || !userId.trim()}
                className="bg-[#1C1C1B] text-[#F2F0EB] px-8 py-4 mono text-xs hover:opacity-90 transition-opacity disabled:opacity-40"
              >
                {state === "joining" ? "CONNECTING..." : "INITIALIZE SESSION"}
              </button>
            </div>

            {error && (
              <div className="mono text-[11px] text-red-700 mt-4">{error}</div>
            )}
          </div>

          <div className="w-full max-w-md animate-entry" style={{ animationDelay: "0.4s" }}>
            <div
              className="text-left"
              style={{
                background: "#F2F0EB",
                padding: "2rem",
                border: "1px solid rgba(0,0,0,0.1)",
                boxShadow: "0 30px 60px -12px rgba(0,0,0,0.15)",
              }}
            >
              <div className="flex justify-between border-b-2 border-dashed border-gray-300 pb-4 mb-6">
                <div className="mono text-[10px] text-gray-500">
                  STATUS: READY
                </div>
                <div className="mono text-[10px] bg-[#D4E157] px-2 py-0.5">
                  ONLINE
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between mono text-[11px]">
                  <span>Model</span>
                  <span className="font-bold">Llama 3.1 8B</span>
                </div>
                <div className="flex justify-between mono text-[11px]">
                  <span>Provider</span>
                  <span>Cerebras</span>
                </div>
                <div className="flex justify-between mono text-[11px] bg-[#D4E157]/30 p-1 -mx-1">
                  <span>Queue System</span>
                  <span className="font-bold">INNGEST</span>
                </div>
                <div className="flex justify-between mono text-[11px]">
                  <span>Storage</span>
                  <span className="text-green-800">PostgreSQL (Neon)</span>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-gray-100 flex justify-center">
                <div className="mono text-[9px] text-gray-400 tracking-tighter">
                  SEQUENTIAL ACCESS -- FIFO QUEUE PROTOCOL
                </div>
              </div>
            </div>
          </div>
        </main>
      </section>
    );
  }

  // Waiting in queue
  if (state === "waiting") {
    return (
      <section
        className="min-h-screen flex flex-col"
        style={{ backgroundColor: "#F2F0EB", color: "#1C1C1B" }}
      >
        <header className="w-full max-w-4xl mx-auto px-8 py-8 flex justify-between items-center border-b border-black/10">
          <div className="serif text-2xl font-semibold tracking-tighter">
            ZENITH.
          </div>
          <div className="mono text-[10px] border border-[#C9A690] text-[#C9A690] px-5 py-2">
            QUEUED
          </div>
        </header>

        <main className="flex-grow flex flex-col items-center justify-center px-8 py-20 text-center">
          <div className="animate-entry">
            <div className="mono text-[11px] mb-6 text-[#C9A690] font-bold uppercase tracking-widest">
              ◆ Queue Position: {queuePosition}
            </div>

            <h1 className="serif text-5xl md:text-6xl leading-[0.85] mb-8 font-light">
              Please
              <br />
              <span className="italic text-[#2A382E]">wait</span>.
            </h1>

            <p className="text-lg max-w-md mx-auto mb-10 text-gray-600 font-light leading-relaxed">
              Another user is currently in session. You will be automatically
              connected when they finish.
            </p>

            <div className="flex gap-2 justify-center">
              <div
                className="w-2 h-2 bg-[#C9A690] rounded-full typing-dot"
              ></div>
              <div
                className="w-2 h-2 bg-[#C9A690] rounded-full typing-dot"
              ></div>
              <div
                className="w-2 h-2 bg-[#C9A690] rounded-full typing-dot"
              ></div>
            </div>

            <div className="mono text-[10px] text-gray-400 mt-8">
              USER: {userId} -- Polling every 3s
            </div>
          </div>
        </main>
      </section>
    );
  }

  // Completed
  if (state === "completed") {
    return (
      <section
        className="min-h-screen flex flex-col"
        style={{ backgroundColor: "#F2F0EB", color: "#1C1C1B" }}
      >
        <header className="w-full max-w-4xl mx-auto px-8 py-8 flex justify-between items-center border-b border-black/10">
          <div className="serif text-2xl font-semibold tracking-tighter">
            ZENITH.
          </div>
          <div className="mono text-[10px] bg-[#D4E157] px-5 py-2">
            COMPLETE
          </div>
        </header>

        <main className="flex-grow flex flex-col items-center justify-center px-8 py-20 text-center">
          <div className="animate-entry">
            <h1 className="serif text-5xl md:text-6xl leading-[0.85] mb-8 font-light">
              Session
              <br />
              <span className="italic text-[#2A382E]">complete</span>.
            </h1>

            <p className="text-lg max-w-md mx-auto mb-10 text-gray-600 font-light leading-relaxed">
              Your conversation has been saved. The next user in queue has been
              promoted.
            </p>

            <div className="mono text-[10px] text-gray-400">
              {messages.length} messages exchanged
            </div>
          </div>
        </main>
      </section>
    );
  }

  // Active chat
  return (
    <section
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "#F2F0EB", color: "#1C1C1B" }}
    >
      <header className="w-full max-w-4xl mx-auto px-8 py-4 flex justify-between items-center border-b border-black/10">
        <div className="serif text-2xl font-semibold tracking-tighter">
          ZENITH.
        </div>
        <div className="flex items-center gap-4">
          <div className="mono text-[10px] bg-[#D4E157] px-3 py-1">LIVE</div>
          <div className="mono text-[10px] text-gray-500">{userId}</div>
          <button
            onClick={completeSession}
            className="mono text-[10px] border border-red-400 text-red-600 px-4 py-1.5 hover:bg-red-600 hover:text-white transition-colors"
          >
            END SESSION
          </button>
        </div>
      </header>

      {/* Chat messages */}
      <main className="flex-grow overflow-hidden max-w-4xl w-full mx-auto flex flex-col">
        <div className="flex-grow overflow-y-auto px-8 py-6 chat-scroll">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center animate-entry">
              <div className="mono text-[11px] mb-4 text-[#C9A690] font-bold uppercase tracking-widest">
                ◆ Session Active
              </div>
              <h2 className="serif text-3xl font-light mb-4">
                Start your conversation
              </h2>
              <p className="text-sm text-gray-500 max-w-sm">
                Type a message below to begin chatting with Llama 3.1 8B via
                Cerebras inference.
              </p>
            </div>
          )}

          {messages.map((msg, i) => (
            <div
              key={i}
              className={`mb-6 animate-entry ${
                msg.role === "user" ? "flex justify-end" : "flex justify-start"
              }`}
            >
              <div
                className={`max-w-[75%] ${
                  msg.role === "user" ? "text-right" : "text-left"
                }`}
              >
                <div className="mono text-[9px] text-gray-400 mb-1 uppercase tracking-widest">
                  {msg.role === "user" ? userId : "ZENITH AI"}
                </div>
                <div
                  className={`inline-block px-5 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#1C1C1B] text-[#F2F0EB]"
                      : "border border-black/10"
                  }`}
                  style={{
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                  }}
                >
                  {msg.content}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="mb-6 flex justify-start animate-entry">
              <div>
                <div className="mono text-[9px] text-gray-400 mb-1 uppercase tracking-widest">
                  ZENITH AI
                </div>
                <div className="inline-block px-5 py-3 border border-black/10">
                  <div className="flex gap-1.5">
                    <div className="w-1.5 h-1.5 bg-[#C9A690] rounded-full typing-dot"></div>
                    <div className="w-1.5 h-1.5 bg-[#C9A690] rounded-full typing-dot"></div>
                    <div className="w-1.5 h-1.5 bg-[#C9A690] rounded-full typing-dot"></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {error && (
          <div className="px-8 py-2">
            <div className="mono text-[11px] text-red-700 bg-red-50 px-4 py-2 border border-red-200">
              {error}
            </div>
          </div>
        )}

        {/* Input area */}
        <div className="px-8 py-6 border-t border-black/10">
          <div className="flex gap-3 items-end">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message..."
              rows={1}
              className="flex-grow bg-transparent border border-black/15 px-5 py-3 text-sm focus:outline-none focus:border-black/40 transition-colors resize-none mono"
              style={{
                backgroundColor: "transparent",
                minHeight: "48px",
                maxHeight: "120px",
              }}
              disabled={loading}
            />
            <button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="bg-[#1C1C1B] text-[#F2F0EB] px-6 py-3 mono text-xs hover:opacity-90 transition-opacity disabled:opacity-30 shrink-0"
            >
              SEND
            </button>
          </div>
          <div className="mono text-[9px] text-gray-400 mt-2 text-center">
            SESSION: {sessionId?.slice(0, 8)}... — MODEL: LLAMA 3.1 8B —
            PROVIDER: CEREBRAS
          </div>
        </div>
      </main>
    </section>
  );
}

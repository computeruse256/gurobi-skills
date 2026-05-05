"use client";

import { useState, useRef, useEffect, FormEvent } from "react";

interface ParallelResult {
  agent: string;
  role: string;
  result: string;
  duration: number;
  status: "completed" | "failed";
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: "simple" | "parallel";
  parallelResults?: ParallelResult[];
  synthesis?: string;
  totalDuration?: number;
  taskCount?: number;
  timestamp: Date;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function getRoleIcon(role: string): string {
  switch (role) {
    case "research":
      return "\u25C6";
    case "competitor":
      return "\u25C7";
    case "creative":
      return "\u25CA";
    default:
      return "\u25CB";
  }
}

function getRoleColor(role: string): string {
  switch (role) {
    case "research":
      return "bg-[#D4E157]/30 border-[#D4E157]";
    case "competitor":
      return "bg-[#C9A690]/20 border-[#C9A690]";
    case "creative":
      return "bg-[#2A382E]/10 border-[#2A382E]/30";
    default:
      return "bg-gray-100 border-gray-300";
  }
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<"simple" | "parallel">("parallel");
  const [activeAgents, setActiveAgents] = useState<string[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    if (mode === "parallel") {
      setActiveAgents(["Research Analyst", "Competitor Analyst", "Creative Strategist"]);
    }

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage.content, mode }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to get response");
      }

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.mode === "parallel" ? data.synthesis : data.result,
        mode: data.mode,
        parallelResults: data.parallelResults,
        synthesis: data.synthesis,
        totalDuration: data.totalDuration,
        taskCount: data.taskCount,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: `Error: ${error instanceof Error ? error.message : "Something went wrong"}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setActiveAgents([]);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "#F2F0EB", color: "#1C1C1B" }}
    >
      {/* Header */}
      <header className="w-full max-w-4xl mx-auto px-8 py-6 flex justify-between items-center border-b border-black/10">
        <div className="serif text-2xl font-semibold tracking-tighter">
          ZENITH.
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 border border-black/10 p-1">
            <button
              onClick={() => setMode("simple")}
              className={`mono text-[10px] px-4 py-1.5 transition-colors duration-300 cursor-pointer ${
                mode === "simple"
                  ? "bg-[#1C1C1B] text-[#F2F0EB]"
                  : "hover:bg-black/5"
              }`}
            >
              SINGLE
            </button>
            <button
              onClick={() => setMode("parallel")}
              className={`mono text-[10px] px-4 py-1.5 transition-colors duration-300 cursor-pointer ${
                mode === "parallel"
                  ? "bg-[#1C1C1B] text-[#F2F0EB]"
                  : "hover:bg-black/5"
              }`}
            >
              PARALLEL
            </button>
          </div>
          <div className="mono text-[10px] border border-black px-4 py-2">
            SYSTEM_ACTIVE
          </div>
        </div>
      </header>

      {/* Chat area */}
      <main className="flex-grow flex flex-col max-w-4xl w-full mx-auto px-8">
        {messages.length === 0 ? (
          <WelcomeScreen mode={mode} />
        ) : (
          <div className="flex-grow overflow-y-auto chat-scroll py-8 space-y-6">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            {isLoading && <LoadingIndicator activeAgents={activeAgents} mode={mode} />}
            <div ref={chatEndRef} />
          </div>
        )}

        {/* Input area */}
        <div className="py-6 border-t border-black/10">
          <form onSubmit={handleSubmit} className="relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                mode === "parallel"
                  ? "Ask something... 3 agents will analyze in parallel"
                  : "Ask Zenith anything..."
              }
              rows={1}
              className="w-full resize-none border border-black/15 bg-white/50 px-6 py-4 pr-28 text-sm focus:outline-none focus:border-black/30 placeholder:text-gray-400 transition-colors"
              style={{ fontFamily: "'Inter', sans-serif" }}
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="absolute right-3 top-1/2 -translate-y-1/2 mono text-[10px] bg-[#1C1C1B] text-[#F2F0EB] px-5 py-2.5 hover:opacity-90 transition-opacity disabled:opacity-30 cursor-pointer"
            >
              {isLoading ? "RUNNING..." : "EXECUTE"}
            </button>
          </form>
          <div className="flex justify-between mt-3">
            <div className="mono text-[9px] text-gray-400">
              {mode === "parallel"
                ? "PARALLEL MODE -- 3 AGENTS CONCURRENT"
                : "SINGLE AGENT MODE"}
            </div>
            <div className="mono text-[9px] text-gray-400">
              CEREBRAS LLAMA-3.1-8B -- ENCRYPTED
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function WelcomeScreen({ mode }: { mode: string }) {
  return (
    <div className="flex-grow flex flex-col items-center justify-center py-20 text-center animate-entry">
      <div className="mono text-[11px] mb-6 text-[#C9A690] font-bold uppercase tracking-widest">
        {"\u25C6"} Parallel AI Orchestration
      </div>

      <h1 className="serif text-6xl md:text-7xl leading-[0.85] mb-8 font-light">
        Intelligence is
        <br />
        <span className="italic text-[#2A382E]">parallel</span>.
      </h1>

      <p className="text-lg max-w-xl mx-auto mb-10 text-gray-500 font-light leading-relaxed">
        Zenith deploys multiple AI agents concurrently to analyze your queries
        from different angles. Research, competition, and creative strategy --
        all executing in parallel.
      </p>

      <div className="w-full max-w-md">
        <div
          className="p-8 border border-black/10"
          style={{
            background: "#F2F0EB",
            boxShadow: "0 30px 60px -12px rgba(0,0,0,0.1)",
          }}
        >
          <div className="flex justify-between border-b-2 border-dashed border-gray-300 pb-4 mb-6">
            <div className="mono text-[10px] text-gray-500">
              AGENT PROTOCOL: {mode === "parallel" ? "MULTI" : "SINGLE"}
            </div>
            <div className="mono text-[10px] bg-[#D4E157] px-2 py-0.5">
              READY
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between mono text-[11px]">
              <span>{"\u25C6"} Research Analyst</span>
              <span className="text-green-800">ONLINE</span>
            </div>
            <div className="flex justify-between mono text-[11px]">
              <span>{"\u25C7"} Competitor Analyst</span>
              <span className="text-green-800">ONLINE</span>
            </div>
            <div className="flex justify-between mono text-[11px]">
              <span>{"\u25CA"} Creative Strategist</span>
              <span className="text-green-800">ONLINE</span>
            </div>
            <div className="flex justify-between mono text-[11px] bg-[#D4E157]/30 p-1 -mx-1">
              <span>Execution Mode</span>
              <span className="font-bold">
                {mode === "parallel" ? "CONCURRENT" : "SEQUENTIAL"}
              </span>
            </div>
            <div className="flex justify-between mono text-[11px]">
              <span>Model</span>
              <span className="font-bold">LLAMA-3.1-8B</span>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-gray-100 flex justify-center">
            <div className="mono text-[9px] text-gray-400 tracking-tighter">
              CEREBRAS INFERENCE -- PARALLEL AGENT MESH ACTIVE
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const [showDetails, setShowDetails] = useState(false);

  if (message.role === "user") {
    return (
      <div className="flex justify-end animate-message">
        <div className="max-w-[75%]">
          <div className="bg-[#1C1C1B] text-[#F2F0EB] px-6 py-4 text-sm leading-relaxed">
            {message.content}
          </div>
          <div className="mono text-[9px] text-gray-400 mt-1.5 text-right">
            {message.timestamp.toLocaleTimeString()}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start animate-message">
      <div className="max-w-[85%]">
        {/* Parallel results header */}
        {message.mode === "parallel" && message.parallelResults && (
          <div className="mb-3">
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="mono text-[10px] text-[#C9A690] hover:text-[#1C1C1B] transition-colors cursor-pointer flex items-center gap-2"
            >
              <span>{"\u25C6"}</span>
              <span>
                {message.taskCount} PARALLEL AGENTS
              </span>
              <span className="text-gray-400">
                -- {formatDuration(message.totalDuration || 0)} total
              </span>
              <span className="ml-1">{showDetails ? "\u25B2" : "\u25BC"}</span>
            </button>

            {showDetails && (
              <div className="mt-3 space-y-2">
                {message.parallelResults.map((result, i) => (
                  <div
                    key={i}
                    className={`border-l-2 p-4 text-xs ${getRoleColor(result.role)}`}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="mono text-[10px] font-bold">
                        {getRoleIcon(result.role)} {result.agent.toUpperCase()}
                      </span>
                      <span className="mono text-[9px] text-gray-500">
                        {formatDuration(result.duration)} --{" "}
                        {result.status === "completed" ? (
                          <span className="text-green-700">DONE</span>
                        ) : (
                          <span className="text-red-700">FAILED</span>
                        )}
                      </span>
                    </div>
                    <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {result.result}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Main response */}
        <div className="bg-white/60 border border-black/8 px-6 py-4 text-sm leading-relaxed">
          {message.mode === "parallel" && (
            <div className="mono text-[9px] text-[#C9A690] mb-3 pb-2 border-b border-black/5">
              SYNTHESIZED RESPONSE
            </div>
          )}
          <div className="whitespace-pre-wrap text-gray-800">
            {message.content}
          </div>
        </div>
        <div className="mono text-[9px] text-gray-400 mt-1.5">
          {message.timestamp.toLocaleTimeString()}
          {message.mode === "parallel" && message.totalDuration && (
            <span className="ml-2">
              -- {message.taskCount} agents, {formatDuration(message.totalDuration)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function LoadingIndicator({
  activeAgents,
  mode,
}: {
  activeAgents: string[];
  mode: string;
}) {
  return (
    <div className="flex justify-start animate-message">
      <div className="max-w-[75%]">
        {mode === "parallel" && activeAgents.length > 0 && (
          <div className="mb-3 space-y-1.5">
            {activeAgents.map((agent, i) => (
              <div
                key={i}
                className="flex items-center gap-2 mono text-[10px] text-gray-500"
              >
                <span className="flex gap-0.5">
                  <span className="typing-dot w-1.5 h-1.5 bg-[#C9A690] rounded-full inline-block" />
                  <span className="typing-dot w-1.5 h-1.5 bg-[#C9A690] rounded-full inline-block" />
                  <span className="typing-dot w-1.5 h-1.5 bg-[#C9A690] rounded-full inline-block" />
                </span>
                <span>{agent} executing...</span>
              </div>
            ))}
          </div>
        )}
        <div className="bg-white/60 border border-black/8 px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="typing-dot w-2 h-2 bg-[#1C1C1B] rounded-full inline-block" />
            <span className="typing-dot w-2 h-2 bg-[#1C1C1B] rounded-full inline-block" />
            <span className="typing-dot w-2 h-2 bg-[#1C1C1B] rounded-full inline-block" />
            <span className="mono text-[10px] text-gray-400 ml-2">
              {mode === "parallel"
                ? "SYNTHESIZING PARALLEL RESULTS..."
                : "PROCESSING..."}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

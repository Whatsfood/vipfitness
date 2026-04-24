"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LoaderCircle, SendHorizontal, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ChatMessage = {
  content: string;
  id: string;
  role: "assistant" | "user";
};

const initialMessages: ChatMessage[] = [
  {
    content:
      "Fala! Sou seu personal trainer virtual. Pode me perguntar sobre treinos, exercicios, dicas... to aqui pra ajudar! 💪",
    id: "assistant-initial",
    role: "assistant",
  },
];

export function ChatScreen() {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const streamTailRef = useRef("");
  const streamQueueRef = useRef<string[]>([]);
  const streamFinishedRef = useRef(false);
  const flushTimerRef = useRef<number | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  useEffect(() => {
    if (!textareaRef.current) {
      return;
    }

    textareaRef.current.style.height = "0px";
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
  }, [draft]);

  useEffect(() => {
    return () => {
      if (flushTimerRef.current) {
        window.clearInterval(flushTimerRef.current);
      }
    };
  }, []);

  function scheduleQueueFlush(targetMessageId: string) {
    if (flushTimerRef.current) {
      return;
    }

    flushTimerRef.current = window.setInterval(() => {
      const nextToken = streamQueueRef.current.shift();

      if (nextToken) {
        setMessages((currentMessages) =>
          currentMessages.map((message) =>
            message.id === targetMessageId
              ? {
                  ...message,
                  content: `${message.content}${nextToken}`,
                }
              : message
          )
        );

        return;
      }

      if (!streamFinishedRef.current) {
        return;
      }

      if (flushTimerRef.current) {
        window.clearInterval(flushTimerRef.current);
        flushTimerRef.current = null;
      }

      setIsStreaming(false);
    }, 28);
  }

  function queueChunk(chunk: string, flushAll = false) {
    const combined = `${streamTailRef.current}${chunk}`;

    if (!combined) {
      return;
    }

    if (flushAll) {
      streamQueueRef.current.push(...splitIntoWordTokens(combined));
      streamTailRef.current = "";
      return;
    }

    const tokens = combined.match(/\S+\s+/g) ?? [];
    const consumedLength = tokens.join("").length;

    if (tokens.length > 0) {
      streamQueueRef.current.push(...tokens);
    }

    streamTailRef.current = combined.slice(consumedLength);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const message = draft.trim();

    if (!message || isStreaming) {
      return;
    }

    const userMessage: ChatMessage = {
      content: message,
      id: createMessageId("user"),
      role: "user",
    };
    const assistantMessageId = createMessageId("assistant");

    setDraft("");
    setStreamError(null);
    setIsStreaming(true);
    streamTailRef.current = "";
    streamQueueRef.current = [];
    streamFinishedRef.current = false;

    const requestMessages = [...messages, userMessage];
    const nextMessages = [
      ...requestMessages,
      {
        content: "",
        id: assistantMessageId,
        role: "assistant" as const,
      },
    ];

    setMessages(nextMessages);
    scheduleQueueFlush(assistantMessageId);

    try {
      const response = await fetch("/api/chat", {
        body: JSON.stringify({
          messages: requestMessages.map(({ content, role }) => ({
            content,
            role,
          })),
        }),
        headers: {
          "Content-Type": "application/json",
        },
        method: "POST",
      });

      if (!response.ok) {
        const errorPayload = await response.json().catch(() => null);

        throw new Error(errorPayload?.error ?? "Nao foi possivel conversar com o FitAI agora.");
      }

      if (!response.body) {
        throw new Error("A resposta do chat veio sem streaming.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        queueChunk(decoder.decode(value, { stream: true }));
      }

      queueChunk(decoder.decode(), true);
      queueChunk("", true);
      streamFinishedRef.current = true;
    } catch (error) {
      streamFinishedRef.current = true;

      if (flushTimerRef.current && streamQueueRef.current.length === 0) {
        window.clearInterval(flushTimerRef.current);
        flushTimerRef.current = null;
      }

      setIsStreaming(false);
      setStreamError(error instanceof Error ? error.message : "Falha inesperada no chat.");
      setMessages((currentMessages) => {
        const assistantMessage = currentMessages.find((chatMessage) => chatMessage.id === assistantMessageId);

        if (assistantMessage?.content) {
          return currentMessages;
        }

        return currentMessages.filter((chatMessage) => chatMessage.id !== assistantMessageId);
      });
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <main className="h-[100dvh] overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(139,92,246,0.24),_transparent_22%),linear-gradient(180deg,_#050505_0%,_#0a0a0a_100%)] text-white">
      <div className="mx-auto flex h-full max-w-4xl flex-col">
        <header className="border-b border-white/10 px-4 py-4 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-2">
              <Badge className="border border-violet-400/20 bg-violet-500/10 text-violet-200 hover:bg-violet-500/10">
                <Sparkles className="mr-2 h-3.5 w-3.5" />
                FitAI Chat
              </Badge>
              <div>
                <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Converse com seu personal trainer IA</h1>
                <p className="text-sm leading-6 text-zinc-400">
                  Treinos, exercicios, variacoes e duvidas basicas de alimentacao em um chat rapido e pratico.
                </p>
              </div>
            </div>

            <Link
              className={cn(
                buttonVariants({ variant: "outline" }),
                "border-white/10 bg-white/[0.05] text-zinc-100 hover:bg-white/[0.1] hover:text-white"
              )}
              href="/dashboard"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Dashboard
            </Link>
          </div>
        </header>

        <section className="flex-1 overflow-y-auto px-4 py-5">
          <div className="space-y-4 pb-28">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[86%] rounded-[1.6rem] px-4 py-3 text-sm leading-7 shadow-[0_8px_30px_rgba(0,0,0,0.18)] sm:max-w-[78%]",
                    message.role === "user"
                      ? "rounded-br-md bg-[linear-gradient(135deg,#6d28d9_0%,#9333ea_55%,#4f46e5_100%)] text-white"
                      : "rounded-bl-md border border-white/10 bg-white/[0.06] text-zinc-100"
                  )}
                >
                  <p className="whitespace-pre-wrap break-words">{message.content}</p>
                </div>
              </div>
            ))}

            {isStreaming ? (
              <div className="flex justify-start">
                <div className="rounded-[1.6rem] rounded-bl-md border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-zinc-300">
                  <span className="inline-flex items-center gap-2">
                    <LoaderCircle className="h-4 w-4 animate-spin text-violet-200" />
                    FitAI esta digitando...
                  </span>
                </div>
              </div>
            ) : null}

            {streamError ? (
              <div className="flex justify-start">
                <div className="max-w-[86%] rounded-[1.6rem] rounded-bl-md border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm leading-7 text-rose-100 sm:max-w-[78%]">
                  {streamError}
                </div>
              </div>
            ) : null}

            <div ref={bottomRef} />
          </div>
        </section>

        <footer className="border-t border-white/10 bg-black/50 px-4 py-4 backdrop-blur-xl">
          <form className="flex items-end gap-3" onSubmit={handleSubmit}>
            <div className="flex-1 rounded-[1.75rem] border border-white/10 bg-white/[0.05] px-4 py-3 shadow-[0_1px_0_rgba(255,255,255,0.05)_inset]">
              <textarea
                className="max-h-40 min-h-[28px] w-full resize-none bg-transparent text-sm leading-6 text-white outline-none placeholder:text-zinc-500"
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Pergunte sobre seu treino, tecnica, variacoes, alimentacao basica..."
                ref={textareaRef}
                rows={1}
                value={draft}
              />
            </div>

            <button
              className={cn(
                "flex h-14 w-14 shrink-0 items-center justify-center rounded-[1.4rem] transition-all",
                isStreaming || !draft.trim()
                  ? "cursor-not-allowed border border-white/10 bg-white/[0.06] text-zinc-500"
                  : "bg-[linear-gradient(135deg,#6d28d9_0%,#9333ea_55%,#4f46e5_100%)] text-white hover:brightness-110"
              )}
              disabled={isStreaming || !draft.trim()}
              type="submit"
            >
              <SendHorizontal className="h-5 w-5" />
            </button>
          </form>
        </footer>
      </div>
    </main>
  );
}

function createMessageId(prefix: "assistant" | "user") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function splitIntoWordTokens(text: string) {
  return text.match(/\S+\s*|\n/g) ?? (text ? [text] : []);
}

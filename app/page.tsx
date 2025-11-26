"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";

const AvatarStage = dynamic(() => import("../components/AvatarStage"), { ssr: false });

type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

async function fetchReply(history: ChatMessage[]): Promise<string> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: history })
  });
  if (!res.ok) {
    return "I'm having trouble responding right now, but I'm here with you. Let's take a slow breath together.";
  }
  const data = (await res.json()) as { reply: string };
  return data.reply;
}

function speak(text: string, onStart?: () => void, onEnd?: () => void) {
  if (typeof window === "undefined") return;
  const synth = window.speechSynthesis;
  if (!synth) {
    onStart?.();
    onEnd?.();
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 0.95;
  utter.pitch = 1.0;
  utter.volume = 1.0;
  // Prefer a natural voice if available
  const voices = synth.getVoices();
  const preferred = voices.find(v => /(Samantha|Google UK English Female|Victoria|Serena|Jenny|Alloy|Nova)/i.test(v.name));
  if (preferred) utter.voice = preferred;
  utter.onstart = () => onStart?.();
  utter.onend = () => onEnd?.();
  synth.cancel();
  synth.speak(utter);
}

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi, I?m here with you. What?s on your mind? We can take it one step at a time."
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showAvatar, setShowAvatar] = useState(true);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  const canUseASR = typeof window !== "undefined" && ("webkitSpeechRecognition" in window || (window as any).SpeechRecognition);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!canUseASR) return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SpeechRecognition();
    rec.lang = "en-US";
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e: any) => {
      const text = e.results[0][0].transcript;
      setInput(text);
    };
    recognitionRef.current = rec;
  }, [canUseASR]);

  const onSend = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setShowAvatar(true);
    const next = [...messages, { role: "user", content: text } as ChatMessage];
    setMessages(next);
    setLoading(true);
    try {
      const reply = await fetchReply(next.slice(-12)); // cap history
      const finalMsgs = [...next, { role: "assistant", content: reply } as ChatMessage];
      setMessages(finalMsgs);
      speak(reply, () => setSpeaking(true), () => setSpeaking(false));
    } catch {
      const fallback =
        "Thank you for sharing that. I might be a bit overwhelmed, but I?m here with you. Would a brief grounding exercise help?";
      setMessages(prev => [...prev, { role: "assistant", content: fallback }]);
      speak(fallback, () => setSpeaking(true), () => setSpeaking(false));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <header className="header">
        <div className="logo">Companion</div>
        <div className="badge">Mental health friendly</div>
      </header>
      <main className="main">
        <section className="panel canvasWrap">
          {showAvatar && <AvatarStage speaking={speaking} emotion={loading ? "thinking" : "calm"} />}
        </section>
        <section className="panel chat">
          <div className="messages" ref={listRef}>
            {messages.map((m, i) => (
              <div key={i} className={`bubble ${m.role === "user" ? "user" : "bot"}`}>
                {m.content}
              </div>
            ))}
            {loading && <div className="muted">Companion is reflecting?</div>}
          </div>
          <div className="inputRow">
            <button
              className="iconBtn"
              onClick={() => {
                if (!canUseASR) return;
                if (recognitionRef.current) recognitionRef.current.start();
              }}
              title={canUseASR ? "Speak" : "Speech recognition not supported in this browser"}
            >
              ??
            </button>
            <input
              className="input"
              placeholder="Share what's on your mind?"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") onSend();
              }}
            />
            <button className="button" onClick={onSend} disabled={loading}>
              {loading ? "Thinking?" : "Send"}
            </button>
          </div>
        </section>
      </main>
      <footer className="footer">
        <span>Not a substitute for professional advice. If in crisis, seek local help.</span>
        <span className="muted">Web Speech + WebGL ? No account required</span>
      </footer>
    </div>
  );
}


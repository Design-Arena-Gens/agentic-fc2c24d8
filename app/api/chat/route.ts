import { NextRequest, NextResponse } from "next/server";

type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

const SYSTEM_PROMPT =
  "You are Companion, a warm, supportive mental health assistant. You are not a doctor. " +
  "Focus on empathy, validation, reflective listening, and gentle, practical coping strategies " +
  "(breathing, grounding, reframing, journaling). Avoid medical advice, diagnosis, or directives. " +
  "Keep responses concise (2-5 short paragraphs max) and invite the user to share more. " +
  "If user mentions crisis or self-harm intent, encourage contacting local emergency services or crisis hotlines immediately.";

async function callOpenAI(messages: ChatMessage[], apiKey: string): Promise<string> {
  const modelOrder = ["gpt-4o-mini", "gpt-4o", "gpt-3.5-turbo"];
  const body = {
    model: modelOrder[0],
    temperature: 0.7,
    messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages]
  };
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    throw new Error(`OpenAI error: ${res.status}`);
  }
  const data = await res.json();
  const text =
    data?.choices?.[0]?.message?.content ??
    "I'm here with you. Let's take a slow breath together.";
  return String(text);
}

function localCompanion(messages: ChatMessage[]): string {
  const last = messages.slice().reverse().find(m => m.role === "user")?.content || "";
  const openers = [
    "Thank you for sharing that. It sounds like a lot to carry.",
    "I hear you, and I?m here with you.",
    "That makes sense, given what you?re going through.",
    "It?s okay to feel this way. You?re not alone."
  ];
  const tools = [
    "Would a brief grounding exercise help? For the next 20 seconds, name 5 things you can see, 4 you can feel, 3 you can hear, 2 you can smell, and 1 you can taste.",
    "Let?s try a slow breath: inhale for 4, hold for 2, exhale for 6. Repeat that a few times.",
    "If it helps, you could jot down what you?re feeling in a few bullet points?no judgment, just noticing.",
    "Sometimes reframing can help: what would you say to a close friend in the same situation?"
  ];
  const closer = "If you want, tell me more about what?s feeling hardest right now.";
  const start = openers[Math.floor(Math.random() * openers.length)];
  const tool = tools[Math.floor(Math.random() * tools.length)];
  return `${start}\n\n${tool}\n\n${closer}`;
}

export async function POST(req: NextRequest) {
  const { messages } = (await req.json()) as { messages: ChatMessage[] };
  const safeMessages = Array.isArray(messages) ? messages.filter(m => m?.role && m?.content) : [];
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  try {
    if (OPENAI_API_KEY) {
      const reply = await callOpenAI(safeMessages, OPENAI_API_KEY);
      return NextResponse.json({ reply });
    }
    const reply = localCompanion(safeMessages);
    return NextResponse.json({ reply });
  } catch (e) {
    const reply =
      "I?m here with you. I might be having trouble finding words right now, but you matter and your feelings matter. Would a short breathing exercise help?";
    return NextResponse.json({ reply }, { status: 200 });
  }
}


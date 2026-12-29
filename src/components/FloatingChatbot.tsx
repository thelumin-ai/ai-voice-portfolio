"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  MessageSquare,
  X,
  Send,
  Bot,
  Sparkles,
  Database,
  Layers,
  PhoneCall,
  Calendar,
} from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import {
  defaultChromeContent,
  type ChatbotQuickReply,
} from "@/lib/content/defaults";

interface Message {
  id: string;
  sender: "bot" | "user";
  text: string;
  timestamp: Date;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INTERNAL_ROUTE_TOKEN = /(\/(?:playground|portfolio|use-cases|blog|privacy|terms)\b)/g;

let nextMessageSeq = 1;
function createMessageId(prefix: "bot" | "user"): string {
  nextMessageSeq += 1;
  return `${prefix}-${nextMessageSeq}`;
}

function renderMessageWithLinks(text: string, onNavigate: () => void) {
  const parts = text.split(INTERNAL_ROUTE_TOKEN);
  return parts.map((part, idx) => {
    if (INTERNAL_ROUTE_TOKEN.test(part)) {
      INTERNAL_ROUTE_TOKEN.lastIndex = 0;
      return (
        <Link
          key={`${part}-${idx}`}
          href={part}
          onClick={onNavigate}
          className="underline font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-600"
        >
          {part}
        </Link>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function FloatingChatbot({
  title,
  subtitle,
  welcomeMessage,
  quickReplies: customQuickReplies,
}: {
  title?: string;
  subtitle?: string;
  welcomeMessage?: string;
  quickReplies?: ChatbotQuickReply[];
} = {}) {
  const headerTitle = (title || "").trim() || defaultChromeContent.chatbot_title;
  const headerSubtitle = (subtitle || "").trim() || defaultChromeContent.chatbot_subtitle;
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome-1",
      sender: "bot",
      text: (welcomeMessage || "").trim() || defaultChromeContent.chatbot_welcome_message,
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [awaitingBookingConfirm, setAwaitingBookingConfirm] = useState(false);

  const [leadStep, setLeadStep] = useState<
    "idle" | "name" | "email" | "phone" | "message" | "submitting"
  >("idle");
  const [leadData, setLeadData] = useState({ name: "", email: "", phone: "", message: "" });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  useEffect(() => {
    if (!isOpen) return;
    window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const quickReplies =
    Array.isArray(customQuickReplies) && customQuickReplies.length > 0
      ? customQuickReplies
      : defaultChromeContent.chatbot_quick_replies;

  const appendBotMessage = (text: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: createMessageId("bot"),
        sender: "bot",
        text,
        timestamp: new Date(),
      },
    ]);
  };

  const cancelLeadFlow = () => {
    setLeadStep("idle");
    setLeadData({ name: "", email: "", phone: "", message: "" });
    setAwaitingBookingConfirm(false);
    setIsTyping(false);
    appendBotMessage("No problem—booking cancelled. What else would you like to ask?");
  };

  const handleLeadFlow = async (trimmedText: string) => {
    const lower = trimmedText.toLowerCase();
    if (["cancel", "stop", "exit", "nevermind", "never mind"].includes(lower)) {
      cancelLeadFlow();
      return;
    }

    if (leadStep === "name") {
      setLeadData((prev) => ({ ...prev, name: trimmedText }));
      setLeadStep("email");
      setIsTyping(false);
      appendBotMessage(`Thanks, ${trimmedText}! What is the best email to reach you?`);
      return;
    }

    if (leadStep === "email") {
      if (!EMAIL_REGEX.test(trimmedText)) {
        setIsTyping(false);
        appendBotMessage(
          "That doesn't look like a valid email address. Please enter a valid email (e.g., name@company.com), or click Cancel below:"
        );
        return;
      }
      setLeadData((prev) => ({ ...prev, email: trimmedText }));
      setLeadStep("phone");
      setIsTyping(false);
      appendBotMessage(
        "Great! Optional: share your phone number if you'd like a quick callback (or type 'skip'):"
      );
      return;
    }

    if (leadStep === "phone") {
      const phone = lower === "skip" || lower === "none" || lower === "no" ? "" : trimmedText;
      setLeadData((prev) => ({ ...prev, phone }));
      setLeadStep("message");
      setIsTyping(false);
      appendBotMessage(
        "Almost done! Briefly describe the CRM, ERP/accounting, Shopify/web, self-hosted stack, or AI agent workflow you want to architect:"
      );
      return;
    }

    if (leadStep === "message") {
      setLeadStep("submitting");
      const finalLeadData = { ...leadData, message: trimmedText, source: "chatbot" };

      try {
        const res = await fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(finalLeadData),
        });

        const payload = await res.json().catch(() => ({}));

        if (res.ok) {
          trackEvent("chatbot_lead_captured", "floating_chatbot");
          appendBotMessage(
            `Perfect! Your request has been recorded.\n\nWe will reach out to you at ${finalLeadData.email} within 24 hours. Meanwhile, feel free to test live demos in /playground!`
          );
        } else {
          appendBotMessage(
            `I couldn't submit your request (${payload?.error || "validation error"}). Please try again or use the Consultation form on the page.`
          );
        }
      } catch {
        appendBotMessage(
          "We hit a network error saving your details. Please try again or use the Consultation form directly on the page."
        );
      } finally {
        setLeadStep("idle");
        setLeadData({ name: "", email: "", phone: "", message: "" });
        setIsTyping(false);
      }
    }
  };

  const handleSendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping || leadStep === "submitting") return;

    const userMsg: Message = {
      id: createMessageId("user"),
      sender: "user",
      text: trimmed,
      timestamp: new Date(),
    };
    const nextHistory = [...messages, userMsg]
      .filter((m) => m.id !== "welcome-1")
      .slice(-9, -1)
      .map((m) => ({
        role: m.sender === "user" ? ("user" as const) : ("assistant" as const),
        content: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    if (leadStep !== "idle") {
      await handleLeadFlow(trimmed);
      return;
    }

    const query = trimmed.toLowerCase();

    const wantsToBook =
      (awaitingBookingConfirm && ["yes", "yeah", "yep", "sure", "ok", "okay"].includes(query)) ||
      /\b(book a|book an|schedule a|schedule an|request a consultation|book consultation|book audit|systems audit|hire abimbola|hire you|contact you)\b/i.test(
        query
      ) ||
      query === "book" ||
      query === "book an automation audit" ||
      query === "book a systems audit";

    if (wantsToBook) {
      setAwaitingBookingConfirm(false);
      setLeadStep("name");
      setIsTyping(false);
      appendBotMessage(
        "Awesome choice! Let's book a systems audit for your operations. First, what is your name?"
      );
      return;
    }

    setAwaitingBookingConfirm(false);

    let botResponse = "";
    try {
      const apiRes = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, history: nextHistory }),
      });
      if (apiRes.ok) {
        const data = await apiRes.json();
        const replyText =
          typeof data?.response === "string" && data.response.trim()
            ? data.response.trim()
            : "Ask me about CRM/RevOps, n8n & QuickBooks/Xero sync, Shopify/Next.js builds, self-hosted Docker stacks, AI agents, or type 'book' for a systems audit.";
        botResponse = replyText;
        if (replyText.toLowerCase().includes("book")) {
          setAwaitingBookingConfirm(true);
        }
      } else {
        const errData = await apiRes.json().catch(() => ({}));
        setAwaitingBookingConfirm(true);
        botResponse =
          errData?.error ||
          "I couldn't reach the AI engine right now. Would you like me to book a quick consultation so we can map out a custom automation blueprint for you? (Type 'yes' to begin!)";
      }
    } catch {
      setAwaitingBookingConfirm(true);
      botResponse =
        "We hit a temporary network hiccup. Would you like me to book a quick systems audit so we can map out your CRM and automation architecture? (Type 'yes' or visit /playground to test live demos!)";
    }

    setIsTyping(false);
    appendBotMessage(botResponse);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 font-sans flex flex-col items-end">
      {isOpen && (
        <div
          role="dialog"
          aria-label={headerTitle}
          className="w-[calc(100vw-2rem)] max-w-[380px] h-[min(520px,calc(100dvh-6.5rem))] bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border border-black/10 dark:border-zinc-800 rounded-2xl flex flex-col shadow-2xl overflow-hidden mb-3 animate-in fade-in slide-in-from-bottom-4 duration-200"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 dark:from-blue-900 dark:to-indigo-950 p-4 border-b border-black/10 dark:border-zinc-800 flex justify-between items-center gap-2 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center relative shrink-0">
                <Bot className="w-5 h-5 text-white" aria-hidden="true" />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 rounded-full border border-blue-700" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white flex items-center gap-1.5 truncate">
                  {headerTitle}
                  <Sparkles className="w-3.5 h-3.5 text-blue-200 shrink-0" aria-hidden="true" />
                </p>
                <p className="text-xs text-blue-100 font-medium truncate">
                  {headerSubtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                launcherRef.current?.focus();
              }}
              className="w-11 h-11 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-all flex items-center justify-center shrink-0"
              aria-label="Close chat assistant"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Message Area */}
          <div
            role="log"
            aria-live="polite"
            className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl p-3.5 text-sm whitespace-pre-wrap break-words ${
                    msg.sender === "user"
                      ? "bg-blue-600 text-white font-medium"
                      : "bg-gray-100 dark:bg-zinc-900 text-gray-800 dark:text-gray-200 border border-black/5 dark:border-zinc-800/80"
                  }`}
                >
                  {msg.sender === "bot"
                    ? renderMessageWithLinks(msg.text, () => setIsOpen(false))
                    : msg.text}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-gray-100 dark:bg-zinc-900 border border-black/5 dark:border-zinc-800/80 rounded-xl p-3 text-gray-500 dark:text-gray-400 text-sm flex gap-1 items-center">
                  <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick replies & Inputs */}
          <div className="p-3 bg-gray-50/90 dark:bg-zinc-900/60 border-t border-black/10 dark:border-zinc-800 space-y-2.5 shrink-0">
            {leadStep === "idle" ? (
              <div className="flex flex-wrap gap-1.5">
                {quickReplies.map((reply, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isTyping}
                    onClick={() => handleSendMessage(reply.text)}
                    className="text-xs px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-700 dark:text-gray-300 border border-black/10 dark:border-zinc-800 transition-all flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {reply.type === "voice" && <PhoneCall className="w-3 h-3 text-blue-500 shrink-0" aria-hidden="true" />}
                    {reply.type === "crm" && <Database className="w-3 h-3 text-emerald-500 shrink-0" aria-hidden="true" />}
                    {reply.type === "tech" && <Layers className="w-3 h-3 text-indigo-500 shrink-0" aria-hidden="true" />}
                    {reply.type === "lead" && <Calendar className="w-3 h-3 text-amber-500 shrink-0" aria-hidden="true" />}
                    <span>{reply.text}</span>
                  </button>
                ))}
              </div>
            ) : (
              leadStep !== "submitting" && (
                <div className="flex items-center justify-between text-xs px-1">
                  <span className="text-gray-600 dark:text-gray-400">
                    Booking step:{" "}
                    <strong className="text-gray-900 dark:text-white capitalize">{leadStep}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={cancelLeadFlow}
                    className="text-red-600 dark:text-red-400 font-semibold hover:underline"
                  >
                    Cancel booking
                  </button>
                </div>
              )
            )}

            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(inputValue);
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type={leadStep === "email" ? "email" : leadStep === "phone" ? "tel" : "text"}
                aria-label="Chat message"
                value={inputValue}
                disabled={isTyping || leadStep === "submitting"}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={
                  leadStep === "name"
                    ? "Enter your name..."
                    : leadStep === "email"
                    ? "Enter your email (or type cancel)..."
                    : leadStep === "phone"
                    ? "Phone number (or type skip)..."
                    : leadStep === "message"
                    ? "Describe your project..."
                    : leadStep === "submitting"
                    ? "Sending..."
                    : "Ask about CRM, n8n, Shopify, AI agents, or pricing..."
                }
                className="flex-1 min-w-0 px-3.5 py-2.5 bg-white dark:bg-zinc-950 border border-black/15 dark:border-zinc-800 rounded-xl text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 placeholder:text-gray-500 dark:placeholder:text-gray-400 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isTyping || leadStep === "submitting"}
                className="w-11 h-11 shrink-0 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Launcher Button */}
      <button
        ref={launcherRef}
        type="button"
        onClick={() => {
          setIsOpen((prev) => {
            if (!prev) trackEvent("chatbot_opened");
            return !prev;
          });
        }}
        className="w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-all shadow-[0_8px_30px_-5px_rgba(37,99,235,0.65)] hover:scale-105 active:scale-95"
        aria-label={isOpen ? "Close chat assistant" : "Open chat assistant"}
        aria-expanded={isOpen}
      >
        {isOpen ? (
          <X className="w-6 h-6" aria-hidden="true" />
        ) : (
          <MessageSquare className="w-6 h-6" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

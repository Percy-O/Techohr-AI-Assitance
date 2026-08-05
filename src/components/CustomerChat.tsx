import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Send, User, Bot, AlertCircle, Clock, Check } from "lucide-react";
import { ChatSession, Message } from "../types";

interface CustomerChatProps {
  session: ChatSession;
  onSendMessage: (text: string) => Promise<void>;
  isSending: boolean;
  refreshSession: () => Promise<void>;
}

export default function CustomerChat({ session, onSendMessage, isSending, refreshSession }: CustomerChatProps) {
  const [messageText, setMessageText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Automatically scroll to bottom on new messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [session.messages]);

  // Poll the backend every 2.5s for asynchronous replies from Make.com
  useEffect(() => {
    const interval = setInterval(() => {
      refreshSession();
    }, 2500);

    return () => clearInterval(interval);
  }, [refreshSession]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || isSending) return;

    const text = messageText.trim();
    setMessageText("");
    await onSendMessage(text);
  };

  // Format timestamp nicely
  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    } catch {
      return "";
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col h-[580px] bg-[#0f172a] rounded-2xl shadow-2xl border border-slate-700 overflow-hidden text-slate-200">
      {/* Active Conversation Header */}
      <div className="bg-[#1e293b] px-6 py-4 flex items-center justify-between border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="h-10 w-10 rounded bg-indigo-600 border border-indigo-500 flex items-center justify-center font-bold text-white shadow-lg">
              <Bot className="h-5 w-5 text-white animate-pulse" />
            </div>
            <span className="absolute bottom-[-1px] right-[-1px] block h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-[#1e293b]" />
          </div>
          <div>
            <h3 className="font-semibold text-sm leading-tight text-white tracking-tight">AI Service Assistant</h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-slate-400 text-xs truncate max-w-[120px]">
                Support for {session.customer.name}
              </span>
              <span className="text-slate-600 text-xs">•</span>
              <span className="inline-flex items-center px-1.5 py-0.2 bg-indigo-950/85 text-indigo-300 rounded text-[10px] uppercase font-bold tracking-wider border border-indigo-800">
                {session.customer.inquiryType}
              </span>
            </div>
          </div>
        </div>

        <div className="text-right hidden sm:block">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest block">Session ID</span>
          <span className="text-xs font-mono text-indigo-400">{session.id.substring(5, 12)}...</span>
        </div>
      </div>

      {/* Messages Scroll Feed */}
      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto p-6 bg-[#020617] space-y-4"
      >
        <AnimatePresence initial={false}>
          {session.messages.map((msg) => {
            const isUser = msg.sender === "customer";
            const isSystem = msg.sender === "system";

            if (isSystem) {
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex justify-center"
                >
                  <span className="text-[10px] font-mono font-medium text-slate-400 bg-slate-900 border border-slate-800 rounded px-3 py-1 shadow-sm max-w-[90%] text-center leading-relaxed">
                    ⚙️ {msg.text}
                  </span>
                </motion.div>
              );
            }

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, x: isUser ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex gap-3 max-w-[85%] ${isUser ? "ml-auto flex-row-reverse" : "mr-auto"}`}
              >
                {/* Avatar Icon */}
                <div className={`h-8 w-8 rounded flex items-center justify-center shrink-0 border shadow-sm ${
                  isUser 
                    ? "bg-slate-800 border-slate-700 text-white animate-none" 
                    : "bg-indigo-600 border-indigo-500 text-white"
                }`}>
                  {isUser ? <User className="h-4 w-4 text-slate-300" /> : <Bot className="h-4 w-4" />}
                </div>

                {/* Message Bubble Box */}
                <div>
                  <div className={`px-4 py-2.5 rounded-xl text-sm leading-relaxed ${
                    isUser
                      ? "bg-indigo-600 text-white rounded-tr-none shadow-lg shadow-indigo-950/20"
                      : "bg-[#1e293b] text-slate-100 border border-slate-700 rounded-tl-none shadow-sm"
                  }`}>
                    <p className="whitespace-pre-line">{msg.text}</p>
                  </div>
                  
                  {/* Timestamp & Status Metadata */}
                  <div className={`flex items-center gap-1.5 mt-1 text-[10px] text-slate-500 ${
                    isUser ? "justify-end" : "justify-start"
                  }`}>
                    <span>{formatTime(msg.timestamp)}</span>
                    {isUser && (
                      <span className="flex items-center">
                        {session.webhookStatus === "pending" ? (
                          <Clock className="h-2.5 w-2.5 text-slate-500 animate-spin" />
                        ) : session.webhookStatus === "failed" ? (
                          <AlertCircle className="h-2.5 w-2.5 text-rose-500" />
                        ) : (
                          <Check className="h-2.5 w-2.5 text-emerald-400" />
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Typing thinking indicator bubble when waiting for Make response */}
        {isSending && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-3 max-w-[85%] mr-auto"
          >
            <div className="h-8 w-8 rounded text-white bg-indigo-600 border border-indigo-500 flex items-center justify-center shrink-0 shadow-sm">
              <Bot className="h-4 w-4 animate-pulse" />
            </div>
            <div>
              <div className="bg-[#1e293b] border border-slate-700 rounded-xl rounded-tl-none px-4 py-3 shadow-sm">
                <div className="flex gap-1.5 items-center py-1">
                  <div className="h-2 w-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <div className="h-2 w-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <div className="h-2 w-2 bg-indigo-400 rounded-full animate-bounce" />
                  <span className="text-[10px] text-slate-400 ml-2 font-mono">CRITICAL: TRIGGERING MAKE.COM EVENT ROUTE...</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form Panel */}
      <form onSubmit={handleSend} className="p-4 bg-[#1e293b] border-t border-slate-700 flex gap-2">
        <input
          type="text"
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          disabled={isSending}
          placeholder={isSending ? "Syncing Event Channel..." : "Type clear details & press enter..."}
          className="flex-1 px-4 py-2.5 text-sm bg-slate-900 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:border-indigo-500 placeholder-slate-500 transition-all font-sans"
        />
        <button
          type="submit"
          disabled={!messageText.trim() || isSending}
          className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow hover:shadow-md transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      {/* Display warning details to customer (in systems) if webhook is failing so they understand what is occurring. */}
      {session.webhookStatus === "failed" && (
        <div className="px-4 py-1.5 bg-rose-950/40 text-[10px] font-mono text-rose-300 border-t border-rose-900/60 flex items-center gap-1.5">
          <AlertCircle className="h-3 w-3 text-rose-400 shrink-0" />
          <span>[WARN] Pipeline connection timeout. Inspect debug traces inside the Admin Desk.</span>
        </div>
      )}
    </div>
  );
}

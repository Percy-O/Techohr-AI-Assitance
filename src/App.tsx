import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Settings, Shield, User, MessageSquare, Sparkles, RefreshCw, LogOut } from "lucide-react";
import { ChatSession, CustomerInfo, WebhookConfig } from "./types";
import CustomerOnboarding from "./components/CustomerOnboarding";
import CustomerChat from "./components/CustomerChat";
import AdminPanel from "./components/AdminPanel";

export default function App() {
  const [view, setView] = useState<"customer" | "admin">("customer");
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [chatsList, setChatsList] = useState<ChatSession[]>([]);
  const [webhookConfig, setWebhookConfig] = useState<WebhookConfig>({ webhookUrl: "", isActive: true });
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [isSending, setIsSending] = useState(false);
  
  // App URL setup
  const [appUrl, setAppUrl] = useState("");

  const fetchConfig = async () => {
    try {
      const res = await fetch("/api/config");
      if (res.ok) {
        const data = await res.json();
        setWebhookConfig(data);
      }
    } catch (e) {
      console.error("Config load error:", e);
    }
  };

  const fetchChats = async () => {
    try {
      const res = await fetch("/api/chats");
      if (res.ok) {
        const data = await res.json();
        setChatsList(data);
      }
    } catch (e) {
      console.error("Chats load error:", e);
    }
  };

  useEffect(() => {
    // Determine the hosting origin for the guides and diagnostic endpoints
    setAppUrl(window.location.origin);
    
    fetchConfig();
    fetchChats();

    // Check if there is an active session stored in the browser
    const storedChatId = localStorage.getItem("active_chat_id");
    if (storedChatId) {
      const restoreSession = async () => {
        try {
          const res = await fetch(`/api/chats/${storedChatId}`);
          if (res.ok) {
            const data = await res.json();
            setActiveSession(data);
          } else {
            localStorage.removeItem("active_chat_id");
          }
        } catch (e) {
          localStorage.removeItem("active_chat_id");
        }
      };
      restoreSession();
    }
  }, []);

  const handleStartChat = async (customer: CustomerInfo) => {
    setIsOnboarding(true);
    try {
      const res = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer })
      });
      if (res.ok) {
        const session = await res.json();
        setActiveSession(session);
        localStorage.setItem("active_chat_id", session.id);
        fetchChats(); // Refresh lists
      }
    } catch (e) {
      console.error("Failed to begin chat session:", e);
    } finally {
      setIsOnboarding(false);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!activeSession) return;
    setIsSending(true);
    try {
      const res = await fetch(`/api/chats/${activeSession.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      if (res.ok) {
        const data = await res.json();
        setActiveSession(data.chat);
        fetchChats(); // Sync latest lists for admin representation
      }
    } catch (e) {
      console.error("Failed to post message:", e);
    } finally {
      setIsSending(false);
    }
  };

  const refreshSession = useCallback(async () => {
    if (!activeSession) return;
    try {
      const res = await fetch(`/api/chats/${activeSession.id}`);
      if (res.ok) {
        const data = await res.json();
        setActiveSession(data);
      }
    } catch (e) {
      // Silent pass on polling error
    }
  }, [activeSession]);

  const handleSaveConfig = async (cfg: WebhookConfig) => {
    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cfg)
      });
      if (res.ok) {
        const data = await res.json();
        setWebhookConfig(data.config);
      }
    } catch (e) {
      console.error("Webhook saves failed:", e);
    }
  };

  const handleLeaveChatSession = () => {
    localStorage.removeItem("active_chat_id");
    setActiveSession(null);
  };

  return (
    <div className="min-h-screen bg-[#020617] flex flex-col text-slate-100">
      {/* Upper Navigation Hub */}
      <header className="bg-[#1e293b] text-white shadow-xl border-b border-slate-700 shrink-0">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-indigo-600 border border-indigo-500 p-2 rounded">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight leading-tight text-white">TECHHUB CHAT GATEWAY</h2>
              <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">Enterprise Webhook Orchestration</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* View selector buttons */}
            <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-700">
              <button
                onClick={() => setView("customer")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer transition-all ${
                  view === "customer"
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/40"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span>Customer UI</span>
              </button>
              
              <button
                onClick={() => {
                  setView("admin");
                  fetchChats(); // Refresh lists when switching to admin views
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer transition-all ${
                  view === "admin"
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/40"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Admin desk</span>
              </button>
            </div>

            {/* active session reset block */}
            {view === "customer" && activeSession && (
              <button
                onClick={handleLeaveChatSession}
                className="p-2 bg-slate-900 border border-slate-700 rounded hover:bg-slate-800 text-slate-300 transition-all cursor-pointer inline-flex items-center gap-1 text-xs"
                title="Reset session and start a new chat"
              >
                <LogOut className="h-3.5 w-3.5 text-indigo-400" />
                <span className="hidden sm:inline font-bold font-mono text-[10px] uppercase">Reset</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Page Workspace */}
      <main className="flex-1 p-4 md:p-8 flex items-center justify-center relative overflow-hidden bg-[#020617]">
        {/* Subtle background overlay rings */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.04),transparent)] pointer-events-none" />
        <div className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-indigo-950/10 filter blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-indigo-950/10 filter blur-3xl pointer-events-none" />

        <div className="w-full relative z-10">
          <AnimatePresence mode="wait">
            {view === "customer" ? (
              <motion.div
                key="customer-panel"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="w-full"
              >
                {activeSession ? (
                  <CustomerChat
                    session={activeSession}
                    onSendMessage={handleSendMessage}
                    isSending={isSending}
                    refreshSession={refreshSession}
                  />
                ) : (
                  <CustomerOnboarding
                    onSubmit={handleStartChat}
                    isLoading={isOnboarding}
                  />
                )}
              </motion.div>
            ) : (
              <motion.div
                key="admin-panel"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2 }}
                className="w-full"
              >
                <AdminPanel
                  onBackToPortal={() => setView("customer")}
                  chats={chatsList}
                  config={webhookConfig}
                  onSaveConfig={handleSaveConfig}
                  onRefreshData={fetchChats}
                  appUrl={appUrl}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Humble Footer */}
      <footer className="text-center py-4 bg-[#1e293b] border-t border-slate-700 font-mono text-[9px] text-slate-500 select-none uppercase tracking-widest">
        <span>Hub System Operational • Connected with Mid.com & Make.com CRM Pipelines</span>
      </footer>
    </div>
  );
}

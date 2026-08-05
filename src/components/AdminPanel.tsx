import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Settings, Database, HelpCircle, Activity, Globe, Send, CheckCircle, 
  XCircle, Copy, Check, Eye, Trash2, ArrowLeft, Terminal, AlertCircle, RefreshCw
} from "lucide-react";
import { ChatSession, WebhookConfig, AdminStats } from "../types";

interface AdminPanelProps {
  onBackToPortal: () => void;
  chats: ChatSession[];
  config: WebhookConfig;
  onSaveConfig: (cfg: WebhookConfig) => Promise<void>;
  onRefreshData: () => Promise<void>;
  appUrl: string;
}

export default function AdminPanel({ onBackToPortal, chats, config, onSaveConfig, onRefreshData, appUrl }: AdminPanelProps) {
  const [webhookUrl, setWebhookUrl] = useState(config.webhookUrl);
  const [isActive, setIsActive] = useState(config.isActive);
  const [activeTab, setActiveTab] = useState<"monitor" | "settings" | "guide">("monitor");
  const [selectedChat, setSelectedChat] = useState<ChatSession | null>(null);
  const [saveLoading, setSaveLoading] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  
  // Stats
  const [stats, setStats] = useState<AdminStats>({
    totalChats: 0,
    totalMessages: 0,
    activeChatsCount: 0,
    successfulWebhooksCount: 0,
    failedWebhooksCount: 0
  });

  // Test Webhook Simulator State
  const [testResult, setTestResult] = useState<{
    loading: boolean;
    success?: boolean;
    status?: number;
    body?: string;
    error?: string;
  } | null>(null);

  useEffect(() => {
    setWebhookUrl(config.webhookUrl);
    setIsActive(config.isActive);
  }, [config]);

  // Load Admin Stats from server
  const loadStats = async () => {
    try {
      const res = await fetch("/api/admin/stats");
      if (res.ok) {
        const data = await res.json();
        setStats({
          totalChats: data.totalChats,
          totalMessages: data.totalMessages,
          activeChatsCount: chats.length,
          successfulWebhooksCount: data.successfulWebhooksCount,
          failedWebhooksCount: data.failedWebhooksCount
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadStats();
  }, [chats]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveLoading(true);
    await onSaveConfig({ webhookUrl, isActive });
    setSaveLoading(false);
  };

  const handleTestWebhook = async () => {
    if (!webhookUrl.trim()) return;
    setTestResult({ loading: true });
    try {
      const res = await fetch("/api/test-webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webhookUrl })
      });
      if (res.ok) {
        const data = await res.json();
        setTestResult({
          loading: false,
          success: data.success,
          status: data.status,
          body: data.body || (data.success ? "Empty 200 OK Response" : undefined),
          error: data.error
        });
      } else {
        setTestResult({
          loading: false,
          success: false,
          error: `Server responded with ${res.status}`
        });
      }
    } catch (err: any) {
      setTestResult({
        loading: false,
        success: false,
        error: err.message || "Failed to trigger test"
      });
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 text-slate-200">
      {/* Top Banner Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#1e293b] p-5 rounded-2xl border border-slate-700 shadow-xl">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToPortal}
            className="p-2 hover:bg-slate-800 rounded-xl border border-slate-700 text-slate-300 transition-all cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-[#6366f1] font-mono">Owner Tunnel</span>
            <h1 className="text-lg font-bold text-white tracking-tight">Admin Control Desk</h1>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-700">
          {[
            { id: "monitor", label: "Monitor Active Chats", icon: Database },
            { id: "settings", label: "Webhook Config", icon: Settings },
            { id: "guide", label: "Make.com Setup", icon: HelpCircle }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setSelectedChat(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  activeTab === tab.id
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/40"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        {[
          { label: "Active Channels", value: stats.totalChats, desc: "Total customer rooms", icon: Globe, color: "text-indigo-400 bg-indigo-955 border-indigo-900/40" },
          { label: "Messages Kept", value: stats.totalMessages, desc: "Client inputs routed", icon: Activity, color: "text-purple-400 bg-purple-955 border-purple-900/40" },
          { label: "Webhook Sends", value: stats.successfulWebhooksCount, desc: "Successfully posted", icon: CheckCircle, color: "text-emerald-400 bg-emerald-955 border-emerald-900/40" },
          { label: "Failure Rate", value: stats.failedWebhooksCount, desc: "Errors triggered", icon: XCircle, color: "text-rose-400 bg-rose-955 border-rose-900/40" },
          { label: "Endpoint Status", value: config.webhookUrl ? "Active" : "Offline", desc: config.webhookUrl ? "Connected" : "Requires config", icon: Terminal, color: config.webhookUrl ? "text-slate-200 bg-slate-800 border-slate-700" : "text-amber-400 bg-amber-955 border-amber-900/40" }
        ].map((metric, idx) => {
          const Icon = metric.icon;
          return (
            <div key={idx} className="bg-[#1e293b] p-4 rounded-xl border border-slate-700 shadow-md flex items-start justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 block font-mono">{metric.label}</span>
                <span className="text-xl font-bold text-white block mt-1.5 font-mono">{metric.value}</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">{metric.desc}</span>
              </div>
              <div className={`p-2 rounded border shrink-0 ${metric.color}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Primary Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="wait">
          {/* MONITOR ACTIVE CHATS TAB */}
          {activeTab === "monitor" && (
            <>
              {/* Left sidebar: Chat list */}
              <div className="lg:col-span-1 bg-[#1e293b] rounded-2xl border border-slate-700 shadow-lg overflow-hidden flex flex-col h-[600px]">
                <div className="p-4 border-b border-slate-700 bg-slate-900/60 flex items-center justify-between">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-300 font-mono">Channel Registry</h3>
                  <button 
                    onClick={async () => { await onRefreshData(); await loadStats(); }}
                    className="p-1.5 hover:bg-slate-800 rounded-lg border border-slate-700 text-slate-400 hover:text-white transition-all cursor-pointer"
                    title="Refresh data"
                  >
                    <RefreshCw className="h-3.5 w-3.5 animate-duration-1000" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-slate-800">
                  {chats.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">
                      <p className="text-sm">No connections registry.</p>
                      <p className="text-[11px] text-slate-600 mt-2 font-mono">Awaiting customer session initializer...</p>
                    </div>
                  ) : (
                    chats.map((chat) => (
                      <button
                        key={chat.id}
                        onClick={() => setSelectedChat(chat)}
                        className={`w-full p-4 text-left transition-all hover:bg-slate-800/50 flex flex-col gap-1.5 border-l-4 cursor-pointer ${
                          selectedChat?.id === chat.id 
                            ? "border-indigo-500 bg-slate-800/75 text-white" 
                            : "border-transparent text-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm tracking-tight">{chat.customer.name}</span>
                          <span className="text-[10px] text-slate-500 font-mono">{new Date(chat.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <span className="text-xs text-slate-400 truncate font-mono">{chat.customer.email}</span>
                        <div className="flex items-center justify-between gap-1 mt-1">
                          <span className="inline-flex px-1.5 py-0.5 bg-slate-900 text-slate-400 rounded text-[9px] uppercase font-bold tracking-wider border border-slate-800">
                            {chat.customer.inquiryType}
                          </span>
                          
                          {/* Webhook indicators */}
                          {chat.webhookStatus === "success" && (
                            <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-0.5 font-mono">
                              <CheckCircle className="h-3 w-3 text-emerald-500" /> routed
                            </span>
                          )}
                          {chat.webhookStatus === "pending" && (
                            <span className="text-[10px] text-amber-400 font-medium flex items-center gap-0.5 animate-pulse font-mono">
                              <RefreshCw className="h-3 w-3 animate-spin" /> wait
                            </span>
                          )}
                          {chat.webhookStatus === "failed" && (
                            <span className="text-[10px] text-rose-400 font-medium flex items-center gap-0.5 font-mono">
                              <AlertCircle className="h-3 w-3" /> error
                            </span>
                          )}
                          {chat.webhookStatus === "idle" && (
                            <span className="text-[10px] text-slate-500 font-medium flex items-center gap-0.5 font-mono">
                              no_route
                            </span>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Right panel: Details of selected chat */}
              <div className="lg:col-span-2 space-y-6">
                {selectedChat ? (
                  <div className="bg-[#1e293b] rounded-2xl border border-slate-700 shadow-lg h-[600px] overflow-hidden flex flex-col">
                    {/* Header */}
                    <div className="p-4 border-b border-slate-700 bg-slate-900/60 flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-white text-sm tracking-tight leading-none">Telemetry Console: {selectedChat.customer.name}</h3>
                        <p className="text-xs text-slate-400 mt-1 font-mono">{selectedChat.customer.email} • {selectedChat.id}</p>
                      </div>
                      <span className="inline-block px-2.5 py-0.5 bg-indigo-600 text-white rounded text-[10px] uppercase font-bold tracking-wider">
                        {selectedChat.customer.inquiryType}
                      </span>
                    </div>

                    <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Left: Messages Streams */}
                      <div className="border border-slate-700 rounded-xl p-4 bg-slate-950 flex flex-col h-[400px]">
                        <span className="text-[10px] font-bold text-slate-500 tracking-widest uppercase mb-3 block font-mono">Raw Messages Thread</span>
                        <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                          {selectedChat.messages.map((m) => (
                            <div key={m.id} className={`p-2.5 rounded text-xs leading-relaxed max-w-[90%] border ${
                              m.sender === "customer" 
                                ? "bg-indigo-950 border-indigo-800 text-slate-200 ml-auto" 
                                : m.sender === "system" 
                                ? "bg-slate-900 border-slate-850 text-slate-400 mx-auto text-center font-mono"
                                : "bg-slate-800 border-slate-700 text-slate-100"
                            }`}>
                              <p className="font-bold opacity-75 mb-0.5 text-[9px] uppercase font-mono tracking-wider">
                                {m.sender === "customer" ? selectedChat.customer.name : m.sender.toUpperCase()}
                              </p>
                              <p className="whitespace-pre-line">{m.text}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Right: Technical Webhook Streams Logs */}
                      <div className="border border-slate-700 rounded-xl p-4 bg-slate-900 text-slate-200 flex flex-col h-[400px]">
                        <div className="flex justify-between items-center mb-3 border-b border-slate-800 pb-2">
                          <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase font-mono">Payload Investigator</span>
                          <span className="text-[10px] px-1.5 py-0.5 bg-slate-950 rounded font-mono text-emerald-400 border border-slate-800 uppercase">
                            STATUS: {selectedChat.webhookStatus}
                          </span>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto space-y-4 font-mono text-[11px] pr-2">
                          {selectedChat.customer.additionalNotes && (
                            <div>
                              <span className="text-slate-500 font-bold block mb-1 uppercase text-[9px] tracking-wider">Onboarding context:</span>
                              <p className="bg-slate-950 p-2 rounded text-slate-300 border border-slate-800">{selectedChat.customer.additionalNotes}</p>
                            </div>
                          )}

                          {selectedChat.errorDetails && (
                            <div className="p-2.5 bg-rose-950/40 border border-rose-900/60 text-rose-300 rounded font-mono">
                              <span className="font-bold block mb-1 uppercase text-[9px] tracking-wider text-rose-400">Error stack dump:</span>
                              <pre className="whitespace-pre-wrap">{selectedChat.errorDetails}</pre>
                            </div>
                          )}

                          <div>
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-slate-500 font-bold block uppercase text-[9px] tracking-wider">Event payload (POST JSON):</span>
                              {selectedChat.lastPayloadSent && (
                                <button 
                                  onClick={() => copyToClipboard(selectedChat.lastPayloadSent!, "payload")}
                                  className="text-[10px] text-[#6366f1] hover:text-indigo-400 flex items-center gap-1 cursor-pointer font-bold"
                                >
                                  {copiedText === "payload" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                                  Copy JSON
                                </button>
                              )}
                            </div>
                            <pre className="bg-slate-950 p-2.5 rounded overflow-x-auto text-[10px] text-emerald-400 max-h-48 border border-slate-800">
                              {selectedChat.lastPayloadSent || "No payload generated yet. Send a client message."}
                            </pre>
                          </div>

                          <div>
                            <span className="text-slate-500 font-bold block mb-1 uppercase text-[9px] tracking-wider">RAW response body:</span>
                            <pre className="bg-slate-950 p-2.5 rounded overflow-x-auto text-[10px] text-slate-300 max-h-48 border border-slate-800 whitespace-pre-wrap">
                              {selectedChat.lastReplyReceived || "Awaiting async callback / sync webhook."}
                            </pre>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Helper Info */}
                    <div className="p-3 bg-slate-900/60 border-t border-slate-700 text-[11px] text-slate-400 flex items-center justify-between transition-all">
                      <div className="flex items-center gap-1.5 font-mono overflow-hidden">
                        <Terminal className="h-3 w-3 text-[#6366f1] shrink-0" />
                        <span className="hidden sm:inline">Async Callback Handler:</span>
                        <code className="bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800 font-mono text-[10px] text-indigo-400 truncate max-w-xs sm:max-w-none">
                          {appUrl}/api/webhook/reply
                        </code>
                      </div>
                      <button 
                        onClick={() => copyToClipboard(`${appUrl}/api/webhook/reply`, "url")}
                        className="p-1 hover:bg-slate-800 rounded border border-slate-700 transition-all font-semibold hover:text-white cursor-pointer"
                        title="Copy Async Callback Endpoint"
                      >
                        {copiedText === "url" ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#1e293b] rounded-2xl border border-slate-700 shadow-xl h-[600px] flex flex-col items-center justify-center text-center p-8">
                    <Database className="h-12 w-12 text-slate-600 mb-3" />
                    <h3 className="font-bold text-white text-sm tracking-tight">Active Telemetry Monitor</h3>
                    <p className="text-slate-400 text-xs mt-1 max-w-sm leading-relaxed">
                      Select an event channel from the registry sidebar to begin monitoring webhook transfers, client packets, and asynchronous replies.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}

          {/* WEBHOOK CONFIG TAB */}
          {activeTab === "settings" && (
            <div className="lg:col-span-3 space-y-6 bg-transparent text-slate-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Configuration form */}
                <div className="bg-[#1e293b] rounded-2xl border border-slate-700 shadow-xl p-6 space-y-5">
                  <div>
                    <h3 className="font-bold text-white text-base">Make.com Webhook Integration</h3>
                    <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                      Set up your incoming webhook URL provided by Make.com trigger. This chatbot forwards user prompts to that address on click.
                    </p>
                  </div>

                  <form onSubmit={handleSaveConfig} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 font-mono">
                        Make.com Custom Webhook URL
                      </label>
                      <input
                        type="url"
                        required
                        placeholder="https://hook.us2.make.com/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                        value={webhookUrl}
                        onChange={(e) => setWebhookUrl(e.target.value)}
                        className="block w-full px-3 py-2.5 text-sm bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500 transition-all font-mono"
                      />
                    </div>

                    <div className="flex items-center gap-3 py-1">
                      <div className="flex items-center">
                        <input
                          id="active-toggle"
                          type="checkbox"
                          checked={isActive}
                          onChange={(e) => setIsActive(e.target.checked)}
                          className="h-4.5 w-4.5 rounded text-indigo-600 focus:ring-indigo-500 border-slate-700 bg-slate-900 cursor-pointer"
                        />
                      </div>
                      <label htmlFor="active-toggle" className="text-xs font-semibold text-slate-300 cursor-pointer select-none">
                        Activate Webhook Event Triggering
                      </label>
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={saveLoading}
                        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-indigo-600 hover:bg-indigo-500 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {saveLoading ? "Saving state..." : "Save Webhook Settings"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Diagnostic Tester */}
                <div className="bg-[#1e293b] rounded-2xl border border-slate-700 shadow-xl p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded bg-indigo-950 text-indigo-400 border border-indigo-800">
                        <Activity className="h-4 w-4" />
                      </div>
                      <h3 className="font-bold text-white text-sm">Diagnostic Webhook Tester</h3>
                    </div>
                    <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">
                      Send a mock diagnostic payload packet directly to the configured Webhook URL to verify connectivity, payload handling, and parse returned answers.
                    </p>

                    <div className="mt-4 space-y-3">
                      <button
                        type="button"
                        onClick={handleTestWebhook}
                        disabled={!webhookUrl.trim() || testResult?.loading}
                        className="inline-flex items-center gap-2 px-3  py-2 rounded-xl text-xs font-bold bg-[#2e3748] hover:bg-slate-700 text-indigo-400 border border-slate-600 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {testResult?.loading ? (
                          <span className="flex items-center gap-1.5 font-mono">
                            <span className="w-3.5 h-3.5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
                            TEST_STREAMS_ACTIVE...
                          </span>
                        ) : (
                          <>
                            <Send className="h-3.5 w-3.5" />
                            Send Mock Diagnostic Packet
                          </>
                        )}
                      </button>

                      {testResult && (
                        <div className="border border-slate-700 rounded-xl p-3.5 bg-slate-950 font-mono text-xs space-y-2 mt-4 overflow-y-auto max-h-[220px]">
                          {testResult.loading ? (
                            <span className="text-slate-500 animate-pulse text-[11px] block">Sending HTTP POST to {webhookUrl}...</span>
                          ) : (
                            <>
                              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-1.5">
                                <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">Diagnosis Output</span>
                                <span className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                  testResult.success ? "bg-emerald-950/80 text-emerald-400 border border-emerald-800" : "bg-rose-950/80 text-rose-400 border border-rose-800"
                                }`}>
                                  {testResult.success ? "SUCCESS" : "FAILED"}
                                </span>
                              </div>

                              {testResult.status && (
                                <p className="text-[11px] text-slate-300">
                                  <span className="font-bold text-slate-500">Response Status:</span> {testResult.status}
                                </p>
                              )}

                              {testResult.error && (
                                <p className="text-[11px] text-rose-400 font-bold">
                                  <span className="text-slate-500 font-bold">Error details:</span> {testResult.error}
                                </p>
                              )}

                              {testResult.body && (
                                <div>
                                  <span className="font-bold text-slate-500 block mb-1 text-[11px]">Response RAW Body:</span>
                                  <pre className="bg-slate-900 text-emerald-400 p-2 rounded text-[10px] overflow-x-auto whitespace-pre-wrap border border-slate-800">{testResult.body}</pre>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 bg-slate-900/60 p-3 rounded-xl border border-slate-800 mt-4 leading-relaxed font-mono">
                    💡 <strong>Test Info:</strong> This outputs complete return details. If the Make scenario does not end with a "Webhook Response" module, it will return "Accepted" as the raw body. This is safe, and proves connection!
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MAKE.COM SETUP TUTORIAL GUIDE */}
          {activeTab === "guide" && (
            <div className="lg:col-span-3 bg-[#1e293b] p-6 rounded-2xl border border-slate-700 shadow-xl space-y-6 text-slate-300">
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">Complete Make.com Integration Blueprint</h2>
                <p className="text-slate-400 text-xs mt-1">
                  Follow these instructions to configure a scenario on Make.com that communicates seamlessly with this chatbot.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Step-by-Step */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-white border-b border-slate-700 pb-2 uppercase tracking-wider font-mono">1. Build your Make.com Scenario</h3>
                  <ol className="list-decimal list-inside text-xs text-slate-300 space-y-3.5 leading-relaxed">
                    <li>
                      Create a new Scenario and add a **"Webhooks"** module with the **"Custom Webhook"** trigger.
                    </li>
                    <li>
                      Create a new webhook. Make.com will give you a Webhook URL (e.g. <code className="bg-slate-950 border border-slate-800 px-1 py-0.5 rounded text-rose-400 font-mono">https://hook.us2.make.com/...</code>).
                    </li>
                    <li>
                      Copy that URL and paste it in the **"Webhook Config"** tab of this Admin Control Desk.
                    </li>
                    <li>
                      On Make, click **"Re-determine data structure"** to listen. Send a mock message from the customer portal (or click **"Send Mock Diagnostic Packet"** here!) to automatically define the custom properties!
                    </li>
                    <li>
                      Add whatever router or AI helpers you need on Make (such as **Gemini Developer API**, OpenAI GPT, sheets logging, or filters).
                    </li>
                    <li>
                      We support both **Synchronous** and **Asynchronous** responses! Choose one below.
                    </li>
                  </ol>
                </div>

                {/* Integration schemas */}
                <div className="space-y-4 font-sans">
                  <h3 className="text-xs font-bold text-white border-b border-slate-700 pb-2 uppercase tracking-wider font-mono">2. Communication Options</h3>
                  
                  <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
                    <div className="border border-slate-700 p-3 rounded-xl bg-slate-900/60">
                      <h4 className="font-bold text-white mb-1">Option A: Synchronous Response (Fastest)</h4>
                      <p className="mb-2 text-slate-400">
                        Add a **"Webhook Response"** module at the end of your Make scenario. Set Status code to <code className="bg-slate-950 px-1 font-mono text-[#6366f1]">200</code>. Inside Body, return simple JSON:
                      </p>
                      <pre className="p-2 bg-slate-950 text-emerald-400 border border-slate-800 rounded font-mono text-[10px] overflow-x-auto">
{`{
  "reply": "This is an automated reply from my AI Agent."
}`}
                      </pre>
                    </div>

                    <div className="border border-slate-700 p-3 rounded-xl bg-slate-900/60">
                      <h4 className="font-bold text-white mb-1">Option B: Asynchronous Callback</h4>
                      <p className="mb-2 text-slate-400 flex flex-wrap gap-1 items-center">
                        If your AI takes time to run, return a standard "Accepted" (or empty 200). When ready, call our API. Add an **"HTTP Make a request"** module in Make, configure:
                      </p>
                      <ul className="list-disc list-inside space-y-1 mb-2 font-mono text-[11px] text-indigo-300">
                        <li>URL: {appUrl}/api/webhook/reply</li>
                        <li>Method: POST</li>
                        <li>Body: Raw (application/json)</li>
                      </ul>
                      <pre className="p-2 bg-slate-950 text-emerald-400 border border-slate-800 rounded font-mono text-[10px] overflow-x-auto">
{`{
  "chatId": "{{1.chatId}}",
  "reply": "Your AI answer goes here!"
}`}
                      </pre>
                    </div>
                  </div>
                </div>
              </div>

              {/* JSON Payload representation box */}
              <div className="p-4 bg-slate-900 border border-slate-700 rounded-xl space-y-2">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                  <span className="text-xs font-bold font-mono text-slate-400">Sample Webhook Incoming Payload Schema (sent by us)</span>
                  <button 
                    onClick={() => copyToClipboard(`{\n  "chatId": "chat_123456",\n  "customer": {\n    "name": "Jane Tester",\n    "email": "jane@example.com",\n    "inquiryType": "service",\n    "additionalNotes": "context details"\n  },\n  "message": "Hello, how can i build workflows?",\n  "query": "Hello, how can i build workflows?",\n  "timestamp": "2026-05-30T10:00:00.000Z",\n  "history": []\n}`, "sample")}
                    className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer font-bold font-mono"
                  >
                    {copiedText === "sample" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy JSON
                  </button>
                </div>
                <pre className="p-3 bg-slate-950 text-emerald-400 rounded font-mono text-[11px] border border-slate-850 overflow-x-auto leading-relaxed">
{`{
  "chatId": "chat_123456",
  "customer": {
    "name": "Jane Tester",
    "email": "jane@example.com",
    "inquiryType": "service",
    "additionalNotes": "Context details about customer inquiry."
  },
  "message": "Hello, how can I build workflows?",
  "query": "Hello, how can I build workflows?",
  "timestamp": "2026-05-30T22:27:45.000Z",
  "history": [
    { "sender": "customer", "text": "Hello, how can I build workflows?", "timestamp": "2026-05-30T22:27:45.000Z" }
  ]
}`}
                </pre>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

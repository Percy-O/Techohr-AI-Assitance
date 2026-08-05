import express from "express";
import path from "path";
import fs from "fs/promises";
import { createServer as createViteServer } from "vite";
import { ChatSession, Message, WebhookConfig, CustomerInfo } from "./src/types";

const app = express();
const PORT = 3000;

app.use(express.json());

const DATA_DIR = path.join(process.cwd(), "data");
const CONFIG_FILE = path.join(DATA_DIR, "config.json");
const CHATS_FILE = path.join(DATA_DIR, "chats.json");

// Local cache variables
let cacheConfig: WebhookConfig = { webhookUrl: "", isActive: true };
let cacheChats: Record<string, ChatSession> = {};

// Ensure the data directory exists
async function ensureDataDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (err) {
    // Already exists or permission error
  }
}

// Config file utilities
async function loadConfig(): Promise<WebhookConfig> {
  await ensureDataDir();
  try {
    const data = await fs.readFile(CONFIG_FILE, "utf-8");
    const parsed = JSON.parse(data);
    cacheConfig = {
      webhookUrl: parsed.webhookUrl || "",
      isActive: typeof parsed.isActive === "boolean" ? parsed.isActive : true
    };
    return cacheConfig;
  } catch (err) {
    return cacheConfig; // Fallback to cache default
  }
}

async function saveConfig(config: WebhookConfig) {
  cacheConfig = config;
  await ensureDataDir();
  try {
    await fs.writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving webhook configuration:", err);
  }
}

// Chats file utilities
async function loadChats(): Promise<Record<string, ChatSession>> {
  await ensureDataDir();
  try {
    const data = await fs.readFile(CHATS_FILE, "utf-8");
    const parsed = JSON.parse(data);
    cacheChats = parsed || {};
    return cacheChats;
  } catch (err) {
    return cacheChats; // Fallback to current memory structure
  }
}

async function saveChats(chats: Record<string, ChatSession>) {
  cacheChats = chats;
  await ensureDataDir();
  try {
    await fs.writeFile(CHATS_FILE, JSON.stringify(chats, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving chat sessions to file:", err);
  }
}

// JSON Database Initialization
async function initStore() {
  await loadConfig();
  await loadChats();
  console.log("Local JSON datastore initialized.");
}

initStore();

/**
 * 
 * BACKEND API ROUTES
 * 
 */

// Basic healthcheck
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// GET current Webhook configurations
app.get("/api/config", async (req, res) => {
  const config = await loadConfig();
  res.json(config);
});

// POST to update Webhook config
app.post("/api/config", async (req, res) => {
  const { webhookUrl, isActive } = req.body;
  
  if (webhookUrl === undefined) {
    return res.status(400).json({ error: "Field 'webhookUrl' is required" });
  }

  const updated: WebhookConfig = {
    webhookUrl: webhookUrl.trim(),
    isActive: typeof isActive === "boolean" ? isActive : true
  };

  await saveConfig(updated);
  res.json({ success: true, config: updated });
});

// POST to create/start a chat session
app.post("/api/chats", async (req, res) => {
  const { customer } = req.body as { customer: CustomerInfo };

  if (!customer || !customer.name || !customer.email || !customer.inquiryType) {
    return res.status(400).json({ error: "Missing customer details (name, email, and inquiryType are required)." });
  }

  const chatId = `chat_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const systemMessage: Message = {
    id: `msg_sys_${Date.now()}`,
    sender: "system",
    text: `Conversation initialized. Welcome ${customer.name}, we will connect you to our service helper for category '${customer.inquiryType.toUpperCase()}'.`,
    timestamp: new Date().toISOString()
  };

  const newSession: ChatSession = {
    id: chatId,
    customer,
    messages: [systemMessage],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    webhookStatus: "idle"
  };

  const chats = await loadChats();
  chats[chatId] = newSession;
  await saveChats(chats);

  res.status(201).json(newSession);
});

// GET all chats for the Admin Panel
app.get("/api/chats", async (req, res) => {
  const chats = await loadChats();
  // Sort chats by updatedAt descending
  const sortedChats = Object.values(chats).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
  res.json(sortedChats);
});

// GET a specific chat session with history
app.get("/api/chats/:chatId", async (req, res) => {
  const { chatId } = req.params;
  const chats = await loadChats();
  const chat = chats[chatId];
  if (!chat) {
    return res.status(404).json({ error: "Chat session not found" });
  }
  res.json(chat);
});

// POST a new customer message & trigger Make.com webhook (either sync or async)
app.post("/api/chats/:chatId/messages", async (req, res) => {
  const { chatId } = req.params;
  const { text } = req.body;

  if (!text || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "Message text must be a valid non-empty string." });
  }

  const chats = await loadChats();
  const chat = chats[chatId];
  if (!chat) {
    return res.status(404).json({ error: "Chat session not found" });
  }

  // Create & append customer message
  const userMessage: Message = {
    id: `msg_cust_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
    sender: "customer",
    text: text.trim(),
    timestamp: new Date().toISOString()
  };

  chat.messages.push(userMessage);
  chat.updatedAt = new Date().toISOString();
  chat.webhookStatus = "pending";
  chat.errorDetails = undefined;

  const config = await loadConfig();

  // If webhook is not enabled or set up, append a helpful system advice
  if (!config.webhookUrl || !config.isActive) {
    chat.webhookStatus = "idle";
    chat.messages.push({
      id: `msg_sys_nowebhook_${Date.now()}`,
      sender: "system",
      text: "Notice: The business has not configured an active Make.com Webhook trigger. Replies are pending configuration.",
      timestamp: new Date().toISOString()
    });
    chats[chatId] = chat;
    await saveChats(chats);
    return res.json({ chat, directReply: null });
  }

  // Build the message history to pass to Make.com AI scenario
  const history = chat.messages
    .filter(m => m.sender !== "system")
    .map(m => ({
      sender: m.sender,
      text: m.text,
      timestamp: m.timestamp
    }));

  const payload = {
    chatId: chat.id,
    customer: chat.customer,
    message: userMessage.text,
    query: userMessage.text,
    timestamp: userMessage.timestamp,
    history: history
  };

  // Log payload for admin debugging
  chat.lastPayloadSent = JSON.stringify(payload, null, 2);
  chats[chatId] = chat;
  await saveChats(chats);

  // Send payload to Make.com Webhook with timeout safeguard
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000); // 15s timeout

    const webhookResponse = await fetch(config.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    clearTimeout(timeout);

    // Reload from file to avoid overwriting concurrently modified status from webhook postbacks
    const latestChats = await loadChats();
    const activeChat = latestChats[chatId] || chat;

    const responseText = await webhookResponse.text();
    activeChat.lastReplyReceived = `HTTP Status: ${webhookResponse.status}\nHeaders: ${JSON.stringify(Object.fromEntries(webhookResponse.headers.entries()), null, 2)}\n\nBody Output:\n${responseText}`;

    if (webhookResponse.ok) {
      activeChat.webhookStatus = "success";
      let botReplyText = "";

      // Look for response JSON keys
      try {
        const json = JSON.parse(responseText);
        botReplyText = json.reply || json.response || json.text || json.message || json.answer || json.content || json.output || json.result || "";
      } catch (e) {
        // Fallback: If returned content is plaintext and looks like a response, we extract it
        const trimmed = responseText.trim();
        if (trimmed && !trimmed.startsWith("<") && trimmed.length < 1500) {
          botReplyText = trimmed;
        }
      }

      let directReply: Message | null = null;
      if (botReplyText) {
        directReply = {
          id: `msg_bot_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
          sender: "bot",
          text: botReplyText,
          timestamp: new Date().toISOString()
        };
        activeChat.messages.push(directReply);
        activeChat.updatedAt = new Date().toISOString();
      }

      latestChats[chatId] = activeChat;
      await saveChats(latestChats);

      return res.json({ chat: activeChat, directReply });
    } else {
      activeChat.webhookStatus = "failed";
      activeChat.errorDetails = `Make.com Webhook returned status code ${webhookResponse.status}: ${responseText.substring(0, 400)}`;
      latestChats[chatId] = activeChat;
      await saveChats(latestChats);
      return res.json({ chat: activeChat, directReply: null });
    }
  } catch (err: any) {
    const latestChats = await loadChats();
    const activeChat = latestChats[chatId] || chat;

    activeChat.webhookStatus = "failed";
    activeChat.errorDetails = err.name === "AbortError" 
      ? "Connection to Make.com timed out after 15 seconds." 
      : `Network error reaching webhook: ${err.message || err}`;

    latestChats[chatId] = activeChat;
    await saveChats(latestChats);
    return res.json({ chat: activeChat, directReply: null });
  }
});

// POST async reply from Make.com to chatbot client
app.post("/api/webhook/reply", async (req, res) => {
  const { chatId, reply, text, message, response } = req.body;
  const replyText = reply || text || message || response;

  if (!chatId) {
    return res.status(400).json({ error: "Missing required 'chatId' parameter" });
  }

  if (!replyText || typeof replyText !== "string" || !replyText.trim()) {
    return res.status(400).json({ error: "Missing required 'reply' string text parameter in payload" });
  }

  const chats = await loadChats();
  const chat = chats[chatId];
  if (!chat) {
    return res.status(404).json({ error: `No active chat session found with ID '${chatId}'` });
  }

  const botAsyncMessage: Message = {
    id: `msg_bot_async_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
    sender: "bot",
    text: replyText.trim(),
    timestamp: new Date().toISOString()
  };

  chat.messages.push(botAsyncMessage);
  chat.updatedAt = new Date().toISOString();
  chat.webhookStatus = "success";
  chat.lastReplyReceived = `[Async Integration Reply Received]:\n${replyText.trim()}`;

  chats[chatId] = chat;
  await saveChats(chats);

  res.json({ success: true, message: "Async reply delivered in real-time." });
});

// POST to perform diagnostic test send
app.post("/api/test-webhook", async (req, res) => {
  const { webhookUrl } = req.body;
  if (!webhookUrl) {
    return res.status(400).json({ error: "'webhookUrl' is required for testing." });
  }

  const testPayload = {
    chatId: "chat_diag_test_1",
    customer: {
      name: "Diag Test Customer",
      email: "test@business.com",
      inquiryType: "general",
      additionalNotes: "Self-test trigger from Admin Dashboard."
    },
    message: "Diagnostic connection hello world test from Customer Chat Hub.",
    query: "Diagnostic connection hello world test from Customer Chat Hub.",
    timestamp: new Date().toISOString(),
    history: [
      { sender: "customer", text: "Diagnostic connection hello world test.", timestamp: new Date().toISOString() }
    ]
  };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(webhookUrl.trim(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testPayload),
      signal: controller.signal
    });

    clearTimeout(timeout);

    const status = response.status;
    const bodyText = await response.text();
    const headers = Object.fromEntries(response.headers.entries());

    res.json({
      success: response.ok,
      status,
      headers,
      body: bodyText
    });
  } catch (err: any) {
    res.json({
      success: false,
      error: err.name === "AbortError" ? "Request timed out after 10s" : err.message || "Fetch generic failure"
    });
  }
});

// GET statistics for admin dashboard
app.get("/api/admin/stats", async (req, res) => {
  const chats = await loadChats();
  const chatList = Object.values(chats);
  const totalChats = chatList.length;
  let totalMessages = 0;
  let successfulWebhooksCount = 0;
  let failedWebhooksCount = 0;

  chatList.forEach((c) => {
    totalMessages += c.messages.filter((m) => m.sender !== "system").length;
    if (c.webhookStatus === "success") {
      successfulWebhooksCount++;
    } else if (c.webhookStatus === "failed") {
      failedWebhooksCount++;
    }
  });

  res.json({
    totalChats,
    totalMessages,
    successfulWebhooksCount,
    failedWebhooksCount
  });
});


/**
 * 
 * FRONTEND BUILD & MIDDLEWARE
 * 
 */
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server successfully started on http://0.0.0.0:${PORT}`);
  });
}

startServer();

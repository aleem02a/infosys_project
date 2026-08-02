import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const conversationsFilePath = path.join(process.cwd(), "public", "data", "conversations.json");
const messagesFilePath = path.join(process.cwd(), "public", "data", "messages.json");

// Helper to read conversations JSON file
function getStoredConversations(): any[] {
  try {
    if (fs.existsSync(conversationsFilePath)) {
      const fileData = fs.readFileSync(conversationsFilePath, "utf8");
      return JSON.parse(fileData);
    }
  } catch (err) {
    console.error("Error reading conversations file:", err);
  }
  return [];
}

// Helper to write conversations JSON file
function saveStoredConversations(data: any[]): boolean {
  try {
    const dir = path.dirname(conversationsFilePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(conversationsFilePath, JSON.stringify(data, null, 2), "utf8");
    return true;
  } catch (err) {
    console.error("Error saving conversations file:", err);
    return false;
  }
}

// Helper to read messages JSON file
function getStoredMessagesMap(): Record<string, any[]> {
  try {
    if (fs.existsSync(messagesFilePath)) {
      const fileData = fs.readFileSync(messagesFilePath, "utf8");
      return JSON.parse(fileData);
    }
  } catch (err) {
    console.error("Error reading messages file:", err);
  }
  return {};
}

// Helper to write messages JSON file
function saveStoredMessagesMap(data: Record<string, any[]>): boolean {
  try {
    const dir = path.dirname(messagesFilePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(messagesFilePath, JSON.stringify(data, null, 2), "utf8");
    return true;
  } catch (err) {
    console.error("Error saving messages file:", err);
    return false;
  }
}

// ── GET /api/conversations ──
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const convId = searchParams.get("id");

  if (convId) {
    // Return specific conversation messages
    const messagesMap = getStoredMessagesMap();
    const msgs = messagesMap[convId] || [];
    return NextResponse.json({ success: true, id: convId, messages: msgs });
  }

  // Return all conversations list
  const conversations = getStoredConversations();
  return NextResponse.json({ success: true, conversations });
}

// ── POST /api/conversations ──
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, conversation, id, messages } = body;

    const conversations = getStoredConversations();
    const messagesMap = getStoredMessagesMap();

    if (action === "save_conversation" && conversation) {
      const existingIdx = conversations.findIndex((c) => c.id === conversation.id);
      if (existingIdx >= 0) {
        conversations[existingIdx] = { ...conversations[existingIdx], ...conversation };
      } else {
        conversations.unshift(conversation);
      }
      saveStoredConversations(conversations);

      if (messages && Array.isArray(messages)) {
        messagesMap[conversation.id] = messages;
        saveStoredMessagesMap(messagesMap);
      }

      return NextResponse.json({ success: true, conversation });
    }

    if (action === "save_messages" && id && Array.isArray(messages)) {
      messagesMap[id] = messages;
      saveStoredMessagesMap(messagesMap);

      // Update message count in conversation
      const convIdx = conversations.findIndex((c) => c.id === id);
      if (convIdx >= 0) {
        conversations[convIdx].messageCount = messages.length;
        conversations[convIdx].timestamp = new Date().toISOString();
        saveStoredConversations(conversations);
      }

      return NextResponse.json({ success: true, id, messageCount: messages.length });
    }

    return NextResponse.json({ success: false, error: "Invalid action or payload" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// ── PATCH /api/conversations ──
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, starred, pinned, archived } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Missing conversation ID" }, { status: 400 });
    }

    const conversations = getStoredConversations();
    const convIdx = conversations.findIndex((c) => c.id === id);

    if (convIdx >= 0) {
      if (typeof starred === "boolean") conversations[convIdx].starred = starred;
      if (typeof pinned === "boolean") conversations[convIdx].pinned = pinned;
      if (typeof archived === "boolean") conversations[convIdx].archived = archived;

      saveStoredConversations(conversations);
      return NextResponse.json({ success: true, conversation: conversations[convIdx] });
    }

    return NextResponse.json({ success: false, error: "Conversation not found" }, { status: 404 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// ── DELETE /api/conversations ──
export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ success: false, error: "Missing conversation ID" }, { status: 400 });
  }

  const conversations = getStoredConversations();
  const filtered = conversations.filter((c) => c.id !== id);
  saveStoredConversations(filtered);

  const messagesMap = getStoredMessagesMap();
  delete messagesMap[id];
  saveStoredMessagesMap(messagesMap);

  return NextResponse.json({ success: true, deletedId: id });
}

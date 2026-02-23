import express, { type Express } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { api } from "@shared/routes";
import { z } from "zod";
import { ensureCompatibleFormat, speechToText, openai } from "./replit_integrations/audio/client";
import { Buffer } from "node:buffer";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Allow large payload for audio data
  app.use(express.json({ limit: "50mb" }));

  setupAuth(app);

  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    next();
  };

  app.get(api.metrics.list.path, requireAuth, async (req, res) => {
    const metrics = await storage.getHealthMetrics(req.user.id);
    res.json(metrics);
  });

  app.post(api.metrics.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.metrics.create.input.parse(req.body);
      const metric = await storage.createHealthMetric({ ...input, userId: req.user.id });
      res.status(201).json(metric);
    } catch(err) {
      if (err instanceof z.ZodError) return res.status(400).json(err.errors);
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.get(api.family.get.path, requireAuth, async (req, res) => {
    if (!req.user.familyId) return res.status(404).json({ message: "No family" });
    const family = await storage.getFamily(req.user.familyId);
    if (!family) return res.status(404).json({ message: "Family not found" });
    const members = await storage.getFamilyMembers(family.id);
    res.json({ family, members });
  });

  app.post(api.family.create.path, requireAuth, async (req, res) => {
    const input = api.family.create.input.parse(req.body);
    const family = await storage.createFamily({ name: input.name, headId: req.user.id });
    await storage.updateUserFamily(req.user.id, family.id);
    res.status(201).json(family);
  });

  app.post(api.family.addMember.path, requireAuth, async (req, res) => {
    if (!req.user.familyId) return res.status(404).json({ message: "You don't have a family" });
    const input = api.family.addMember.input.parse(req.body);
    const targetUser = await storage.getUserByUsername(input.username);
    if (!targetUser) return res.status(404).json({ message: "User not found" });
    await storage.updateUserFamily(targetUser.id, req.user.familyId);
    res.json({ message: "User added" });
  });

  app.get(api.chat.conversations.path, requireAuth, async (req, res) => {
    const convs = await storage.getConversations(req.user.id);
    res.json(convs);
  });

  app.post(api.chat.createConversation.path, requireAuth, async (req, res) => {
    const input = api.chat.createConversation.input.parse(req.body);
    const conv = await storage.createConversation({ title: input.title, userId: req.user.id });
    res.status(201).json(conv);
  });

  app.get(api.chat.messages.path, requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    const conv = await storage.getConversation(id);
    if (!conv || conv.userId !== req.user.id) return res.status(404).json({ message: "Not found" });
    const msgs = await storage.getMessages(id);
    res.json(msgs);
  });

  app.post(api.chat.sendMessage.path, requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    const conv = await storage.getConversation(id);
    if (!conv || conv.userId !== req.user.id) return res.status(404).json({ message: "Not found" });

    const { content, audio } = req.body;
    let userText = content;

    if (audio) {
      const rawBuffer = Buffer.from(audio, "base64");
      const { buffer: audioBuffer, format: inputFormat } = await ensureCompatibleFormat(rawBuffer);
      userText = await speechToText(audioBuffer, inputFormat);
    }

    if (!userText) return res.status(400).json({ message: "No input provided" });

    await storage.createMessage({ conversationId: id, role: "user", content: userText });

    const history = await storage.getMessages(id);
    const messagesForAI = history.map(m => ({ role: m.role as "user" | "assistant", content: m.content }));

    messagesForAI.unshift({
      role: "system",
      content: "You are a health AI assistant. Help the user track their health metrics (blood pressure, weight, etc.) and give general wellness advice. Be conversational and empathetic."
    });

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    if (audio) {
      res.write(`data: ${JSON.stringify({ type: "user_transcript", data: userText })}\n\n`);
    }

    try {
      const isVoice = !!audio;
      const model = isVoice ? "gpt-audio" : "gpt-5.2";
      
      const stream = await openai.chat.completions.create({
        model: model,
        modalities: isVoice ? ["text", "audio"] : ["text"],
        ...(isVoice ? { audio: { voice: "alloy", format: "pcm16" } } : {}),
        messages: messagesForAI,
        stream: true,
      });

      let assistantText = "";

      for await (const chunk of stream) {
        const delta = chunk.choices?.[0]?.delta as any;
        if (!delta) continue;

        if (isVoice) {
          if (delta?.audio?.transcript) {
            assistantText += delta.audio.transcript;
            res.write(`data: ${JSON.stringify({ type: "transcript", data: delta.audio.transcript })}\n\n`);
          }
          if (delta?.audio?.data) {
            res.write(`data: ${JSON.stringify({ type: "audio", data: delta.audio.data })}\n\n`);
          }
        } else {
          if (delta?.content) {
            assistantText += delta.content;
            res.write(`data: ${JSON.stringify({ type: "transcript", data: delta.content })}\n\n`);
          }
        }
      }

      await storage.createMessage({ conversationId: id, role: "assistant", content: assistantText });

      res.write(`data: ${JSON.stringify({ type: "done", transcript: assistantText })}\n\n`);
      res.end();
    } catch(err) {
      console.error(err);
      res.write(`data: ${JSON.stringify({ type: "error", error: "Failed to process chat" })}\n\n`);
      res.end();
    }
  });

  return httpServer;
}

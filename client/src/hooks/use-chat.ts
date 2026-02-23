import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useState, useCallback } from "react";

export function useConversations() {
  const queryClient = useQueryClient();

  const { data: conversations = [], isLoading } = useQuery({
    queryKey: [api.chat.conversations.path],
    queryFn: async () => {
      const res = await fetch(api.chat.conversations.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch conversations");
      return api.chat.conversations.responses[200].parse(await res.json());
    },
  });

  const createMutation = useMutation({
    mutationFn: async (title: string) => {
      const res = await fetch(api.chat.createConversation.path, {
        method: api.chat.createConversation.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create conversation");
      return api.chat.createConversation.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.chat.conversations.path] }),
  });

  return { conversations, isLoading, createConversation: createMutation.mutateAsync, isCreating: createMutation.isPending };
}

export function useMessages(conversationId?: number) {
  const { data: messages = [], isLoading } = useQuery({
    queryKey: [api.chat.messages.path, conversationId],
    queryFn: async () => {
      if (!conversationId) return [];
      const url = buildUrl(api.chat.messages.path, { id: conversationId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch messages");
      return api.chat.messages.responses[200].parse(await res.json());
    },
    enabled: !!conversationId,
  });

  return { messages, isLoading };
}

// Hook to handle SSE streaming for standard text
export function useTextStream(conversationId?: number, onMessageComplete?: () => void) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState("");
  const queryClient = useQueryClient();

  const sendMessage = useCallback(async (content: string) => {
    if (!conversationId) return;
    setIsStreaming(true);
    setStreamedText("");

    try {
      const url = buildUrl(api.chat.sendMessage.path, { id: conversationId });
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
        credentials: "include",
      });

      if (!response.ok) throw new Error("Failed to send message");
      const reader = response.body?.getReader();
      if (!reader) throw new Error("No readable stream");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) {
              setStreamedText((prev) => prev + data.content);
            }
            if (data.done) {
              // Ensure we invalidate to get the final persisted messages from DB
              queryClient.invalidateQueries({ queryKey: [api.chat.messages.path, conversationId] });
              onMessageComplete?.();
              break;
            }
          } catch (err) {
            // Ignore parse errors on incomplete chunks
          }
        }
      }
    } catch (error) {
      console.error("Streaming error:", error);
    } finally {
      setIsStreaming(false);
    }
  }, [conversationId, queryClient, onMessageComplete]);

  return { sendMessage, streamedText, isStreaming };
}

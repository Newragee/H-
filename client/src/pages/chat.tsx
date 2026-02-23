import { useState, useEffect, useRef } from "react";
import { useConversations, useMessages, useTextStream } from "@/hooks/use-chat";
import { useVoiceRecorder, useVoiceStream } from "../../replit_integrations/audio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Mic, Square, MessageSquare, Plus, Bot, User } from "lucide-react";
import { format } from "date-fns";

export function ChatPage() {
  const { conversations, createConversation, isCreating } = useConversations();
  const [activeId, setActiveId] = useState<number | null>(null);
  
  // Set initial active conversation
  useEffect(() => {
    if (conversations.length > 0 && !activeId) {
      setActiveId(conversations[0].id);
    }
  }, [conversations, activeId]);

  const handleCreate = async () => {
    const chat = await createConversation(`Chat ${format(new Date(), "MMM d, h:mm a")}`);
    setActiveId(chat.id);
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-6">
      {/* Sidebar */}
      <div className="w-1/3 max-w-sm flex flex-col bg-card rounded-3xl border border-border/50 shadow-lg shadow-black/5 overflow-hidden hidden md:flex">
        <div className="p-4 border-b border-border/50 bg-secondary/20 flex items-center justify-between">
          <h3 className="font-display font-semibold">Conversations</h3>
          <Button size="icon" variant="ghost" onClick={handleCreate} isLoading={isCreating}>
            <Plus className="w-5 h-5" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {conversations.map(conv => (
            <button
              key={conv.id}
              onClick={() => setActiveId(conv.id)}
              className={`w-full flex items-center gap-3 p-3 text-left rounded-xl transition-colors ${activeId === conv.id ? "bg-primary/10 text-primary" : "hover:bg-secondary/50 text-foreground"}`}
            >
              <MessageSquare className="w-5 h-5 opacity-70" />
              <div className="flex-1 truncate text-sm font-medium">{conv.title}</div>
            </button>
          ))}
          {conversations.length === 0 && (
            <div className="p-4 text-center text-sm text-muted-foreground">No conversations yet</div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 bg-card rounded-3xl border border-border/50 shadow-lg shadow-black/5 flex flex-col overflow-hidden relative">
        {activeId ? (
          <ChatInterface conversationId={activeId} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 text-center">
            <Bot className="w-16 h-16 mb-4 opacity-20" />
            <h2 className="font-display text-xl font-medium text-foreground mb-2">Health Assistant AI</h2>
            <p className="max-w-md">Select or create a conversation to start chatting. You can use text or voice to describe your symptoms or ask health questions.</p>
            <Button className="mt-6 md:hidden" onClick={handleCreate} isLoading={isCreating}>Start Chat</Button>
          </div>
        )}
      </div>
    </div>
  );
}

function ChatInterface({ conversationId }: { conversationId: number }) {
  const { messages } = useMessages(conversationId);
  const [inputText, setInputText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  // Text Streaming
  const { sendMessage, streamedText, isStreaming: isTextStreaming } = useTextStream(conversationId);

  // Voice Streaming
  const recorder = useVoiceRecorder();
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceUserTranscript, setVoiceUserTranscript] = useState("");
  
  const voiceStream = useVoiceStream({
    onUserTranscript: (text) => setVoiceUserTranscript(text),
    onTranscript: (_, full) => setVoiceTranscript(full),
    onComplete: () => {
      setVoiceTranscript("");
      setVoiceUserTranscript("");
    }
  });

  const isStreaming = isTextStreaming || voiceStream.playbackState === "playing" || voiceTranscript.length > 0;

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamedText, voiceTranscript, voiceUserTranscript]);

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isStreaming) return;
    const text = inputText;
    setInputText("");
    await sendMessage(text);
  };

  const handleVoiceToggle = async () => {
    if (recorder.state === "recording") {
      const blob = await recorder.stopRecording();
      await voiceStream.streamVoiceResponse(`/api/chat/conversations/${conversationId}/messages`, blob);
    } else {
      await recorder.startRecording();
    }
  };

  return (
    <>
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6" ref={scrollRef}>
        {messages.map((msg, i) => (
          <MessageBubble key={i} role={msg.role} content={msg.content} />
        ))}
        
        {/* Optimistic Voice User Message */}
        {voiceUserTranscript && (
          <MessageBubble role="user" content={voiceUserTranscript} />
        )}
        
        {/* Streaming Assistant Message */}
        {isStreaming && (
          <MessageBubble 
            role="assistant" 
            content={streamedText || voiceTranscript} 
            isStreaming={true} 
          />
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-border/50 bg-background/50">
        <form onSubmit={handleSendText} className="flex gap-2">
          <Input 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 bg-card rounded-2xl"
            disabled={isStreaming || recorder.state === "recording"}
          />
          
          {inputText.trim() ? (
            <Button type="submit" size="icon" className="rounded-2xl shrink-0" disabled={isStreaming}>
              <Send className="w-5 h-5 ml-1" />
            </Button>
          ) : (
            <Button 
              type="button" 
              onClick={handleVoiceToggle}
              variant={recorder.state === "recording" ? "destructive" : "primary"}
              size="icon" 
              className={`rounded-2xl shrink-0 transition-all ${recorder.state === "recording" ? "animate-pulse" : ""}`}
              disabled={isStreaming}
            >
              {recorder.state === "recording" ? <Square className="w-5 h-5" fill="currentColor" /> : <Mic className="w-5 h-5" />}
            </Button>
          )}
        </form>
      </div>
    </>
  );
}

function MessageBubble({ role, content, isStreaming }: { role: string, content: string, isStreaming?: boolean }) {
  const isUser = role === "user";
  
  return (
    <div className={`flex gap-4 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${isUser ? "bg-primary/20 text-primary" : "bg-accent/20 text-accent"}`}>
        {isUser ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
      </div>
      <div className={`max-w-[80%] rounded-3xl p-4 shadow-sm ${
        isUser 
          ? "bg-primary text-primary-foreground rounded-tr-sm" 
          : "bg-card border border-border/50 rounded-tl-sm text-foreground leading-relaxed"
      }`}>
        {content ? content : (
          isStreaming && <div className="flex gap-1 py-2">
            <div className="w-2 h-2 rounded-full bg-current typing-dot" />
            <div className="w-2 h-2 rounded-full bg-current typing-dot" />
            <div className="w-2 h-2 rounded-full bg-current typing-dot" />
          </div>
        )}
      </div>
    </div>
  );
}

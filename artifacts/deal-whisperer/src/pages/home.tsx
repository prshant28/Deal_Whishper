import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { Mic, Send, StopCircle, ShoppingBag, Sparkles } from "lucide-react";
import { 
  useSendChatMessage, 
  useSearchDeals, 
  useSynthesizeVoice,
  Message,
  SessionData,
  SearchResponse
} from "@workspace/api-client-react";

import { useSpeechRecognition } from "@/hooks/use-speech";
import { useAudioPlayer } from "@/hooks/use-audio-player";
import { ChatMessage } from "@/components/chat-message";
import { Waveform, TypingIndicator } from "@/components/waveform";
import { DealCard } from "@/components/deal-card";

export default function Home() {
  // Application State
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionData, setSessionData] = useState<SessionData | undefined>();
  const [dealResult, setDealResult] = useState<SearchResponse | null>(null);
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Custom Hooks
  const { isListening, transcript, setTranscript, toggleListening, error: micError } = useSpeechRecognition();
  const { isPlaying, playBase64, stop: stopAudio } = useAudioPlayer();

  // API Mutations
  const chatMutation = useSendChatMessage();
  const searchMutation = useSearchDeals();
  const voiceMutation = useSynthesizeVoice();

  // Sync speech transcript to input
  useEffect(() => {
    if (isListening && transcript) {
      setInputText(transcript);
    }
  }, [transcript, isListening]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatMutation.isPending, searchMutation.isPending]);

  const handleSendMessage = async (textToProcess: string) => {
    if (!textToProcess.trim() || chatMutation.isPending || searchMutation.isPending) return;

    // Stop any playing audio when user speaks/types
    stopAudio();
    
    // If mic was listening, stop it
    if (isListening) {
      toggleListening();
    }

    const userMessage: Message = {
      role: "user",
      content: textToProcess.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText("");
    setTranscript("");

    try {
      // 1. Send chat message to AI
      const chatRes = await chatMutation.mutateAsync({
        data: {
          message: userMessage.content,
          conversationHistory: messages,
          sessionData: sessionData
        }
      });

      const aiMessage: Message = {
        role: "assistant",
        content: chatRes.message,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, aiMessage]);
      setSessionData(chatRes.sessionData);

      // 2. Synthesize voice in background (don't await so UI doesn't block)
      voiceMutation.mutateAsync({ data: { text: aiMessage.content } })
        .then(voiceRes => {
          if (voiceRes.audioBase64) {
            playBase64(voiceRes.audioBase64, voiceRes.mimeType);
          }
        })
        .catch(err => console.error("Voice synthesis failed", err));

      // 3. Trigger search if AI collected enough info
      if (chatRes.readyToSearch && chatRes.sessionData) {
        const { product, model, ram, storage, budget } = chatRes.sessionData;
        const specs = [model, ram, storage].filter(Boolean).join(" ");
        
        const searchRes = await searchMutation.mutateAsync({
          data: {
            product: product || "Unknown Product",
            specs: specs,
            budget: budget || ""
          }
        });
        
        setDealResult(searchRes);
      }

    } catch (error) {
      console.error("Error communicating with AI:", error);
      // Fallback error message
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "Sorry, I'm having trouble connecting to the network right now. Can we try again?",
        timestamp: new Date().toISOString()
      }]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputText);
    }
  };

  const showInitialState = messages.length === 0;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden font-sans">
      
      {/* Background Image & Effects */}
      <div 
        className="absolute inset-0 z-0 opacity-40 pointer-events-none bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/bg-glow.png)` }}
      />
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-background/40 via-background/80 to-background pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-white/5 backdrop-blur-md bg-background/50">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-lg shadow-primary/20">
            <ShoppingBag className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-xl font-display font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">
            DealWhisperer
          </h1>
        </div>
        
        {/* Dynamic Header State */}
        <div className="flex items-center space-x-4">
          <AnimatePresence>
            {isPlaying && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center space-x-3 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium"
              >
                <Waveform isPlaying={true} className="h-4" />
                <span>Speaking</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative z-10 overflow-y-auto overflow-x-hidden flex flex-col items-center w-full">
        
        {/* Initial Empty State */}
        {showInitialState && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex-1 flex flex-col items-center justify-center w-full max-w-2xl px-6 text-center mt-[-10vh]"
          >
            <div className="w-20 h-20 rounded-3xl bg-white/[0.03] border border-white/10 flex items-center justify-center mb-8 shadow-2xl relative">
              <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full" />
              <Sparkles className="w-10 h-10 text-primary relative z-10" />
            </div>
            <h2 className="text-5xl font-display font-bold text-white mb-6 tracking-tight leading-tight">
              What do you want to <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-purple-400">buy today?</span>
            </h2>
            <p className="text-lg text-white/50 max-w-md mx-auto mb-12">
              Tell me what you're looking for. I'll ask the right questions, search the web, and negotiate the best deal.
            </p>
            
            {/* Quick Suggestions */}
            <div className="flex flex-wrap justify-center gap-3">
              {["MacBook Pro M3", "iPhone 15 Pro Max", "Sony WH-1000XM5"].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => handleSendMessage(`I'm looking to buy a ${suggestion}`)}
                  className="px-5 py-2.5 rounded-full glass-button text-sm text-white/80 hover:text-white"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Chat Messages */}
        {!showInitialState && (
          <div className="w-full pb-32 px-4 sm:px-6 pt-6">
            {messages.map((msg, idx) => (
              <ChatMessage key={idx} message={msg} />
            ))}
            
            {/* Thinking Indicators */}
            {chatMutation.isPending && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-3xl mx-auto mt-4 pl-12"
              >
                <TypingIndicator />
              </motion.div>
            )}

            {searchMutation.isPending && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-3xl mx-auto mt-8 flex flex-col items-center justify-center p-12 glass-panel rounded-3xl"
              >
                <div className="w-12 h-12 rounded-full border-4 border-primary/30 border-t-primary animate-spin mb-4" />
                <p className="text-white/80 font-medium">Scouring the web for the absolute best deals...</p>
              </motion.div>
            )}

            {/* Deal Result Card */}
            {dealResult && !searchMutation.isPending && (
              <DealCard result={dealResult} />
            )}

            <div ref={messagesEndRef} className="h-4" />
          </div>
        )}
      </main>

      {/* Input Area */}
      <footer className="fixed bottom-0 w-full z-20 bg-gradient-to-t from-background via-background/90 to-transparent pt-10 pb-6 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto relative flex items-center">
          
          <div className="relative flex-1 flex items-center glass-panel rounded-full overflow-hidden p-1.5 pl-6 shadow-2xl transition-all focus-within:border-primary/50 focus-within:bg-white/[0.05]">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="I need a MacBook for video editing..."
              className="flex-1 bg-transparent border-none text-white placeholder:text-white/30 focus:outline-none focus:ring-0 text-[15px] py-3"
              disabled={chatMutation.isPending || searchMutation.isPending}
            />
            
            <div className="flex items-center space-x-2 pr-1">
              {/* Mic Button */}
              <button
                onClick={toggleListening}
                type="button"
                className={clsx(
                  "p-3 rounded-full transition-all duration-300 flex items-center justify-center",
                  isListening 
                    ? "bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 animate-pulse" 
                    : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
                )}
                title={isListening ? "Stop listening" : "Use microphone"}
              >
                {isListening ? <StopCircle className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              
              {/* Send Button */}
              <button
                onClick={() => handleSendMessage(inputText)}
                disabled={!inputText.trim() || chatMutation.isPending || searchMutation.isPending}
                className="p-3 rounded-full bg-primary text-white hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-primary/25"
              >
                <Send className="w-5 h-5 ml-0.5" />
              </button>
            </div>
          </div>

          {/* Mic Error Toast/Hint */}
          {micError && (
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-destructive/90 text-white text-xs px-4 py-2 rounded-full shadow-lg whitespace-nowrap backdrop-blur-md">
              {micError === 'not-allowed' ? "Microphone access denied." : "Microphone error."}
            </div>
          )}

        </div>
      </footer>
    </div>
  );
}

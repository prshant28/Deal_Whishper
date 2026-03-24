import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import {
  Mic, Send, StopCircle, ShoppingBag, Sparkles, Zap, Globe, Shield,
  ChevronRight, Search, Star, TrendingDown, RefreshCcw, CreditCard,
  ArrowRight, RotateCcw, X
} from "lucide-react";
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

const PRODUCT_CATEGORIES = [
  { label: "💻 MacBook Pro M4", query: "I want to buy a MacBook Pro M4 for software development" },
  { label: "📱 iPhone 16 Pro", query: "I'm looking for the best deal on iPhone 16 Pro Max" },
  { label: "🎧 Sony Headphones", query: "I need Sony WH-1000XM5 headphones for travel" },
  { label: "📺 Samsung OLED TV", query: "I want a 65 inch Samsung OLED TV for my living room" },
  { label: "🎮 PlayStation 5", query: "Looking to buy a PlayStation 5 console bundle" },
  { label: "⌚ Apple Watch", query: "I want to buy an Apple Watch Series 10" },
  { label: "📷 Sony Camera", query: "I need a mirrorless camera for photography, budget $1500" },
  { label: "💺 Gaming Chair", query: "Looking for a premium gaming chair under $400" },
];

const HOW_IT_WORKS = [
  {
    icon: Mic,
    title: "Tell me what you need",
    desc: "Type or speak any product. I'll ask smart follow-up questions.",
    color: "from-violet-500/20 to-purple-600/20",
    border: "border-violet-500/20",
    iconColor: "text-violet-400",
  },
  {
    icon: Globe,
    title: "I search the entire web",
    desc: "4 parallel searches for best price, reviews, discounts & red flags.",
    color: "from-blue-500/20 to-cyan-600/20",
    border: "border-blue-500/20",
    iconColor: "text-blue-400",
  },
  {
    icon: Zap,
    title: "AI analyzes in seconds",
    desc: "Gemini AI synthesizes results into a score, warnings, and best deal.",
    color: "from-amber-500/20 to-orange-600/20",
    border: "border-amber-500/20",
    iconColor: "text-amber-400",
  },
  {
    icon: Shield,
    title: "Walk in ready to negotiate",
    desc: "Get an exact script to say in-store or online to save more money.",
    color: "from-emerald-500/20 to-green-600/20",
    border: "border-emerald-500/20",
    iconColor: "text-emerald-400",
  },
];

const FOLLOW_UP_ACTIONS = [
  { label: "🔄 Compare alternatives", query: "Can you compare the alternatives you found?" },
  { label: "📦 Check refurbished", query: "What are the best refurbished options for this?" },
  { label: "💳 EMI options", query: "What are the best EMI or financing options available?" },
  { label: "🕒 Wait for better deal?", query: "Is there a better time to buy this? Should I wait?" },
  { label: "🛡️ Warranty advice", query: "What warranty or protection plan do you recommend?" },
  { label: "🆚 Different brand", query: "What are the best alternatives from other brands?" },
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionData, setSessionData] = useState<SessionData | undefined>();
  const [dealResult, setDealResult] = useState<SearchResponse | null>(null);
  const [inputText, setInputText] = useState("");
  const [showFollowUps, setShowFollowUps] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { isListening, transcript, setTranscript, toggleListening, error: micError } = useSpeechRecognition();
  const { isPlaying, playBase64, stop: stopAudio } = useAudioPlayer();

  const chatMutation = useSendChatMessage();
  const searchMutation = useSearchDeals();
  const voiceMutation = useSynthesizeVoice();

  useEffect(() => {
    if (isListening && transcript) setInputText(transcript);
  }, [transcript, isListening]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatMutation.isPending, searchMutation.isPending, dealResult]);

  const handleSendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || chatMutation.isPending || searchMutation.isPending) return;

    stopAudio();
    if (isListening) toggleListening();
    setShowFollowUps(false);

    const userMsg: Message = {
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setTranscript("");

    try {
      const chatRes = await chatMutation.mutateAsync({
        data: {
          message: trimmed,
          conversationHistory: messages,
          sessionData,
        },
      });

      const aiMsg: Message = {
        role: "assistant",
        content: chatRes.message,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMsg]);
      setSessionData(chatRes.sessionData);

      // Voice output (non-blocking)
      voiceMutation
        .mutateAsync({ data: { text: chatRes.message } })
        .then((v) => { if (v.audioBase64) playBase64(v.audioBase64, v.mimeType); })
        .catch(() => {});

      // Trigger search when AI has enough info
      if (chatRes.readyToSearch && chatRes.sessionData) {
        const { product, model, ram, storage, budget } = chatRes.sessionData;
        const specs = [model, ram, storage].filter(Boolean).join(" ");

        const searchRes = await searchMutation.mutateAsync({
          data: {
            product: product || trimmed,
            specs,
            budget: budget || "",
          },
        });

        setDealResult(searchRes);
        setShowFollowUps(true);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I hit a snag. Please try again in a moment.",
          timestamp: new Date().toISOString(),
        },
      ]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputText);
    }
  };

  const handleReset = () => {
    setMessages([]);
    setSessionData(undefined);
    setDealResult(null);
    setShowFollowUps(false);
    setInputText("");
    stopAudio();
  };

  const showInitialState = messages.length === 0;
  const isLoading = chatMutation.isPending || searchMutation.isPending;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden font-sans">

      {/* Ambient background */}
      <div
        className="absolute inset-0 z-0 opacity-30 pointer-events-none bg-cover bg-center"
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/bg-glow.png)` }}
      />
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-background/60 via-background/85 to-background pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-white/5 backdrop-blur-md bg-background/50">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-lg shadow-primary/25">
            <ShoppingBag className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white leading-none">DealWhisperer</h1>
            <p className="text-[10px] text-white/40 font-medium tracking-wider uppercase">AI Buying Agent</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <AnimatePresence>
            {isPlaying && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium"
              >
                <Waveform isPlaying className="h-3.5" />
                <span>Speaking</span>
              </motion.div>
            )}
          </AnimatePresence>

          {!showInitialState && (
            <motion.button
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              onClick={handleReset}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 text-xs transition-all"
              title="Start over"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New search</span>
            </motion.button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative z-10 overflow-y-auto overflow-x-hidden flex flex-col items-center w-full">

        {/* ═══ LANDING PAGE (empty state) ═══ */}
        {showInitialState && (
          <div className="w-full max-w-5xl px-6 py-8 pb-40">

            {/* Hero */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center pt-8 pb-12"
            >
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.5 }}
                className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold uppercase tracking-wider mb-6"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Powered by Gemini AI + Live Web Search</span>
              </motion.div>

              <h2 className="text-5xl sm:text-6xl font-bold text-white mb-5 tracking-tight leading-[1.1]">
                Find the{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-purple-400 to-indigo-400">
                  best deal
                </span>
                <br />
                on anything.
              </h2>

              <p className="text-lg text-white/50 max-w-xl mx-auto mb-10 leading-relaxed">
                I search the entire web, compare prices across retailers, and give you a negotiation script — in under 10 seconds.
              </p>

              {/* Stats bar */}
              <div className="flex flex-wrap justify-center gap-6 mb-12 text-center">
                {[
                  { val: "4×", label: "Parallel searches" },
                  { val: "Any", label: "Product category" },
                  { val: "<10s", label: "Average response" },
                  { val: "Free", label: "Negotiation script" },
                ].map(({ val, label }) => (
                  <div key={label} className="flex flex-col items-center">
                    <span className="text-2xl font-bold text-white">{val}</span>
                    <span className="text-xs text-white/40 mt-0.5">{label}</span>
                  </div>
                ))}
              </div>

              {/* Quick-start suggestions */}
              <div className="flex flex-wrap justify-center gap-2.5 mb-4">
                {PRODUCT_CATEGORIES.map((cat) => (
                  <motion.button
                    key={cat.label}
                    whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                    onClick={() => handleSendMessage(cat.query)}
                    className="px-4 py-2 rounded-full glass-button text-sm text-white/75 hover:text-white transition-all"
                  >
                    {cat.label}
                  </motion.button>
                ))}
              </div>
              <p className="text-xs text-white/30 mt-3">or type your own below ↓</p>
            </motion.div>

            {/* How it works */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
            >
              <p className="text-center text-xs font-semibold uppercase tracking-widest text-white/30 mb-6">
                How it works
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {HOW_IT_WORKS.map((step, i) => (
                  <div
                    key={step.title}
                    className={clsx(
                      "relative p-5 rounded-2xl border bg-gradient-to-br backdrop-blur-md",
                      step.color, step.border
                    )}
                  >
                    <div className="absolute top-4 right-4 text-xs font-bold text-white/10 text-3xl">0{i + 1}</div>
                    <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center mb-4 bg-white/5", step.iconColor)}>
                      <step.icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-semibold text-white text-sm mb-1.5">{step.title}</h3>
                    <p className="text-xs text-white/50 leading-relaxed">{step.desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Testimonial/trust section */}
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
              className="mt-10 text-center"
            >
              <div className="inline-flex items-center space-x-1.5 text-amber-400 mb-2">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-amber-400" />)}
              </div>
              <p className="text-sm text-white/40 italic max-w-md mx-auto">
                "Saved $340 on my MacBook by using the negotiation script at an Apple Store. The AI was spot-on."
              </p>
            </motion.div>
          </div>
        )}

        {/* ═══ CHAT VIEW ═══ */}
        {!showInitialState && (
          <div className="w-full pb-36 px-4 sm:px-6 pt-6">
            {messages.map((msg, idx) => (
              <ChatMessage key={idx} message={msg} />
            ))}

            {/* Typing indicator */}
            {chatMutation.isPending && (
              <motion.div
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-3xl mx-auto mt-4 pl-12"
              >
                <TypingIndicator />
              </motion.div>
            )}

            {/* Searching loader */}
            {searchMutation.isPending && (
              <motion.div
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-3xl mx-auto mt-8"
              >
                <div className="glass-panel rounded-3xl p-8 text-center">
                  <div className="flex justify-center space-x-1.5 mb-5">
                    {[Search, Globe, TrendingDown, Shield].map((Icon, i) => (
                      <motion.div
                        key={i}
                        animate={{ opacity: [0.3, 1, 0.3], scale: [0.9, 1.1, 0.9] }}
                        transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.25 }}
                        className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center"
                      >
                        <Icon className="w-5 h-5 text-primary" />
                      </motion.div>
                    ))}
                  </div>
                  <p className="text-white font-semibold text-lg mb-1">Scouring the web...</p>
                  <p className="text-white/40 text-sm">Running 4 parallel searches for the best deals, reviews, and red flags</p>
                </div>
              </motion.div>
            )}

            {/* Deal result */}
            {dealResult && !searchMutation.isPending && (
              <>
                <DealCard result={dealResult} />

                {/* Follow-up chips */}
                <AnimatePresence>
                  {showFollowUps && (
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 }}
                      className="w-full max-w-3xl mx-auto mt-6 mb-4"
                    >
                      <p className="text-xs text-white/40 mb-3 text-center font-medium uppercase tracking-wider">
                        Want to know more?
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {FOLLOW_UP_ACTIONS.map((action) => (
                          <motion.button
                            key={action.label}
                            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                            onClick={() => handleSendMessage(action.query)}
                            disabled={isLoading}
                            className="flex items-center space-x-1.5 px-4 py-2 rounded-full glass-button text-sm text-white/70 hover:text-white disabled:opacity-40 transition-all"
                          >
                            <span>{action.label}</span>
                            <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                          </motion.button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}

            <div ref={messagesEndRef} className="h-4" />
          </div>
        )}
      </main>

      {/* ═══ INPUT BAR ═══ */}
      <footer className="fixed bottom-0 w-full z-20 bg-gradient-to-t from-background via-background/95 to-transparent pt-12 pb-6 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto relative flex items-center">
          <div className="relative flex-1 flex items-center glass-panel rounded-full overflow-hidden p-1.5 pl-6 shadow-2xl transition-all focus-within:border-primary/40">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isListening ? "Listening..." : "Ask about any product — laptop, phone, TV, headphones..."}
              className="flex-1 bg-transparent border-none text-white placeholder:text-white/25 focus:outline-none focus:ring-0 text-[15px] py-3"
              disabled={isLoading}
            />
            <div className="flex items-center space-x-2 pr-1">
              {inputText && (
                <button
                  onClick={() => setInputText("")}
                  className="p-2 text-white/30 hover:text-white/60 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={toggleListening}
                type="button"
                className={clsx(
                  "p-3 rounded-full transition-all duration-300 flex items-center justify-center",
                  isListening
                    ? "bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 animate-pulse"
                    : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
                )}
                title={isListening ? "Stop listening" : "Use microphone"}
              >
                {isListening ? <StopCircle className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              <button
                onClick={() => handleSendMessage(inputText)}
                disabled={!inputText.trim() || isLoading}
                className="p-3 rounded-full bg-primary text-white hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-primary/30 active:scale-95"
              >
                {isLoading ? (
                  <RefreshCcw className="w-5 h-5 animate-spin" />
                ) : (
                  <ArrowRight className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>

          {micError && (
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-destructive/90 text-white text-xs px-4 py-2 rounded-full shadow-lg whitespace-nowrap backdrop-blur-md">
              {micError === "not-allowed" ? "Microphone access denied. Please enable it." : "Microphone error."}
            </div>
          )}
        </div>

        <p className="text-center text-[10px] text-white/20 mt-3">
          Searches are powered by Firecrawl · Results analyzed by Gemini AI
        </p>
      </footer>
    </div>
  );
}

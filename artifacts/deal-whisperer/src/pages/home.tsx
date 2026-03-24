import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import {
  Mic, Send, StopCircle, ShoppingBag, Sparkles, Zap, Globe, Shield,
  Search, Star, TrendingDown, RefreshCcw, ArrowRight, RotateCcw, X,
  Cpu, Tv, Headphones, Gamepad2, Watch, Camera, ChevronRight, Check,
  Laptop, Smartphone, Package, DollarSign, BadgePercent, Bot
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
import { DealCard } from "@/components/deal-card";

/* ─── PRODUCT CATEGORIES ─── */
const PRODUCT_CATEGORIES = [
  { icon: Laptop,      label: "Laptop",          emoji: "💻", query: "I want to buy a laptop",             color: "from-violet-500/20 to-purple-600/20",  border: "border-violet-500/20",  iconColor: "text-violet-400" },
  { icon: Smartphone,  label: "Smartphone",       emoji: "📱", query: "I'm looking for a new smartphone",  color: "from-blue-500/20 to-cyan-500/20",      border: "border-blue-500/20",    iconColor: "text-blue-400" },
  { icon: Tv,          label: "TV / Monitor",     emoji: "📺", query: "I want to buy a new TV or monitor", color: "from-cyan-500/20 to-teal-500/20",      border: "border-cyan-500/20",    iconColor: "text-cyan-400" },
  { icon: Headphones,  label: "Headphones",       emoji: "🎧", query: "I need new headphones or earbuds",  color: "from-pink-500/20 to-rose-500/20",      border: "border-pink-500/20",    iconColor: "text-pink-400" },
  { icon: Gamepad2,    label: "Gaming Console",   emoji: "🎮", query: "I want to buy a gaming console",    color: "from-green-500/20 to-emerald-500/20",  border: "border-green-500/20",   iconColor: "text-green-400" },
  { icon: Watch,       label: "Smartwatch",       emoji: "⌚", query: "I want to buy a smartwatch",        color: "from-amber-500/20 to-orange-500/20",   border: "border-amber-500/20",   iconColor: "text-amber-400" },
  { icon: Camera,      label: "Camera",           emoji: "📷", query: "I need a new camera",               color: "from-indigo-500/20 to-blue-600/20",    border: "border-indigo-500/20",  iconColor: "text-indigo-400" },
  { icon: Cpu,         label: "PC / Components",  emoji: "🖥️", query: "I want to build or buy a PC",       color: "from-red-500/20 to-rose-600/20",       border: "border-red-500/20",     iconColor: "text-red-400" },
];

const STEPS = [
  { icon: Mic,         label: "Tell me what you want",   desc: "Type or speak, or pick a category below" },
  { icon: Search,      label: "I ask smart questions",   desc: "Choose from options — no typing needed"   },
  { icon: Globe,       label: "4 parallel web searches", desc: "Prices, reviews, deals & red flags"       },
  { icon: Shield,      label: "Walk in ready to win",    desc: "Score, red flags & negotiation script"    },
];

const TRUST_BADGES = [
  { icon: BadgePercent, label: "4× Parallel Searches", sub: "Best price + reviews + deals + risks" },
  { icon: Zap,          label: "Under 15 Seconds",      sub: "Average full analysis time"           },
  { icon: DollarSign,   label: "Free to Use",           sub: "No account, no credit card"           },
  { icon: Package,      label: "Any Product",           sub: "Laptops, phones, TVs, furniture..."   },
];

const FOLLOW_UPS = [
  { emoji: "🔄", label: "Compare alternatives",  query: "Can you compare the alternatives you found in more detail?" },
  { emoji: "📦", label: "Refurbished options",   query: "What are the best refurbished / open-box options for this?" },
  { emoji: "💳", label: "EMI / financing",        query: "What are the best EMI or buy-now-pay-later options?"        },
  { emoji: "🕒", label: "Should I wait?",         query: "Is there a better time to buy this? Price drop expected?"   },
  { emoji: "🛡️", label: "Warranty advice",        query: "What warranty or protection plan do you recommend?"         },
  { emoji: "🆚", label: "Alternative brands",    query: "What are the best alternatives from competing brands?"       },
];

/* ─── ANIMATED TYPING DOTS ─── */
function TypingDots() {
  return (
    <div className="flex space-x-1 items-center py-1">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="w-2 h-2 rounded-full bg-primary/60"
          animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.18 }}
        />
      ))}
    </div>
  );
}

/* ─── CHAT BUBBLE ─── */
function ChatBubble({ role, content }: { role: "user" | "assistant"; content: string }) {
  const isUser = role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3 }}
      className={clsx("flex items-end gap-2.5 max-w-3xl mx-auto mb-4", isUser ? "flex-row-reverse" : "flex-row")}
    >
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-lg shadow-primary/30">
          <Bot className="w-4 h-4 text-white" />
        </div>
      )}
      <div
        className={clsx(
          "px-5 py-3.5 text-[15px] leading-relaxed max-w-[85%]",
          isUser
            ? "bg-gradient-to-br from-primary to-indigo-600 text-white rounded-3xl rounded-br-sm shadow-lg shadow-primary/30"
            : "glass-panel text-white/90 rounded-3xl rounded-tl-sm"
        )}
      >
        <p className="whitespace-pre-wrap">{content}</p>
      </div>
    </motion.div>
  );
}

/* ─── CHOICE BUTTONS ─── */
function ChoiceButtons({
  choices,
  onSelect,
  disabled,
}: {
  choices: string[];
  onSelect: (choice: string) => void;
  disabled: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.35 }}
      className="max-w-3xl mx-auto mb-4 ml-10"
    >
      <div className="flex flex-wrap gap-2">
        {choices.map((choice, i) => (
          <motion.button
            key={choice}
            initial={{ opacity: 0, scale: 0.93 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.05 * i }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => !disabled && onSelect(choice)}
            disabled={disabled}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl glass-button text-sm text-white/80 hover:text-white hover:border-primary/40 hover:bg-primary/10 disabled:opacity-40 disabled:cursor-not-allowed transition-all group"
          >
            <span className="w-5 h-5 rounded-full bg-white/10 group-hover:bg-primary/30 flex items-center justify-center text-[11px] font-bold text-white/60 group-hover:text-white flex-shrink-0 transition-all">
              {i + 1}
            </span>
            <span>{choice}</span>
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}

/* ─── SEARCH LOADER ─── */
function SearchLoader() {
  const steps = ["Searching Amazon & Best Buy...", "Finding reviews & comparisons...", "Hunting discounts & coupons...", "Checking for known issues..."];
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % steps.length), 2200);
    return () => clearInterval(t);
  }, []);
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-3xl mx-auto mt-6"
    >
      <div className="glass-panel rounded-3xl p-8 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-indigo-500/5 pointer-events-none" />
        <div className="flex justify-center space-x-2 mb-6">
          {[Search, Globe, TrendingDown, Shield].map((Icon, i) => (
            <motion.div
              key={i}
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.9, 1.15, 0.9], y: [0, -4, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.3 }}
              className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center"
            >
              <Icon className="w-5 h-5 text-primary" />
            </motion.div>
          ))}
        </div>
        <p className="text-white font-bold text-xl mb-2">Scouring the web...</p>
        <AnimatePresence mode="wait">
          <motion.p
            key={step}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="text-white/50 text-sm"
          >
            {steps[step]}
          </motion.p>
        </AnimatePresence>
        <div className="flex justify-center mt-5 gap-1">
          {steps.map((_, i) => (
            <div
              key={i}
              className={clsx("h-1 rounded-full transition-all duration-500", i === step ? "w-6 bg-primary" : "w-1.5 bg-white/10")}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ─── MAIN PAGE ─── */
export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [lastChoices, setLastChoices] = useState<string[]>([]);
  const [sessionData, setSessionData] = useState<SessionData | undefined>();
  const [dealResult, setDealResult] = useState<SearchResponse | null>(null);
  const [inputText, setInputText] = useState("");
  const [showFollowUps, setShowFollowUps] = useState(false);
  const [choicesUsed, setChoicesUsed] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
  }, [messages, chatMutation.isPending, searchMutation.isPending, dealResult, lastChoices]);

  const handleSend = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || chatMutation.isPending || searchMutation.isPending) return;

    stopAudio();
    if (isListening) toggleListening();
    setShowFollowUps(false);
    setLastChoices([]);
    setChoicesUsed(false);

    const userMsg: Message = { role: "user", content: trimmed, timestamp: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setTranscript("");

    try {
      const chatRes = await chatMutation.mutateAsync({
        data: { message: trimmed, conversationHistory: messages, sessionData },
      });

      const aiMsg: Message = { role: "assistant", content: chatRes.message, timestamp: new Date().toISOString() };
      setMessages((prev) => [...prev, aiMsg]);
      setSessionData(chatRes.sessionData);

      if (chatRes.choices && chatRes.choices.length > 0 && !chatRes.readyToSearch) {
        setLastChoices(chatRes.choices);
      }

      // Non-blocking voice
      voiceMutation.mutateAsync({ data: { text: chatRes.message } })
        .then((v) => { if (v.audioBase64) playBase64(v.audioBase64, v.mimeType); })
        .catch(() => {});

      if (chatRes.readyToSearch && chatRes.sessionData) {
        const { product, model, ram, storage, budget } = chatRes.sessionData;
        const specs = [model, ram, storage].filter(Boolean).join(" ");
        const searchRes = await searchMutation.mutateAsync({
          data: { product: product || trimmed, specs, budget: budget || "" },
        });
        setDealResult(searchRes);
        setShowFollowUps(true);
        setLastChoices([]);
      }
    } catch {
      setMessages((prev) => [...prev, {
        role: "assistant",
        content: "Sorry, something went wrong. Please try again in a moment.",
        timestamp: new Date().toISOString(),
      }]);
    }
  }, [chatMutation, searchMutation, messages, sessionData, isListening, toggleListening, stopAudio, playBase64, setTranscript, voiceMutation]);

  const handleChoiceSelect = (choice: string) => {
    setChoicesUsed(true);
    handleSend(choice);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(inputText); }
  };

  const handleReset = () => {
    setMessages([]); setSessionData(undefined); setDealResult(null);
    setShowFollowUps(false); setInputText(""); setLastChoices([]); stopAudio();
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const isLoading = chatMutation.isPending || searchMutation.isPending;
  const showLanding = messages.length === 0;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden">

      {/* ── Animated background orbs ── */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[10%] w-[600px] h-[600px] rounded-full bg-primary/8 blur-[120px] animate-pulse" style={{ animationDuration: "8s" }} />
        <div className="absolute bottom-[-10%] right-[5%] w-[500px] h-[500px] rounded-full bg-indigo-500/6 blur-[100px] animate-pulse" style={{ animationDuration: "12s", animationDelay: "2s" }} />
        <div className="absolute top-[40%] left-[60%] w-[300px] h-[300px] rounded-full bg-purple-600/5 blur-[80px] animate-pulse" style={{ animationDuration: "10s", animationDelay: "4s" }} />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(147,51,234,0.06),transparent)]" />
      </div>

      {/* ── Header ── */}
      <header className="relative z-10 flex items-center justify-between px-5 py-3.5 border-b border-white/[0.06] backdrop-blur-xl bg-background/70">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-lg shadow-primary/30">
            <ShoppingBag className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[15px] font-bold tracking-tight text-white leading-none">DealWhisperer</h1>
              <span className="px-1.5 py-0.5 rounded-md bg-primary/20 text-primary text-[9px] font-bold uppercase tracking-wider border border-primary/20">AI</span>
            </div>
            <p className="text-[10px] text-white/35 font-medium tracking-wider uppercase mt-0.5">Your AI Buying Agent</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <AnimatePresence>
            {isPlaying && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                </span>
                <span>Speaking</span>
              </motion.div>
            )}
          </AnimatePresence>

          {!showLanding && (
            <motion.button
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/8 text-white/50 hover:text-white hover:bg-white/10 text-xs transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New search</span>
            </motion.button>
          )}
        </div>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 relative z-10 overflow-y-auto overflow-x-hidden flex flex-col items-center w-full">

        {/* ════ LANDING PAGE ════ */}
        <AnimatePresence>
          {showLanding && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-5xl px-5 py-10 pb-44"
            >
              {/* Hero */}
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
                className="text-center mb-14"
              >
                <motion.div
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.1, duration: 0.5 }}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-primary text-xs font-semibold uppercase tracking-wider mb-8"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Powered by Gemini AI + Firecrawl Live Search</span>
                </motion.div>

                <h2 className="text-[3.5rem] sm:text-[4.5rem] font-extrabold text-white mb-5 tracking-tight leading-[1.05]">
                  Find the{" "}
                  <span className="relative inline-block">
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-violet-400 to-indigo-400">
                      best deal
                    </span>
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ delay: 0.5, duration: 0.6 }}
                      className="absolute bottom-1 left-0 w-full h-[3px] rounded-full bg-gradient-to-r from-primary/60 to-indigo-400/60 origin-left"
                    />
                  </span>
                  <br className="hidden sm:block" />
                  {" "}on anything.
                </h2>

                <p className="text-lg text-white/45 max-w-xl mx-auto mb-12 leading-relaxed">
                  I search the entire web across Amazon, Best Buy, Walmart and more — then give you a negotiation script, in seconds.
                </p>

                {/* Trust badges */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto mb-14">
                  {TRUST_BADGES.map(({ icon: Icon, label, sub }) => (
                    <div key={label} className="glass-panel rounded-2xl p-4 text-center group hover:border-white/15 transition-all">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-2.5 group-hover:bg-primary/20 transition-all">
                        <Icon className="w-4.5 h-4.5 text-primary" />
                      </div>
                      <p className="text-white font-bold text-sm mb-0.5">{label}</p>
                      <p className="text-white/40 text-[11px] leading-snug">{sub}</p>
                    </div>
                  ))}
                </div>

                {/* Section label */}
                <p className="text-xs font-semibold uppercase tracking-widest text-white/25 mb-4">
                  Quick start — pick a category
                </p>

                {/* Product category grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto mb-5">
                  {PRODUCT_CATEGORIES.map((cat, i) => (
                    <motion.button
                      key={cat.label}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.05 * i, duration: 0.4 }}
                      whileHover={{ scale: 1.04, y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleSend(cat.query)}
                      className={clsx(
                        "relative p-4 rounded-2xl border bg-gradient-to-br backdrop-blur-md text-left group cursor-pointer transition-all hover:border-white/20",
                        cat.color, cat.border
                      )}
                    >
                      <div className={clsx("w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform", cat.iconColor)}>
                        <cat.icon className="w-4.5 h-4.5" />
                      </div>
                      <p className="text-white/85 font-semibold text-sm">{cat.label}</p>
                    </motion.button>
                  ))}
                </div>
                <p className="text-xs text-white/25 mt-2">or type anything below ↓</p>
              </motion.div>

              {/* How it works */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.6 }}
              >
                <p className="text-center text-xs font-semibold uppercase tracking-widest text-white/25 mb-5">
                  How it works
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 relative">
                  {STEPS.map((step, i) => (
                    <div key={step.label} className="relative glass-panel rounded-2xl p-5 hover:border-white/15 transition-all group">
                      <div className="absolute top-3 right-3 text-4xl font-extrabold text-white/[0.04] select-none">
                        0{i + 1}
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center mb-3 group-hover:bg-primary/15 transition-all">
                        <step.icon className="w-5 h-5 text-primary/70 group-hover:text-primary transition-all" />
                      </div>
                      <h3 className="font-semibold text-white/90 text-sm mb-1.5">{step.label}</h3>
                      <p className="text-xs text-white/45 leading-relaxed">{step.desc}</p>
                      {i < STEPS.length - 1 && (
                        <div className="hidden lg:flex absolute top-1/2 -right-1.5 -translate-y-1/2 z-10">
                          <ChevronRight className="w-4 h-4 text-white/10" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Social proof */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-6 text-center"
              >
                <div className="glass-panel rounded-2xl p-5 max-w-sm">
                  <div className="flex items-center gap-1 text-amber-400 mb-2 justify-center">
                    {[...Array(5)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />)}
                  </div>
                  <p className="text-sm text-white/50 italic leading-relaxed">
                    "Saved $340 on my MacBook using the negotiation script at an Apple Store. The AI was spot-on."
                  </p>
                  <p className="text-xs text-white/25 mt-2">— Rahul M., Software Engineer</p>
                </div>
                <div className="glass-panel rounded-2xl p-5 max-w-sm">
                  <div className="flex items-center gap-1 text-amber-400 mb-2 justify-center">
                    {[...Array(5)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />)}
                  </div>
                  <p className="text-sm text-white/50 italic leading-relaxed">
                    "Found a PS5 bundle $80 cheaper than everywhere else. The red flag about the seller was spot-on too."
                  </p>
                  <p className="text-xs text-white/25 mt-2">— Priya K., Student</p>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ════ CHAT VIEW ════ */}
        {!showLanding && (
          <div className="w-full pb-38 px-4 sm:px-5 pt-6">

            {/* Progress bar */}
            <div className="max-w-3xl mx-auto mb-6">
              <div className="flex items-center gap-2.5 px-4 py-2.5 glass-panel rounded-full w-fit mx-auto">
                {STEPS.map((s, i) => {
                  const done = i === 0 || (i === 1 && messages.length > 2) || (i === 2 && searchMutation.isPending) || (i === 3 && !!dealResult);
                  const active = (i === 0 && messages.length <= 2) || (i === 1 && messages.length > 2 && !searchMutation.isPending && !dealResult) || (i === 2 && searchMutation.isPending) || (i === 3 && !!dealResult);
                  return (
                    <div key={s.label} className="flex items-center gap-2">
                      <div className={clsx(
                        "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all",
                        active ? "bg-primary/20 text-primary border border-primary/30" : done ? "text-white/30" : "text-white/15"
                      )}>
                        {done && !active ? <Check className="w-3 h-3" /> : <s.icon className="w-3 h-3" />}
                        <span className="hidden sm:inline">{s.label}</span>
                      </div>
                      {i < STEPS.length - 1 && <div className="w-3 h-px bg-white/10" />}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Messages */}
            {messages.map((msg, idx) => (
              <ChatBubble key={idx} role={msg.role as "user" | "assistant"} content={msg.content} />
            ))}

            {/* Typing indicator */}
            {chatMutation.isPending && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-3xl mx-auto mb-4 flex items-end gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-lg shadow-primary/30 flex-shrink-0">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="glass-panel px-5 py-3.5 rounded-3xl rounded-tl-sm">
                  <TypingDots />
                </div>
              </motion.div>
            )}

            {/* Choice buttons (show after last AI message) */}
            {!chatMutation.isPending && !searchMutation.isPending && lastChoices.length > 0 && (
              <ChoiceButtons
                choices={lastChoices}
                onSelect={handleChoiceSelect}
                disabled={isLoading}
              />
            )}

            {/* Search loader */}
            {searchMutation.isPending && <SearchLoader />}

            {/* Deal result */}
            {dealResult && !searchMutation.isPending && (
              <>
                <DealCard result={dealResult} />

                <AnimatePresence>
                  {showFollowUps && (
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 }}
                      className="w-full max-w-3xl mx-auto mt-5 mb-4"
                    >
                      <p className="text-[11px] text-white/30 mb-3 text-center font-semibold uppercase tracking-widest">
                        Want to dig deeper?
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {FOLLOW_UPS.map((f) => (
                          <motion.button
                            key={f.label}
                            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                            onClick={() => handleSend(f.query)}
                            disabled={isLoading}
                            className="flex items-center gap-2 px-4 py-2 rounded-full glass-button text-sm text-white/60 hover:text-white disabled:opacity-40 transition-all"
                          >
                            <span>{f.emoji}</span>
                            <span>{f.label}</span>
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

      {/* ── INPUT BAR ── */}
      <footer className="fixed bottom-0 w-full z-20">
        <div className="bg-gradient-to-t from-background via-background/98 to-transparent pt-8 pb-5 px-4 sm:px-5">
          <div className="max-w-3xl mx-auto relative">
            <div className="flex items-center glass-panel rounded-2xl overflow-hidden p-1.5 pl-5 focus-within:border-primary/30 transition-all shadow-2xl shadow-black/50">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isListening ? "Listening..." : showLanding ? "Ask about any product — laptop, phone, TV, gaming..." : "Type a reply or pick an option above..."}
                className="flex-1 bg-transparent border-none text-white/90 placeholder:text-white/20 focus:outline-none focus:ring-0 text-[15px] py-3"
                disabled={isLoading}
                autoComplete="off"
              />
              <div className="flex items-center gap-1.5 pr-1">
                {inputText && (
                  <button onClick={() => setInputText("")} className="p-2 text-white/25 hover:text-white/60 transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={toggleListening}
                  className={clsx(
                    "p-3 rounded-xl transition-all duration-300",
                    isListening
                      ? "bg-rose-500/20 text-rose-400 hover:bg-rose-500/30"
                      : "bg-white/5 text-white/40 hover:bg-white/10 hover:text-white"
                  )}
                >
                  {isListening ? <StopCircle className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                <button
                  onClick={() => handleSend(inputText)}
                  disabled={!inputText.trim() || isLoading}
                  className="p-3 rounded-xl bg-primary text-white hover:bg-primary/90 disabled:opacity-35 disabled:cursor-not-allowed transition-all shadow-lg shadow-primary/30 active:scale-95"
                >
                  {isLoading ? <RefreshCcw className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {micError && (
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-rose-500/90 text-white text-xs px-4 py-2 rounded-full shadow-lg whitespace-nowrap backdrop-blur-md">
                {micError === "not-allowed" ? "Microphone access denied — please enable it in browser settings" : "Microphone error."}
              </div>
            )}
          </div>

          <p className="text-center text-[10px] text-white/15 mt-3">
            Searches powered by Firecrawl · Analysis by Gemini AI · Prices may vary
          </p>
        </div>
      </footer>
    </div>
  );
}

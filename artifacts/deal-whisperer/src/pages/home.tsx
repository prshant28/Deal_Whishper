import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import {
  Mic, StopCircle, ShoppingBag, ArrowRight, RotateCcw, X,
  RefreshCcw, Bot, Check, ChevronRight, ExternalLink,
  Zap, Globe, Shield, Search, Sparkles
} from "lucide-react";
import {
  useSendChatMessage, useSearchDeals, useSynthesizeVoice,
  Message, SessionData, SearchResponse
} from "@workspace/api-client-react";
import { useSpeechRecognition } from "@/hooks/use-speech";
import { useAudioPlayer } from "@/hooks/use-audio-player";
import { PriceGrid } from "@/components/deal-card";

/* ─── constants ─────────────────────────────────────────── */
const SIDEBAR_LABELS = ["SEARCH", "COMPARE", "DEALS", "PRICES", "SAVE"];

const CATEGORIES = [
  { label: "LAPTOP",          query: "I want to buy a laptop" },
  { label: "SMARTPHONE",     query: "I'm looking for a new smartphone" },
  { label: "TV / MONITOR",   query: "I want to buy a new TV or monitor" },
  { label: "HEADPHONES",     query: "I need new headphones or earbuds" },
  { label: "GAMING CONSOLE", query: "I want to buy a gaming console" },
  { label: "SMARTWATCH",     query: "I want to buy a smartwatch" },
  { label: "CAMERA",         query: "I need a new camera" },
  { label: "PC / DESKTOP",   query: "I want to build or buy a PC" },
];

const FOLLOW_UPS = [
  { label: "Compare Alternatives",  query: "Can you compare the alternatives in more detail?" },
  { label: "Refurbished Options",   query: "What are the best refurbished options for this?" },
  { label: "EMI / Financing",       query: "What are the best EMI or financing options?" },
  { label: "Should I Wait?",        query: "Is there a better time to buy this?" },
  { label: "Warranty Advice",       query: "What warranty or protection plan do you recommend?" },
  { label: "Other Brands",          query: "What are the best alternatives from other brands?" },
];

/* ─── sub-components ─────────────────────────────────────── */

function LiveBadge({ text }: { text: string }) {
  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.04] text-[10px] font-bold uppercase tracking-widest text-white/60">
      <span className="live-dot" />
      {text}
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex gap-1 items-center py-1 px-1">
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-white/40"
          animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </div>
  );
}

function AiBubble({ content }: { content: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="flex items-end gap-3 mb-5"
    >
      <div className="w-7 h-7 rounded-full bg-white/8 border border-white/10 flex items-center justify-center flex-shrink-0">
        <Bot className="w-3.5 h-3.5 text-white/50" />
      </div>
      <div className="glass-panel rounded-2xl rounded-tl-sm px-4 py-3 max-w-[78%] text-sm text-white/80 leading-relaxed">
        {content}
      </div>
    </motion.div>
  );
}

function UserBubble({ content }: { content: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="flex items-end gap-3 mb-5 flex-row-reverse"
    >
      <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center flex-shrink-0">
        <span className="text-[10px] font-bold text-primary">U</span>
      </div>
      <div className="bg-primary/10 border border-primary/20 rounded-2xl rounded-br-sm px-4 py-3 max-w-[78%] text-sm text-white/90 leading-relaxed">
        {content}
      </div>
    </motion.div>
  );
}

/* Choices panel — numbered option buttons */
function ChoicePanel({
  choices, onSelect, disabled,
}: { choices: string[]; onSelect: (c: string) => void; disabled: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="ml-10 mb-6 flex flex-wrap gap-2"
    >
      {choices.map((c, i) => (
        <motion.button
          key={c}
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.04 * i }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => !disabled && onSelect(c)}
          disabled={disabled}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/8 bg-white/[0.03] hover:border-primary/35 hover:bg-primary/8 text-[13px] text-white/65 hover:text-white/90 transition-all disabled:opacity-35 disabled:cursor-not-allowed group"
        >
          <span className="w-4.5 h-4.5 rounded-full bg-white/6 group-hover:bg-primary/25 flex items-center justify-center text-[10px] font-bold text-white/40 group-hover:text-primary/80 flex-shrink-0 transition-all">
            {i + 1}
          </span>
          {c}
        </motion.button>
      ))}
    </motion.div>
  );
}

/* Running summary of user answers */
function AnswersSummary({ answers }: { answers: { q: string; a: string }[] }) {
  if (answers.length === 0) return null;
  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}
      className="mb-6 p-4 rounded-2xl border border-white/[0.06] bg-white/[0.02]"
    >
      <p className="text-[10px] font-bold uppercase tracking-widest text-white/25 mb-3">Your Selections</p>
      <div className="flex flex-wrap gap-2">
        {answers.map((a, i) => (
          <div
            key={i}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/8 border border-primary/15 text-[12px]"
          >
            <Check className="w-3 h-3 text-primary/60 flex-shrink-0" />
            <span className="text-white/55 text-[11px]">{a.q}:</span>
            <span className="text-white/85 font-semibold text-[11px]">{a.a}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

/* Search loading animation */
function SearchLoader() {
  const steps = [
    "Searching Amazon & Best Buy...",
    "Scanning Walmart & B&H...",
    "Reading reviews & comparisons...",
    "Checking for red flags...",
  ];
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep(s => (s + 1) % steps.length), 2000);
    return () => clearInterval(t);
  }, []);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className="my-6 p-6 rounded-2xl border border-white/[0.06] bg-white/[0.02]"
    >
      <div className="flex items-center gap-4 mb-4">
        {[Search, Globe, Zap, Shield].map((Icon, i) => (
          <motion.div
            key={i}
            animate={{ opacity: [0.2, 1, 0.2], scale: [0.9, 1.1, 0.9] }}
            transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.28 }}
            className="w-9 h-9 rounded-xl border border-white/8 bg-white/[0.03] flex items-center justify-center"
          >
            <Icon className="w-4 h-4 text-primary/60" />
          </motion.div>
        ))}
        <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
      </div>
      <p className="text-white/80 font-semibold text-sm mb-1">Scouring the web in real-time</p>
      <AnimatePresence mode="wait">
        <motion.p key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-white/30 text-xs">
          {steps[step]}
        </motion.p>
      </AnimatePresence>
      <div className="flex gap-1 mt-3">
        {steps.map((_, i) => (
          <div key={i} className={clsx("h-0.5 rounded-full transition-all duration-400", i === step ? "w-5 bg-primary" : "w-1.5 bg-white/10")} />
        ))}
      </div>
    </motion.div>
  );
}

/* ─── main page ─────────────────────────────────────────── */
export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [lastChoices, setLastChoices] = useState<string[]>([]);
  const [answers, setAnswers] = useState<{ q: string; a: string }[]>([]);
  const [pendingQuestion, setPendingQuestion] = useState<string>("");
  const [sessionData, setSessionData] = useState<SessionData | undefined>();
  const [dealResult, setDealResult] = useState<SearchResponse | null>(null);
  const [inputText, setInputText] = useState("");
  const [showFollowUps, setShowFollowUps] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { isListening, transcript, setTranscript, toggleListening, error: micError } = useSpeechRecognition();
  const { playBase64, stop: stopAudio } = useAudioPlayer();
  const chatMutation = useSendChatMessage();
  const searchMutation = useSearchDeals();
  const voiceMutation = useSynthesizeVoice();

  useEffect(() => {
    if (isListening && transcript) setInputText(transcript);
  }, [transcript, isListening]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatMutation.isPending, searchMutation.isPending, dealResult, lastChoices]);

  const handleSend = useCallback(async (text: string, isChoice = false) => {
    const trimmed = text.trim();
    if (!trimmed || chatMutation.isPending || searchMutation.isPending) return;

    stopAudio();
    if (isListening) toggleListening();
    setShowFollowUps(false);

    // Track this answer if it was a choice (against the last pending question)
    if (isChoice && pendingQuestion) {
      setAnswers(prev => [...prev, { q: pendingQuestion, a: trimmed }]);
    } else if (isChoice) {
      setAnswers(prev => [...prev, { q: "Product", a: trimmed }]);
    }

    setLastChoices([]);
    setPendingQuestion("");

    const userMsg: Message = { role: "user", content: trimmed, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInputText("");
    setTranscript("");

    try {
      const chatRes = await chatMutation.mutateAsync({
        data: { message: trimmed, conversationHistory: messages, sessionData },
      });

      const aiMsg: Message = { role: "assistant", content: chatRes.message, timestamp: new Date().toISOString() };
      setMessages(prev => [...prev, aiMsg]);
      setSessionData(chatRes.sessionData);

      // Store this question so when user picks a choice, we can label it
      if (chatRes.choices && chatRes.choices.length > 0 && !chatRes.readyToSearch) {
        setLastChoices(chatRes.choices);
        setPendingQuestion(chatRes.message.replace(/[?!.]/g, "").slice(0, 40));
      }

      voiceMutation.mutateAsync({ data: { text: chatRes.message } })
        .then(v => { if (v.audioBase64) playBase64(v.audioBase64, v.mimeType); })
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
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "Something went wrong. Please try again.",
        timestamp: new Date().toISOString(),
      }]);
    }
  }, [chatMutation, searchMutation, messages, sessionData, isListening, toggleListening, stopAudio, playBase64, setTranscript, voiceMutation, pendingQuestion]);

  const handleReset = () => {
    setMessages([]); setSessionData(undefined); setDealResult(null);
    setShowFollowUps(false); setInputText(""); setLastChoices([]);
    setAnswers([]); setPendingQuestion(""); stopAudio();
    setTimeout(() => inputRef.current?.focus(), 80);
  };

  const isLoading = chatMutation.isPending || searchMutation.isPending;
  const showLanding = messages.length === 0;

  return (
    <div className="h-screen bg-[#07080f] text-white flex flex-col overflow-hidden relative">

      {/* ── ambient right-side glow (matches reference) ── */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 right-0 w-[55%] h-full bg-[radial-gradient(ellipse_80%_70%_at_90%_30%,rgba(88,28,235,0.07),transparent)]" />
        <div className="absolute bottom-0 right-[20%] w-[30%] h-[40%] bg-[radial-gradient(ellipse_60%_60%_at_50%_80%,rgba(147,51,234,0.05),transparent)]" />
      </div>

      {/* ── Header ── */}
      <header className="relative z-20 flex items-center justify-between px-6 py-4 border-b border-white/[0.05]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-primary/90 flex items-center justify-center">
            <ShoppingBag className="w-4 h-4 text-white" />
          </div>
          <span className="text-[13px] font-black tracking-tight uppercase text-white">DealWhisperer</span>
        </div>

        <div className="flex items-center gap-3">
          <AnimatePresence>
            {!showLanding && (
              <motion.button
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={handleReset}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/8 text-white/40 hover:text-white hover:border-white/20 text-xs font-medium transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                New Search
              </motion.button>
            )}
          </AnimatePresence>
          <button
            onClick={() => inputRef.current?.focus()}
            className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-black uppercase tracking-wider hover:bg-white/90 transition-all"
          >
            Get Started
          </button>
        </div>
      </header>

      {/* ── Body (sidebar + content) ── */}
      <div className="flex flex-1 overflow-hidden relative z-10">

        {/* Left sidebar — vertical nav labels (matches reference) */}
        <aside className="hidden md:flex flex-col items-center justify-center w-10 border-r border-white/[0.04] gap-8 flex-shrink-0">
          {SIDEBAR_LABELS.map(label => (
            <button key={label} className="sidebar-nav-text hover:text-white/50">{label}</button>
          ))}
        </aside>

        {/* Main scrollable content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col">

          {/* ════ LANDING ════ */}
          <AnimatePresence>
            {showLanding && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}
                className="flex flex-col px-8 sm:px-14 pt-7 pb-44"
              >
                {/* Badge */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="mb-7"
                >
                  <LiveBadge text="AI: Live Web Search + Deal Analysis" />
                </motion.div>

                {/* Giant stacked headline — CampusConnect style */}
                <div className="mb-5 select-none">
                  <motion.div
                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15, duration: 0.6 }}
                  >
                    <h2 className="text-editorial text-[clamp(3.5rem,9vw,7.5rem)] text-white">FIND.</h2>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.25, duration: 0.6 }}
                  >
                    <h2 className="text-outline-ghost text-[clamp(3.5rem,9vw,7.5rem)]">COMPARE.</h2>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.35, duration: 0.6 }}
                  >
                    <h2 className="text-editorial text-[clamp(3.5rem,9vw,7.5rem)] text-white">WIN.</h2>
                  </motion.div>
                </div>

                {/* Subtitle */}
                <motion.p
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
                  className="text-white/40 text-[13px] max-w-xs leading-relaxed mb-8"
                >
                  Your AI buying agent. I search Amazon, Best Buy, Walmart and more — then hand you a negotiation script.
                </motion.p>

                {/* Category grid */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55 }}
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/20 mb-4">
                    Quick Start — Pick a Category
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-2xl">
                    {CATEGORIES.map((cat, i) => (
                      <motion.button
                        key={cat.label}
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        transition={{ delay: 0.05 + i * 0.04, duration: 0.3 }}
                        whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}
                        onClick={() => handleSend(cat.query)}
                        className="px-4 py-3 rounded-xl border border-white/[0.18] bg-white/[0.07] hover:border-primary/40 hover:bg-primary/[0.08] text-left transition-all group flex items-center justify-between"
                      >
                        <span className="text-[11px] font-bold uppercase tracking-wider text-white/70 group-hover:text-white transition-colors">
                          {cat.label}
                        </span>
                        <ChevronRight className="w-3 h-3 text-white/30 group-hover:text-primary/70 transition-colors flex-shrink-0" />
                      </motion.button>
                    ))}
                  </div>
                  <p className="text-[10px] text-white/15 mt-4 tracking-wider uppercase">— or type anything below</p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ════ CHAT VIEW ════ */}
          {!showLanding && (
            <div className="flex-1 px-6 sm:px-10 pt-7 pb-36">

              {/* Accumulated answers summary */}
              <AnswersSummary answers={answers} />

              {/* Messages */}
              {messages.map((msg, idx) =>
                msg.role === "assistant"
                  ? <AiBubble key={idx} content={msg.content} />
                  : <UserBubble key={idx} content={msg.content} />
              )}

              {/* Typing */}
              {chatMutation.isPending && (
                <div className="flex items-end gap-3 mb-5">
                  <div className="w-7 h-7 rounded-full bg-white/8 border border-white/10 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-3.5 h-3.5 text-white/50" />
                  </div>
                  <div className="glass-panel rounded-2xl rounded-tl-sm px-4 py-3">
                    <TypingDots />
                  </div>
                </div>
              )}

              {/* Choice buttons */}
              {!chatMutation.isPending && !searchMutation.isPending && lastChoices.length > 0 && (
                <ChoicePanel choices={lastChoices} onSelect={c => handleSend(c, true)} disabled={isLoading} />
              )}

              {/* Search loader */}
              {searchMutation.isPending && <SearchLoader />}

              {/* Deal results */}
              {dealResult && !searchMutation.isPending && (
                <>
                  <PriceGrid result={dealResult} />

                  <AnimatePresence>
                    {showFollowUps && (
                      <motion.div
                        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="mt-6 mb-4"
                      >
                        <p className="text-[10px] font-bold uppercase tracking-widest text-white/20 mb-3">
                          Dig Deeper
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {FOLLOW_UPS.map(f => (
                            <button
                              key={f.label}
                              onClick={() => handleSend(f.query)}
                              disabled={isLoading}
                              className="px-3.5 py-1.5 rounded-full border border-white/[0.07] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05] text-[12px] text-white/45 hover:text-white/80 transition-all disabled:opacity-30 font-medium"
                            >
                              {f.label}
                            </button>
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
        </div>
      </div>

      {/* ── Input bar (fixed at bottom) ── */}
      <footer className="absolute bottom-0 left-0 right-0 z-30">
        <div className="bg-gradient-to-t from-[#07080f] via-[#07080f]/97 to-transparent pt-10 pb-5 px-6 sm:px-14 md:pl-20">
          <div className="max-w-2xl relative">
            <div className="flex items-center border border-white/[0.08] bg-white/[0.03] rounded-2xl overflow-hidden backdrop-blur-xl focus-within:border-white/20 transition-all">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(inputText); } }}
                placeholder={showLanding ? "Ask about any product — laptop, phone, TV, gaming..." : "Type a reply or pick an option above..."}
                className="flex-1 bg-transparent px-5 py-3.5 text-[14px] text-white/80 placeholder:text-white/18 focus:outline-none"
                disabled={isLoading}
              />
              {inputText && (
                <button onClick={() => setInputText("")} className="p-2 text-white/20 hover:text-white/50 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={toggleListening}
                className={clsx(
                  "p-3 mx-1 rounded-xl transition-all",
                  isListening ? "text-rose-400 bg-rose-500/10" : "text-white/25 hover:text-white/60 hover:bg-white/[0.04]"
                )}
              >
                {isListening ? <StopCircle className="w-4.5 h-4.5" /> : <Mic className="w-4.5 h-4.5" />}
              </button>
              <button
                onClick={() => handleSend(inputText)}
                disabled={!inputText.trim() || isLoading}
                className="m-1.5 p-2.5 rounded-xl bg-primary/85 hover:bg-primary text-white disabled:opacity-25 disabled:cursor-not-allowed transition-all active:scale-95"
              >
                {isLoading ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              </button>
            </div>

            {micError && (
              <div className="absolute -top-10 left-0 bg-rose-500/90 text-white text-xs px-3 py-1.5 rounded-full">
                Microphone access denied
              </div>
            )}
          </div>
          <p className="text-[10px] text-white/12 mt-3 uppercase tracking-widest">
            Powered by Firecrawl Web Search · Gemini AI Analysis
          </p>
        </div>
      </footer>
    </div>
  );
}

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import {
  Mic, StopCircle, ShoppingBag, ArrowRight, RotateCcw, X,
  RefreshCcw, Bot, Check, ChevronRight, Globe, Zap, Shield,
  TrendingDown, Copy, Search, BarChart3, Bookmark, DollarSign,
  Menu, User
} from "lucide-react";
import {
  useSendChatMessage, useSearchDeals, useSynthesizeVoice,
  Message, SessionData, SearchResponse
} from "@workspace/api-client-react";
import { useSpeechRecognition } from "@/hooks/use-speech";
import { useAudioPlayer } from "@/hooks/use-audio-player";
import { PriceGrid } from "@/components/deal-card";

/* ─── Currency detection ─────────────────────────────────── */
interface CurrencyInfo {
  code: string;
  symbol: string;
  country: string;
  flag: string;
}

const CURRENCY_MAP: Record<string, CurrencyInfo> = {
  US: { code: "USD", symbol: "$",   country: "United States", flag: "🇺🇸" },
  GB: { code: "GBP", symbol: "£",   country: "United Kingdom", flag: "🇬🇧" },
  DE: { code: "EUR", symbol: "€",   country: "Germany",        flag: "🇩🇪" },
  FR: { code: "EUR", symbol: "€",   country: "France",         flag: "🇫🇷" },
  ES: { code: "EUR", symbol: "€",   country: "Spain",          flag: "🇪🇸" },
  IT: { code: "EUR", symbol: "€",   country: "Italy",          flag: "🇮🇹" },
  IN: { code: "INR", symbol: "₹",   country: "India",          flag: "🇮🇳" },
  CA: { code: "CAD", symbol: "CA$", country: "Canada",         flag: "🇨🇦" },
  AU: { code: "AUD", symbol: "A$",  country: "Australia",      flag: "🇦🇺" },
  JP: { code: "JPY", symbol: "¥",   country: "Japan",          flag: "🇯🇵" },
  KR: { code: "KRW", symbol: "₩",   country: "South Korea",    flag: "🇰🇷" },
  BR: { code: "BRL", symbol: "R$",  country: "Brazil",         flag: "🇧🇷" },
  MX: { code: "MXN", symbol: "MX$", country: "Mexico",         flag: "🇲🇽" },
  SG: { code: "SGD", symbol: "S$",  country: "Singapore",      flag: "🇸🇬" },
  AE: { code: "AED", symbol: "AED", country: "UAE",            flag: "🇦🇪" },
  SA: { code: "SAR", symbol: "SAR", country: "Saudi Arabia",   flag: "🇸🇦" },
  NL: { code: "EUR", symbol: "€",   country: "Netherlands",    flag: "🇳🇱" },
  SE: { code: "SEK", symbol: "kr",  country: "Sweden",         flag: "🇸🇪" },
  CH: { code: "CHF", symbol: "CHF", country: "Switzerland",    flag: "🇨🇭" },
  NZ: { code: "NZD", symbol: "NZ$", country: "New Zealand",    flag: "🇳🇿" },
  ZA: { code: "ZAR", symbol: "R",   country: "South Africa",   flag: "🇿🇦" },
  NG: { code: "NGN", symbol: "₦",   country: "Nigeria",        flag: "🇳🇬" },
  PK: { code: "PKR", symbol: "Rs",  country: "Pakistan",       flag: "🇵🇰" },
  BD: { code: "BDT", symbol: "৳",   country: "Bangladesh",     flag: "🇧🇩" },
  PH: { code: "PHP", symbol: "₱",   country: "Philippines",    flag: "🇵🇭" },
  ID: { code: "IDR", symbol: "Rp",  country: "Indonesia",      flag: "🇮🇩" },
  MY: { code: "MYR", symbol: "RM",  country: "Malaysia",       flag: "🇲🇾" },
  TH: { code: "THB", symbol: "฿",   country: "Thailand",       flag: "🇹🇭" },
  TW: { code: "TWD", symbol: "NT$", country: "Taiwan",         flag: "🇹🇼" },
  HK: { code: "HKD", symbol: "HK$", country: "Hong Kong",      flag: "🇭🇰" },
  CN: { code: "CNY", symbol: "¥",   country: "China",          flag: "🇨🇳" },
  PL: { code: "PLN", symbol: "zł",  country: "Poland",         flag: "🇵🇱" },
  CZ: { code: "CZK", symbol: "Kč",  country: "Czech Republic", flag: "🇨🇿" },
  RO: { code: "RON", symbol: "lei", country: "Romania",        flag: "🇷🇴" },
  PT: { code: "EUR", symbol: "€",   country: "Portugal",       flag: "🇵🇹" },
  BE: { code: "EUR", symbol: "€",   country: "Belgium",        flag: "🇧🇪" },
  AT: { code: "EUR", symbol: "€",   country: "Austria",        flag: "🇦🇹" },
  NO: { code: "NOK", symbol: "kr",  country: "Norway",         flag: "🇳🇴" },
  DK: { code: "DKK", symbol: "kr",  country: "Denmark",        flag: "🇩🇰" },
  FI: { code: "EUR", symbol: "€",   country: "Finland",        flag: "🇫🇮" },
  GR: { code: "EUR", symbol: "€",   country: "Greece",         flag: "🇬🇷" },
  AR: { code: "ARS", symbol: "AR$", country: "Argentina",      flag: "🇦🇷" },
  CL: { code: "CLP", symbol: "CL$", country: "Chile",          flag: "🇨🇱" },
  CO: { code: "COP", symbol: "COP", country: "Colombia",       flag: "🇨🇴" },
  TR: { code: "TRY", symbol: "₺",   country: "Turkey",         flag: "🇹🇷" },
  EG: { code: "EGP", symbol: "E£",  country: "Egypt",          flag: "🇪🇬" },
  VN: { code: "VND", symbol: "₫",   country: "Vietnam",        flag: "🇻🇳" },
  UA: { code: "UAH", symbol: "₴",   country: "Ukraine",        flag: "🇺🇦" },
  IL: { code: "ILS", symbol: "₪",   country: "Israel",         flag: "🇮🇱" },
};

function useCurrency() {
  const [currency, setCurrency] = useState<CurrencyInfo>({ code: "USD", symbol: "$", country: "United States", flag: "🌐" });
  const [detected, setDetected] = useState(false);

  useEffect(() => {
    fetch("https://ipapi.co/json/", { cache: "force-cache" })
      .then(r => r.json())
      .then(data => {
        const info = CURRENCY_MAP[data.country_code];
        if (info) { setCurrency(info); setDetected(true); }
        else if (data.currency) {
          setCurrency({ code: data.currency, symbol: data.currency, country: data.country_name || "", flag: "🌐" });
          setDetected(true);
        }
      })
      .catch(() => {});
  }, []);

  return { currency, detected };
}

/* ─── Constants ──────────────────────────────────────────── */
const SIDEBAR_ITEMS = [
  { label: "SEARCH",  icon: Search,    section: "search" },
  { label: "COMPARE", icon: BarChart3, section: "compare" },
  { label: "DEALS",   icon: TrendingDown, section: "deals" },
  { label: "PRICES",  icon: DollarSign,   section: "prices" },
  { label: "SAVE",    icon: Bookmark,     section: "save" },
];

const CATEGORIES = [
  { label: "LAPTOP",          emoji: "💻", query: "I want to buy a laptop" },
  { label: "SMARTPHONE",      emoji: "📱", query: "I'm looking for a new smartphone" },
  { label: "TV / MONITOR",    emoji: "🖥️", query: "I want to buy a new TV or monitor" },
  { label: "HEADPHONES",      emoji: "🎧", query: "I need new headphones or earbuds" },
  { label: "GAMING CONSOLE",  emoji: "🎮", query: "I want to buy a gaming console" },
  { label: "SMARTWATCH",      emoji: "⌚", query: "I want to buy a smartwatch" },
  { label: "CAMERA",          emoji: "📷", query: "I need a new camera" },
  { label: "PC / DESKTOP",    emoji: "🖥", query: "I want to build or buy a PC" },
];

const FOLLOW_UPS = [
  { label: "COMPARE_ALTERNATIVES",  query: "Can you compare the alternatives in more detail?" },
  { label: "REFURBISHED_OPTIONS",   query: "What are the best refurbished options for this?" },
  { label: "EMI_FINANCING",         query: "What are the best EMI or financing options?" },
  { label: "SHOULD_I_WAIT",         query: "Is there a better time to buy this product?" },
  { label: "WARRANTY_ADVICE",       query: "What warranty or protection plan do you recommend?" },
  { label: "OTHER_BRANDS",          query: "What are the best alternatives from other brands?" },
];

/* ─── Live ticker ────────────────────────────────────────── */
function LiveTicker({ value, label, color }: { value: string; label: string; color?: string }) {
  return (
    <div className="p-3 sm:p-4">
      <div className="font-mono text-xl sm:text-3xl font-bold mb-1" style={{ color: color || "#ffffff" }}>{value}</div>
      <div className="text-mono-label text-[8px] sm:text-[9px]">{label}</div>
    </div>
  );
}

/* ─── Animated bar chart ─────────────────────────────────── */
function BarChart({ bars = 14 }: { bars?: number }) {
  const heights = [45, 75, 55, 90, 40, 70, 85, 50, 65, 80, 45, 70, 60, 95];
  return (
    <div className="flex items-end gap-[3px] h-12">
      {Array.from({ length: bars }).map((_, i) => (
        <motion.div
          key={i}
          className="bar-chart-bar flex-shrink-0"
          style={{ height: `${heights[i % heights.length]}%` }}
          animate={{ scaleY: [0.2, 1, 0.4, 0.9, 0.3, 1] }}
          transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

/* ─── Live Intelligence Dashboard ───────────────────────── */
function LiveDashboard() {
  const [ticker, setTicker] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTicker(v => v + 1), 3000);
    return () => clearInterval(t);
  }, []);
  const retailers = ["Amazon", "Best Buy", "Walmart", "B&H", "Costco", "Newegg", "Target", "Apple", "eBay", "Flipkart"];
  const currentRetailer = retailers[ticker % retailers.length];

  return (
    <div className="tech-panel w-full">
      <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <span className="live-dot-red" />
          <span className="font-mono text-[9px] sm:text-[10px] tracking-widest text-white/50 uppercase">LIVE_RADAR_SCANNING</span>
        </div>
        <div className="tech-badge">SECURE_SEARCH</div>
      </div>
      <div className="grid grid-cols-3 divide-x divide-white/[0.05]">
        <LiveTicker value="50+" label="RETAILERS_INDEXED" color="#a855f7" />
        <LiveTicker value="1M+" label="PRODUCTS_TRACKED" color="#22c55e" />
        <LiveTicker value="4×" label="PARALLEL_SEARCHES" color="#f59e0b" />
      </div>
      <div className="flex items-end justify-between px-4 pb-4 pt-2 border-t border-white/[0.04]">
        <div>
          <div className="text-mono-label mb-2">CURRENTLY_SCANNING</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={currentRetailer}
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              className="font-mono text-xs sm:text-sm font-semibold text-white/70"
            >
              {currentRetailer}
            </motion.div>
          </AnimatePresence>
        </div>
        <div>
          <div className="text-mono-label mb-2">PRICE_DATA_STREAM</div>
          <BarChart bars={12} />
        </div>
      </div>
    </div>
  );
}

/* ─── Typing indicator ───────────────────────────────────── */
function TypingDots() {
  return (
    <div className="flex gap-1.5 items-center py-1 px-1">
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-purple-400/50"
          animate={{ scale: [1, 1.6, 1], opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }}
        />
      ))}
    </div>
  );
}

/* ─── AI message bubble ──────────────────────────────────── */
function AiBubble({ content }: { content: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-3 mb-5"
    >
      <div className="w-8 h-8 bg-primary/15 border border-primary/30 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Bot className="w-4 h-4 text-primary/70" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="font-mono text-[9px] text-primary/50 tracking-widest uppercase">DEAL_WHISPERER_AI</span>
        </div>
        <div className="bubble-ai px-4 py-3 text-[13px] sm:text-[14px] text-white/80 leading-relaxed max-w-[90%] sm:max-w-[75%]">
          {content}
        </div>
      </div>
    </motion.div>
  );
}

/* ─── User message bubble ────────────────────────────────── */
function UserBubble({ content }: { content: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-3 mb-5 flex-row-reverse"
    >
      <div className="w-8 h-8 bg-white/8 border border-white/12 flex items-center justify-center flex-shrink-0 mt-0.5">
        <User className="w-4 h-4 text-white/40" />
      </div>
      <div className="flex-1 min-w-0 flex flex-col items-end">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="font-mono text-[9px] text-white/25 tracking-widest uppercase">YOU</span>
        </div>
        <div className="bubble-user px-4 py-3 text-[13px] sm:text-[14px] text-white/85 leading-relaxed max-w-[90%] sm:max-w-[75%]">
          {content}
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Numbered choice buttons ────────────────────────────── */
function ChoicePanel({ choices, onSelect, disabled }: {
  choices: string[]; onSelect: (c: string) => void; disabled: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 }}
      className="ml-11 mb-5 space-y-1.5 max-w-[90%] sm:max-w-[75%]"
    >
      {choices.map((c, i) => (
        <motion.button
          key={c}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.06 * i, duration: 0.2 }}
          onClick={() => !disabled && onSelect(c)}
          disabled={disabled}
          className="flex items-center gap-3 w-full px-4 py-3 border border-white/[0.1] bg-white/[0.025] hover:border-primary/35 hover:bg-primary/[0.06] text-[12px] sm:text-[13px] text-white/60 hover:text-white/90 transition-all disabled:opacity-30 disabled:cursor-not-allowed text-left group"
        >
          <span className="w-5 h-5 border border-white/12 group-hover:border-primary/50 flex items-center justify-center text-[10px] font-bold text-white/30 group-hover:text-primary/80 flex-shrink-0 transition-all font-mono">
            {i + 1}
          </span>
          <span className="font-medium leading-snug">{c}</span>
          <ChevronRight className="w-3 h-3 ml-auto text-white/15 group-hover:text-primary/50 flex-shrink-0 transition-colors" />
        </motion.button>
      ))}
    </motion.div>
  );
}

/* ─── Session summary chips ──────────────────────────────── */
function SessionSummary({ answers }: { answers: { q: string; a: string }[] }) {
  if (answers.length === 0) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
      className="mb-5 border border-white/[0.07] bg-white/[0.015]"
    >
      <div className="px-4 py-2 border-b border-white/[0.05] flex items-center gap-2">
        <span className="text-mono-label">SESSION_DATA</span>
        <span className="text-mono-label">·</span>
        <span className="tech-badge-live">COLLECTING</span>
      </div>
      <div className="px-4 py-3 flex flex-wrap gap-2">
        {answers.map((a, i) => (
          <div key={i} className="flex items-center gap-1.5 px-2.5 py-1.5 border border-primary/15 bg-primary/[0.05] text-[11px]">
            <Check className="w-3 h-3 text-primary/50 flex-shrink-0" />
            <span className="text-white/40 font-mono text-[9px] uppercase tracking-wide">{a.q}:</span>
            <span className="text-white/80 font-semibold text-[11px]">{a.a}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

/* ─── Search loading animation ───────────────────────────── */
function SearchLoader({ product }: { product?: string }) {
  const steps = [
    "INIT_FIRECRAWL_SEARCH_ENGINE",
    "SCANNING_AMAZON_BESTBUY_WALMART",
    "INDEXING_PRICE_COMPARISON_SITES",
    "RUNNING_GEMINI_AI_ANALYSIS",
    "GENERATING_NEGOTIATION_SCRIPT",
  ];
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep(s => s < steps.length - 1 ? s + 1 : s), 2800);
    return () => clearInterval(t);
  }, []);

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="my-5 tech-panel">
      <div className="flex items-center justify-between px-4 pt-4 pb-2 border-b border-white/[0.05]">
        <div className="flex items-center gap-2">
          <span className="live-dot-red" />
          <span className="font-mono text-[10px] tracking-widest text-white/50">LIVE_SEARCH_ACTIVE</span>
        </div>
        <div className="tech-badge">SECURE_SEARCH</div>
      </div>
      {product && (
        <div className="px-4 pt-3">
          <span className="text-mono-label">TARGET: </span>
          <span className="font-mono text-[11px] text-white/60">{product.toUpperCase()}</span>
        </div>
      )}
      <div className="px-4 py-3 space-y-1.5">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={clsx(
              "w-1.5 h-1.5 flex-shrink-0",
              i < step ? "bg-emerald-500" : i === step ? "live-dot-red bg-red-500" : "bg-white/10"
            )} />
            <span className={clsx(
              "font-mono text-[9px] tracking-wider",
              i < step ? "text-emerald-500/70" : i === step ? "text-white/60" : "text-white/15"
            )}>
              {i < step ? "DONE_" : i === step ? "RUNNING_" : "PENDING_"}{s}
            </span>
          </div>
        ))}
      </div>
      <div className="px-4 pb-4">
        <div className="text-mono-label mb-2">PRICE_DATA_STREAM</div>
        <BarChart bars={16} />
      </div>
    </motion.div>
  );
}

/* ─── Main page ──────────────────────────────────────────── */
export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [lastChoices, setLastChoices] = useState<string[]>([]);
  const [answers, setAnswers] = useState<{ q: string; a: string }[]>([]);
  const [pendingQuestion, setPendingQuestion] = useState<string>("");
  const [sessionData, setSessionData] = useState<SessionData | undefined>();
  const [dealResult, setDealResult] = useState<SearchResponse | null>(null);
  const [inputText, setInputText] = useState("");
  const [showFollowUps, setShowFollowUps] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<string>("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("search");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchSectionRef = useRef<HTMLDivElement>(null);
  const dealsSectionRef = useRef<HTMLDivElement>(null);

  const { currency, detected } = useCurrency();
  const { isListening, transcript, setTranscript, toggleListening, permissionState, error: micError } = useSpeechRecognition();
  const { playBase64, stop: stopAudio } = useAudioPlayer();
  const chatMutation = useSendChatMessage();
  const searchMutation = useSearchDeals();
  const voiceMutation = useSynthesizeVoice();

  useEffect(() => { if (isListening && transcript) setInputText(transcript); }, [transcript, isListening]);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); },
    [messages, chatMutation.isPending, searchMutation.isPending, dealResult, lastChoices]);

  const handleSidebarClick = useCallback((section: string) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    if (section === "search") {
      handleReset();
      setTimeout(() => inputRef.current?.focus(), 120);
    } else if (section === "compare" || section === "deals" || section === "prices") {
      if (dealsSectionRef.current) {
        dealsSectionRef.current.scrollIntoView({ behavior: "smooth" });
      } else if (!dealResult) {
        inputRef.current?.focus();
      }
    } else if (section === "save") {
      if (dealResult?.negotiationLine) {
        navigator.clipboard.writeText(dealResult.negotiationLine).catch(() => {});
      } else {
        inputRef.current?.focus();
      }
    }
  }, [dealResult]); // eslint-disable-line

  const handleSend = useCallback(async (text: string, isChoice = false) => {
    const trimmed = text.trim();
    if (!trimmed || chatMutation.isPending || searchMutation.isPending) return;

    stopAudio();
    if (isListening) toggleListening();
    setShowFollowUps(false);

    if (isChoice && pendingQuestion) {
      setAnswers(prev => [...prev, { q: pendingQuestion.slice(0, 30), a: trimmed.slice(0, 40) }]);
    } else if (messages.length === 0) {
      setCurrentProduct(trimmed);
    }

    setLastChoices([]);
    setPendingQuestion("");

    const userMsg: Message = { role: "user", content: trimmed, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInputText("");
    setTranscript("");

    // Include currency info in message context
    const currencyHint = detected ? ` [User currency: ${currency.code} ${currency.symbol}, Country: ${currency.country}]` : "";

    try {
      const chatRes = await chatMutation.mutateAsync({
        data: {
          message: trimmed + (messages.length === 0 ? currencyHint : ""),
          conversationHistory: messages,
          sessionData,
        },
      });

      const aiMsg: Message = { role: "assistant", content: chatRes.message, timestamp: new Date().toISOString() };
      setMessages(prev => [...prev, aiMsg]);
      setSessionData(chatRes.sessionData);

      if (chatRes.sessionData?.product) setCurrentProduct(chatRes.sessionData.product);

      if (chatRes.choices && chatRes.choices.length > 0 && !chatRes.readyToSearch) {
        setLastChoices(chatRes.choices);
        const q = chatRes.message.replace(/[?!.,"']/g, "").split(" ").slice(0, 5).join(" ");
        setPendingQuestion(q);
      }

      voiceMutation.mutateAsync({ data: { text: chatRes.message } })
        .then(v => { if (v.audioBase64) playBase64(v.audioBase64, v.mimeType); })
        .catch(() => {});

      if (chatRes.readyToSearch && chatRes.sessionData) {
        const { product, model, ram, storage, budget } = chatRes.sessionData;
        const specs = [model, ram, storage].filter(Boolean).join(" ");
        const budgetWithCurrency = budget
          ? `${budget} ${currency.code}`
          : `${currency.code}`;
        const searchRes = await searchMutation.mutateAsync({
          data: { product: product || trimmed, specs, budget: budgetWithCurrency },
        });
        setDealResult(searchRes);
        setShowFollowUps(true);
        setLastChoices([]);
        setActiveSection("deals");
      }
    } catch {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "Connection error. Please try again.",
        timestamp: new Date().toISOString(),
      }]);
    }
  }, [chatMutation, searchMutation, messages, sessionData, isListening, toggleListening, stopAudio, playBase64, setTranscript, voiceMutation, pendingQuestion, currency, detected]);

  const handleReset = useCallback(() => {
    setMessages([]); setSessionData(undefined); setDealResult(null);
    setShowFollowUps(false); setInputText(""); setLastChoices([]);
    setAnswers([]); setPendingQuestion(""); setCurrentProduct(""); stopAudio();
    setActiveSection("search");
    setTimeout(() => inputRef.current?.focus(), 80);
  }, [stopAudio]);

  const isLoading = chatMutation.isPending || searchMutation.isPending;
  const showLanding = messages.length === 0;

  return (
    <div className="h-screen text-white flex flex-col overflow-hidden relative bg-dot-grid">

      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 right-0 w-[55%] h-full bg-[radial-gradient(ellipse_80%_70%_at_90%_30%,rgba(88,28,235,0.06),transparent)]" />
        <div className="absolute bottom-0 left-[10%] w-[30%] h-[40%] bg-[radial-gradient(ellipse_60%_60%_at_50%_80%,rgba(88,28,235,0.03),transparent)]" />
      </div>

      {/* ══ ADVANCED HEADER ══ */}
      <header className="relative z-20 border-b border-white/[0.06] bg-[#07080f]/90 backdrop-blur-sm">
        {/* Top bar — brand + live status + currency + actions */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3">

          {/* Left: Logo */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-8 h-8 bg-primary flex items-center justify-center flex-shrink-0">
              <ShoppingBag className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] sm:text-[14px] font-black tracking-tight uppercase text-white leading-none">DealWhisperer</div>
              <div className="hidden sm:block font-mono text-[8px] text-white/25 tracking-widest uppercase mt-0.5">AI_PRICE_INTELLIGENCE</div>
            </div>
          </div>

          {/* Center: Nav (desktop only) */}
          <nav className="hidden lg:flex items-center gap-1">
            {SIDEBAR_ITEMS.map(item => (
              <button
                key={item.label}
                onClick={() => handleSidebarClick(item.section)}
                className={clsx(
                  "px-3 py-1.5 font-mono text-[9px] tracking-widest uppercase transition-all border",
                  activeSection === item.section
                    ? "border-primary/30 bg-primary/[0.08] text-primary/80"
                    : "border-transparent text-white/25 hover:text-white/60 hover:border-white/10"
                )}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right: Live badge + currency + actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live status */}
            <div className="hidden sm:flex items-center gap-1.5 tech-badge-live px-2 py-1">
              <span className="live-dot w-1.5 h-1.5" />
              <span className="text-[8px]">LIVE</span>
            </div>

            {/* Currency badge */}
            {detected && (
              <div className="tech-badge-currency hidden sm:flex">
                <span>{currency.flag}</span>
                <span>{currency.code}</span>
              </div>
            )}

            {/* New Search (only in chat view) */}
            {!showLanding && (
              <button onClick={handleReset} className="btn-sharp-ghost text-[9px] sm:text-[10px] px-3 py-2 sm:px-4">
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">New Search</span>
              </button>
            )}

            {/* GET STARTED */}
            <button
              onClick={() => { if (showLanding) inputRef.current?.focus(); }}
              className="btn-sharp-primary text-[10px] sm:text-[11px] px-4 py-2.5 sm:px-5 sm:py-3"
            >
              GET STARTED
            </button>

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileMenuOpen(v => !v)}
              className="lg:hidden btn-sharp-ghost p-2.5"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Stats sub-bar (desktop) */}
        <div className="hidden md:flex items-center gap-0 border-t border-white/[0.04] px-6 py-1.5">
          {[
            { label: "50+ RETAILERS", icon: Globe },
            { label: "4× PARALLEL SEARCH", icon: Zap },
            { label: "GEMINI AI ANALYSIS", icon: Shield },
            { label: "REAL-TIME PRICING", icon: TrendingDown },
          ].map(({ label, icon: Icon }, i) => (
            <div key={label} className={clsx("flex items-center gap-1.5 pr-5", i > 0 && "pl-5 border-l border-white/[0.05]")}>
              <Icon className="w-2.5 h-2.5 text-white/20" />
              <span className="font-mono text-[8px] tracking-widest text-white/20 uppercase">{label}</span>
            </div>
          ))}
          {detected && (
            <div className="ml-auto flex items-center gap-1.5">
              <span className="font-mono text-[8px] tracking-widest text-white/15">PRICES_IN:</span>
              <span className="font-mono text-[8px] tracking-widest text-primary/40">{currency.flag} {currency.code} ({currency.symbol})</span>
            </div>
          )}
        </div>

        {/* Mobile dropdown menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="lg:hidden border-t border-white/[0.06] bg-[#07080f] overflow-hidden"
            >
              <div className="px-4 py-2 grid grid-cols-5 gap-1">
                {SIDEBAR_ITEMS.map(item => (
                  <button
                    key={item.label}
                    onClick={() => handleSidebarClick(item.section)}
                    className={clsx(
                      "flex flex-col items-center gap-1 py-2 font-mono text-[8px] tracking-wider uppercase transition-all border",
                      activeSection === item.section
                        ? "border-primary/30 bg-primary/[0.08] text-primary/80"
                        : "border-transparent text-white/30 hover:text-white/60"
                    )}
                  >
                    <item.icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                ))}
              </div>
              {detected && (
                <div className="px-4 py-2 border-t border-white/[0.04] flex items-center justify-between">
                  <span className="font-mono text-[8px] text-white/20">DETECTED_CURRENCY</span>
                  <span className="font-mono text-[10px] text-primary/60">{currency.flag} {currency.code} — {currency.country}</span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── Body ── */}
      <div className="flex flex-1 overflow-hidden relative z-10">

        {/* Left sidebar (desktop) */}
        <aside className="hidden md:flex flex-col items-center justify-center w-10 border-r border-white/[0.04] gap-7 flex-shrink-0 py-8">
          {SIDEBAR_ITEMS.map(item => (
            <button
              key={item.label}
              onClick={() => handleSidebarClick(item.section)}
              title={item.label}
              className={clsx("sidebar-nav-text", activeSection === item.section && "active")}
            >
              {item.label}
            </button>
          ))}
        </aside>

        {/* Scrollable main */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col scrollbar-hide">

          {/* ═══ LANDING ═══ */}
          <AnimatePresence>
            {showLanding && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}
                className="px-4 sm:px-8 md:px-12 pt-6 sm:pt-8 pb-48"
                ref={searchSectionRef}
              >
                {/* Hero label row */}
                <motion.div
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.05 }}
                  className="flex flex-wrap items-center gap-4 sm:gap-6 mb-6 sm:mb-8"
                >
                  <button onClick={() => inputRef.current?.focus()} className="btn-sharp-accent text-[11px] sm:text-[12px]">
                    FIND THE BEST DEAL
                  </button>
                  <div className="flex flex-col gap-0.5">
                    <div className="text-mono-label">AGENT_VERSION</div>
                    <div className="font-mono text-[11px] text-white/50">DW_CORE_v2.0</div>
                  </div>
                  {detected && (
                    <div className="flex items-center gap-2 ml-auto sm:ml-0">
                      <div className="tech-badge-currency">{currency.flag} {currency.code}</div>
                    </div>
                  )}
                </motion.div>

                {/* Giant stacked headline */}
                <div className="mb-5 sm:mb-6 select-none">
                  <motion.h1
                    initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1, duration: 0.5 }}
                    className="text-editorial text-[clamp(2.8rem,10vw,7.5rem)] text-white"
                  >FIND.</motion.h1>
                  <motion.h1
                    initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.18, duration: 0.5 }}
                    className="text-outline-ghost text-[clamp(2.8rem,10vw,7.5rem)]"
                  >COMPARE.</motion.h1>
                  <motion.h1
                    initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.26, duration: 0.5 }}
                    className="text-editorial text-[clamp(2.8rem,10vw,7.5rem)] text-white"
                  >WIN.</motion.h1>
                </div>

                {/* Subtitle */}
                <motion.p
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.38 }}
                  className="text-white/35 text-[12px] sm:text-[13px] max-w-xs sm:max-w-sm leading-relaxed mb-8 sm:mb-10 font-light"
                >
                  I scan 50+ retailers in real-time, run AI-powered deal analysis, and hand you a negotiation script — in under 15 seconds.
                </motion.p>

                {/* Two-col: categories + dashboard */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-start">

                  {/* Categories */}
                  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                    <div className="text-mono-label mb-3 sm:mb-4">QUICK_START — PICK_CATEGORY</div>
                    <div className="grid grid-cols-2 gap-1 sm:gap-1.5">
                      {CATEGORIES.map((cat, i) => (
                        <motion.button
                          key={cat.label}
                          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                          transition={{ delay: 0.05 + i * 0.04 }}
                          onClick={() => handleSend(cat.query)}
                          className="flex items-center justify-between px-3 sm:px-4 py-2.5 sm:py-3 border border-white/[0.1] bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.07] transition-all group text-left"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-base leading-none flex-shrink-0">{cat.emoji}</span>
                            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-white/55 group-hover:text-white transition-colors truncate">{cat.label}</span>
                          </div>
                          <ChevronRight className="w-3 h-3 text-white/20 group-hover:text-white/60 flex-shrink-0 ml-1" />
                        </motion.button>
                      ))}
                    </div>
                    <p className="text-mono-label mt-3 sm:mt-4">OR_TYPE_BELOW ↓</p>
                  </motion.div>

                  {/* Live Intel Dashboard */}
                  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                    <div className="text-mono-label mb-3 sm:mb-4">INTEL_DASHBOARD</div>
                    <LiveDashboard />
                  </motion.div>
                </div>

                {/* How it works */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="mt-10 sm:mt-12 border-t border-white/[0.05] pt-6 sm:pt-8"
                >
                  <div className="text-mono-label mb-4 sm:mb-6">HOW_IT_WORKS</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                    {[
                      { n: "01", title: "Tell the agent", desc: "Type what you want, or pick a category — or just say a product name" },
                      { n: "02", title: "Answer 3 questions", desc: "Use case, condition, and budget — just click the options" },
                      { n: "03", title: "AI searches 50+ sites", desc: "4 parallel searches hit Amazon, Best Buy, Walmart, B&H and more" },
                      { n: "04", title: "Walk in and win", desc: "Get the best price, red flags, and a ready-to-use negotiation line" },
                    ].map((step, i) => (
                      <div key={i} className="border border-white/[0.06] bg-white/[0.015] p-3 sm:p-4">
                        <div className="font-mono text-xl sm:text-2xl font-bold text-white/10 mb-2">{step.n}</div>
                        <div className="text-[11px] font-bold text-white/60 mb-1.5 uppercase tracking-wide leading-tight">{step.title}</div>
                        <div className="text-[10px] sm:text-[11px] text-white/30 leading-relaxed">{step.desc}</div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ═══ CHAT VIEW ═══ */}
          {!showLanding && (
            <div className="flex-1 px-4 sm:px-8 md:px-10 pt-5 sm:pt-6 pb-44">

              <SessionSummary answers={answers} />

              {messages.map((msg, idx) =>
                msg.role === "assistant"
                  ? <AiBubble key={idx} content={msg.content} />
                  : <UserBubble key={idx} content={msg.content} />
              )}

              {/* AI typing */}
              {chatMutation.isPending && (
                <div className="flex items-start gap-3 mb-5">
                  <div className="w-8 h-8 bg-primary/15 border border-primary/30 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-primary/70" />
                  </div>
                  <div className="bubble-ai px-4 py-3 mt-0.5">
                    <TypingDots />
                  </div>
                </div>
              )}

              {!chatMutation.isPending && !searchMutation.isPending && lastChoices.length > 0 && (
                <ChoicePanel choices={lastChoices} onSelect={c => handleSend(c, true)} disabled={isLoading} />
              )}

              {searchMutation.isPending && <SearchLoader product={currentProduct} />}

              {/* Deal results */}
              <div ref={dealsSectionRef}>
                {dealResult && !searchMutation.isPending && (
                  <>
                    <PriceGrid result={dealResult} currency={currency.symbol} />

                    <AnimatePresence>
                      {showFollowUps && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.3 }}
                          className="mt-4 mb-4"
                        >
                          <div className="text-mono-label mb-3">DIG_DEEPER</div>
                          <div className="flex flex-wrap gap-1.5 sm:gap-2">
                            {FOLLOW_UPS.map(f => (
                              <button
                                key={f.label}
                                onClick={() => handleSend(f.query)}
                                disabled={isLoading}
                                className="px-3 py-1.5 border border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05] text-[9px] sm:text-[10px] font-mono tracking-wider text-white/35 hover:text-white/70 transition-all disabled:opacity-30"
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
              </div>

              <div ref={messagesEndRef} className="h-4" />
            </div>
          )}
        </div>
      </div>

      {/* ── Fixed input bar ── */}
      <footer className="absolute bottom-0 left-0 right-0 z-30">
        <div className="bg-gradient-to-t from-[#07080f]/99 via-[#07080f]/95 to-transparent pt-8 sm:pt-10 pb-4 sm:pb-5 px-4 sm:px-8 md:pl-14">
          <div className="max-w-2xl">
            {/* Input wrapper */}
            <div className="relative flex border border-white/[0.1] bg-[#07080f] focus-within:border-white/20 transition-all">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(inputText); } }}
                placeholder={showLanding
                  ? `Search — e.g. 'gaming laptop RTX 4060 under ${currency.symbol}1200'`
                  : "Type a reply or click an option above..."}
                className="flex-1 bg-transparent px-4 sm:px-5 py-3 sm:py-3.5 text-[12px] sm:text-[13px] text-white/80 placeholder:text-white/20 focus:outline-none font-light min-w-0"
                disabled={isLoading}
              />
              {inputText && (
                <button onClick={() => setInputText("")} className="px-2.5 sm:px-3 text-white/20 hover:text-white/50 transition-colors flex-shrink-0">
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={toggleListening}
                title={
                  permissionState === "denied"
                    ? "Microphone blocked — allow in browser settings"
                    : isListening ? "Stop recording" : "Click to speak"
                }
                className={clsx(
                  "px-3 sm:px-4 border-l border-white/[0.07] transition-all flex-shrink-0",
                  permissionState === "denied"
                    ? "text-amber-500/60 hover:text-amber-500"
                    : isListening ? "text-rose-400 bg-rose-500/10" : "text-white/25 hover:text-white/60"
                )}
              >
                {isListening ? <StopCircle className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              {permissionState === "denied" && (
                <div className="absolute bottom-full right-0 mb-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] tracking-wider font-mono whitespace-nowrap pointer-events-none">
                  MIC_BLOCKED — allow in browser settings
                </div>
              )}
              <button
                onClick={() => handleSend(inputText)}
                disabled={!inputText.trim() || isLoading}
                className="px-4 sm:px-5 py-3 sm:py-3.5 bg-white text-black hover:bg-white/90 disabled:opacity-20 disabled:cursor-not-allowed transition-all font-bold text-[11px] sm:text-[12px] tracking-wider uppercase flex items-center gap-1.5 sm:gap-2 flex-shrink-0"
              >
                {isLoading ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              </button>
            </div>

            {micError && (
              <div className="mt-1.5 bg-rose-500/90 text-white text-[9px] px-3 py-1.5 font-mono uppercase tracking-wider">
                MICROPHONE_ACCESS_DENIED
              </div>
            )}
          </div>

          {/* Footer meta */}
          <div className="flex items-center justify-between mt-2 sm:mt-3 max-w-2xl">
            <p className="text-mono-label text-[7px] sm:text-[9px]">POWERED_BY: FIRECRAWL + GEMINI_AI · PRICES_MAY_VARY</p>
            {detected && <span className="font-mono text-[7px] sm:text-[8px] text-white/15">{currency.flag} {currency.code}</span>}
          </div>
        </div>
      </footer>
    </div>
  );
}

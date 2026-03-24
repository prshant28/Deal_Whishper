import { SearchResponse } from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ExternalLink, Copy, AlertTriangle, ShieldCheck, CheckCircle2,
  TrendingDown, Star, Flame, ArrowUpRight, Check
} from "lucide-react";
import { useState } from "react";

interface Props { result: SearchResponse; currency?: string; }

function scoreColor(s: number) {
  return s >= 8 ? "#22c55e" : s >= 6 ? "#f59e0b" : s >= 4 ? "#f97316" : "#ef4444";
}
function scoreLabel(s: number) {
  return s >= 9 ? "EXCEPTIONAL" : s >= 8 ? "EXCELLENT" : s >= 7 ? "VERY_GOOD"
    : s >= 6 ? "GOOD_DEAL" : s >= 5 ? "AVERAGE" : s >= 4 ? "FAIR" : "POOR";
}

/* ── Single retailer price card ──────────────────────────── */
function PriceCard({ platform, price, url, description, isBest, idx }: {
  platform: string; price: string; url: string; description: string;
  isBest?: boolean; idx: number;
}) {
  const isCheckPrice = price.toLowerCase().includes("check");

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.07, duration: 0.35 }}
      className={`relative flex flex-col border overflow-hidden ${isBest ? "price-card-best" : "price-card-alt"}`}
    >
      {isBest && (
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary/80 via-primary to-transparent" />
      )}

      <div className="p-3 sm:p-4 flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            {isBest && (
              <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/15 border border-primary/25 font-mono text-[9px] tracking-widest text-primary/80 uppercase mb-1.5">
                <Flame className="w-2.5 h-2.5" />
                BEST_DEAL
              </div>
            )}
            <p className="font-mono text-[9px] sm:text-[10px] tracking-widest text-white/30 uppercase truncate">{platform}</p>
          </div>
          {url && (
            <a href={url} target="_blank" rel="noopener noreferrer"
              className="p-1.5 border border-white/[0.07] text-white/20 hover:text-white/70 hover:border-white/20 transition-all flex-shrink-0"
            >
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        {/* Price */}
        <div className="flex-1 mb-3">
          <p className={`font-mono font-bold tracking-tight leading-none mb-2 ${
            isBest ? "text-[1.7rem] sm:text-[2rem] text-white" : "text-[1.4rem] sm:text-[1.6rem] text-white/70"
          } ${isCheckPrice ? "!text-[0.95rem] text-white/40" : ""}`}>
            {price}
          </p>
          <p className="text-[10px] sm:text-[11px] text-white/35 leading-snug line-clamp-3">{description}</p>
        </div>

        {/* CTA */}
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer"
            className={`flex items-center justify-center gap-1.5 py-2 sm:py-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-widest transition-all ${
              isBest
                ? "bg-white text-black hover:bg-white/90"
                : "border border-white/[0.1] bg-white/[0.03] text-white/45 hover:text-white/80 hover:border-white/20"
            }`}
          >
            VIEW_DEAL
            <ArrowUpRight className="w-3 h-3" />
          </a>
        ) : (
          <div className="py-2.5 text-center text-[10px] text-white/15 border border-white/[0.04] font-mono tracking-wider">
            CHECK_CURRENT_PRICE
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* ── Score meter ─────────────────────────────────────────── */
function ScoreMeter({ score }: { score: number }) {
  const c = scoreColor(score);
  const l = scoreLabel(score);
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <div className="flex flex-col items-center px-2.5 sm:px-3.5 py-1.5 sm:py-2 border" style={{ borderColor: `${c}35` }}>
        <span className="font-mono text-[1.6rem] sm:text-[2rem] font-bold leading-none" style={{ color: c }}>{score}</span>
        <span className="font-mono text-[8px] text-white/25 tracking-widest">/10</span>
      </div>
      <div>
        <p className="font-mono text-[9px] sm:text-[10px] font-bold tracking-widest mb-1.5" style={{ color: c }}>{l}</p>
        <div className="flex gap-0.5">
          {[...Array(10)].map((_, i) => (
            <div key={i} style={{ backgroundColor: i < score ? c : undefined }}
              className={`w-2 sm:w-2.5 h-1 transition-all ${i < score ? "" : "bg-white/8"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Main exported component ─────────────────────────────── */
export function PriceGrid({ result, currency = "$" }: Props) {
  const [copied, setCopied] = useState(false);
  const [showScript, setShowScript] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(result.negotiationLine).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const allDeals = [
    { ...result.bestDeal, isBest: true },
    ...(result.alternatives || []).map(a => ({ ...a, isBest: false })),
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className="my-4 sm:my-5">

      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 px-1">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <TrendingDown className="w-3.5 h-3.5 text-primary/50" />
            <span className="font-mono text-[9px] tracking-widest text-white/30 uppercase">
              {allDeals.length}_PRICES_FOUND
            </span>
          </div>
          <div className="h-3 w-px bg-white/10" />
          <ScoreMeter score={result.score} />
          {currency && currency !== "$" && (
            <>
              <div className="h-3 w-px bg-white/10" />
              <span className="font-mono text-[9px] tracking-widest text-primary/40 uppercase">CURRENCY: {currency}</span>
            </>
          )}
        </div>
        <button
          onClick={() => setShowScript(!showScript)}
          className="font-mono text-[9px] tracking-widest text-primary/50 hover:text-primary/90 transition-colors uppercase border-b border-primary/20 hover:border-primary/60"
        >
          {showScript ? "HIDE_SCRIPT" : "VIEW_SCRIPT"}
        </button>
      </div>

      {/* Price cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
        {allDeals.map((deal, i) => (
          <PriceCard
            key={i} idx={i}
            platform={deal.platform} price={deal.price}
            url={deal.url || ""} description={deal.description}
            isBest={deal.isBest}
          />
        ))}
      </div>

      {/* Details panels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">

        {/* AI Verdict + Red Flags */}
        <div className="border border-white/[0.06] bg-white/[0.015] p-3 sm:p-4 space-y-3 sm:space-y-4">
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400/60" />
              <span className="font-mono text-[9px] tracking-widest text-white/25">AI_VERDICT</span>
            </div>
            <p className="text-[11px] sm:text-[12px] text-white/55 leading-relaxed">{result.summary}</p>
          </div>
          {result.redFlags?.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400/60" />
                <span className="font-mono text-[9px] tracking-widest text-white/25">RED_FLAGS</span>
              </div>
              <div className="space-y-2">
                {result.redFlags.map((flag, i) => (
                  <div key={i} className="flex gap-2.5 items-start">
                    <div className="w-4 h-4 border border-rose-500/20 bg-rose-500/[0.06] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="font-mono text-[8px] font-bold text-rose-400/60">{i + 1}</span>
                    </div>
                    <p className="text-[10px] sm:text-[11px] text-white/45 leading-relaxed">{flag}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Negotiation script */}
        <AnimatePresence mode="wait">
          {showScript ? (
            <motion.div
              key="script"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="border border-primary/15 bg-primary/[0.03] p-3 sm:p-4"
            >
              <div className="flex items-center gap-1.5 mb-3">
                <CheckCircle2 className="w-3.5 h-3.5 text-primary/50" />
                <span className="font-mono text-[9px] tracking-widest text-white/25">NEGOTIATION_SCRIPT</span>
              </div>
              <p className="text-[11px] sm:text-[12px] text-white/65 leading-relaxed italic mb-4">
                "{result.negotiationLine}"
              </p>
              <button onClick={handleCopy} className="btn-sharp-ghost text-[9px] py-2">
                {copied
                  ? <><Check className="w-3 h-3 text-emerald-400" />COPIED</>
                  : <><Copy className="w-3 h-3" />COPY_SCRIPT</>}
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="reveal"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowScript(true)}
              className="border border-white/[0.05] bg-white/[0.01] p-3 sm:p-4 flex flex-col items-center justify-center text-center cursor-pointer hover:border-white/10 transition-all min-h-[100px]"
            >
              <CheckCircle2 className="w-7 sm:w-8 h-7 sm:h-8 text-primary/15 mb-2" />
              <p className="font-mono text-[9px] tracking-widest text-white/20 mb-1">NEGOTIATION_SCRIPT</p>
              <p className="text-[10px] text-white/15">Click to reveal your deal-closing line</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-2 px-1">
        <span className="font-mono text-[8px] tracking-widest text-white/12">LIVE_PRICES · MAY_VARY · POWERED_BY_FIRECRAWL</span>
        <div className="flex gap-0.5">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className={`w-2.5 sm:w-3 h-2.5 sm:h-3 ${i < Math.round(result.score / 2) ? "fill-amber-400/50 text-amber-400/50" : "text-white/8"}`} />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export function DealCard({ result, currency }: Props) {
  return <PriceGrid result={result} currency={currency} />;
}

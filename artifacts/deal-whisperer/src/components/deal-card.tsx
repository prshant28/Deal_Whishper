import { SearchResponse } from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ExternalLink, Copy, AlertTriangle, ShieldCheck, CheckCircle2,
  TrendingDown, Star, Flame, Tag, ArrowUpRight, Check
} from "lucide-react";
import { useState } from "react";

interface Props { result: SearchResponse; }

/* ── score helpers ───────────────────────────────────────── */
function scoreColor(s: number) {
  return s >= 8 ? "#34d399" : s >= 6 ? "#fbbf24" : s >= 4 ? "#f97316" : "#f87171";
}
function scoreLabel(s: number) {
  return s >= 9 ? "Exceptional" : s >= 8 ? "Excellent" : s >= 7 ? "Very Good"
    : s >= 6 ? "Good Deal" : s >= 5 ? "Average" : s >= 4 ? "Fair" : "Poor";
}

/* ── Single retailer price card ──────────────────────────── */
function PriceCard({
  platform, price, url, description, badge, isBest, idx,
}: {
  platform: string; price: string; url: string; description: string;
  badge?: string; isBest?: boolean; idx: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.08, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={`relative flex flex-col rounded-2xl border overflow-hidden transition-all group/card ${
        isBest
          ? "border-primary/30 bg-gradient-to-b from-primary/[0.07] to-[rgba(7,8,15,0.98)]"
          : "border-white/[0.06] bg-[rgba(255,255,255,0.015)]"
      }`}
    >
      {/* Best deal top accent */}
      {isBest && (
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
      )}

      <div className="p-5 flex-1 flex flex-col">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            {badge && (
              <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-widest mb-2 ${
                isBest
                  ? "bg-primary/15 text-primary/90 border border-primary/20"
                  : "bg-white/[0.05] text-white/40 border border-white/[0.07]"
              }`}>
                {isBest && <Flame className="w-2.5 h-2.5" />}
                {badge}
              </div>
            )}
            <p className="text-[11px] font-semibold uppercase tracking-widest text-white/35">{platform}</p>
          </div>
          {url && (
            <a
              href={url} target="_blank" rel="noopener noreferrer"
              className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] text-white/25 hover:text-white/70 hover:border-white/15 transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Price */}
        <div className="flex-1">
          <p className={`text-3xl font-black tracking-tight leading-none mb-1.5 ${isBest ? "text-white" : "text-white/80"}`}>
            {price}
          </p>
          <p className="text-[12px] text-white/35 leading-snug line-clamp-2">{description}</p>
        </div>

        {/* CTA */}
        {url ? (
          <a
            href={url} target="_blank" rel="noopener noreferrer"
            className={`mt-4 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[12px] font-bold transition-all ${
              isBest
                ? "bg-primary/85 hover:bg-primary text-white"
                : "bg-white/[0.04] hover:bg-white/[0.08] text-white/50 hover:text-white/80 border border-white/[0.06]"
            }`}
          >
            View Deal
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        ) : (
          <div className="mt-4 py-2.5 text-center text-[12px] text-white/20 border border-white/[0.04] rounded-xl">
            Check Current Price
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* ── Score badge ─────────────────────────────────────────── */
function ScoreBadge({ score }: { score: number }) {
  const c = scoreColor(score);
  const l = scoreLabel(score);
  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-col items-center px-4 py-2.5 rounded-xl border border-white/[0.07] bg-white/[0.03]" style={{ borderColor: `${c}30` }}>
        <span className="text-3xl font-black leading-none" style={{ color: c }}>{score}</span>
        <span className="text-[9px] text-white/30 font-semibold uppercase tracking-widest">/10</span>
      </div>
      <div>
        <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: c }}>{l}</p>
        <div className="flex gap-0.5 mt-1">
          {[...Array(10)].map((_, i) => (
            <div
              key={i}
              style={{ backgroundColor: i < score ? c : undefined }}
              className={`w-2.5 h-1 rounded-full transition-all ${i < score ? "" : "bg-white/8"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Main exported component ─────────────────────────────── */
export function PriceGrid({ result }: Props) {
  const [copied, setCopied] = useState(false);
  const [showScript, setShowScript] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(result.negotiationLine);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const allDeals = [
    { ...result.bestDeal, badge: "Best Deal", isBest: true },
    ...(result.alternatives || []).map(a => ({ ...a, badge: "Alternative", isBest: false })),
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="my-6"
    >
      {/* ── Section header ── */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <TrendingDown className="w-4 h-4 text-primary/60" />
            <p className="text-[11px] font-bold uppercase tracking-widest text-white/35">
              {allDeals.length} Prices Found
            </p>
          </div>
          <div className="h-3 w-px bg-white/10" />
          <ScoreBadge score={result.score} />
        </div>
        <button
          onClick={() => setShowScript(!showScript)}
          className="text-[11px] text-primary/60 hover:text-primary/90 font-medium transition-colors underline underline-offset-2"
        >
          {showScript ? "Hide" : "Negotiation Script"}
        </button>
      </div>

      {/* ── Price cards grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        {allDeals.map((deal, i) => (
          <PriceCard
            key={i}
            idx={i}
            platform={deal.platform}
            price={deal.price}
            url={deal.url || ""}
            description={deal.description}
            badge={deal.badge}
            isBest={deal.isBest}
          />
        ))}
      </div>

      {/* ── Details row ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

        {/* AI Verdict + Red Flags */}
        <div className="p-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] space-y-4">
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400/70" />
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/30">AI Verdict</p>
            </div>
            <p className="text-[13px] text-white/60 leading-relaxed">{result.summary}</p>
          </div>

          {result.redFlags?.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400/70" />
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/30">Watch Out For</p>
              </div>
              <div className="space-y-2">
                {result.redFlags.map((flag, i) => (
                  <div key={i} className="flex gap-2.5 items-start">
                    <div className="w-4 h-4 rounded-full bg-rose-500/10 border border-rose-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-[9px] font-bold text-rose-400/60">{i + 1}</span>
                    </div>
                    <p className="text-[12px] text-white/50 leading-relaxed">{flag}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Negotiation script */}
        <AnimatePresence>
          {showScript ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}
              className="p-4 rounded-2xl border border-primary/15 bg-primary/[0.04] relative group/copy"
            >
              <div className="flex items-center gap-1.5 mb-3">
                <CheckCircle2 className="w-3.5 h-3.5 text-primary/60" />
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/30">Negotiation Script</p>
              </div>
              <p className="text-[13px] text-white/70 leading-relaxed italic font-serif mb-4">
                "{result.negotiationLine}"
              </p>
              <button
                onClick={handleCopy}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.07] text-[11px] text-white/50 hover:text-white/80 transition-all font-medium"
              >
                {copied ? <><Check className="w-3 h-3 text-emerald-400" /> Copied!</> : <><Copy className="w-3 h-3" /> Copy Script</>}
              </button>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="p-4 rounded-2xl border border-white/[0.05] bg-white/[0.01] flex flex-col items-center justify-center text-center cursor-pointer hover:border-white/10 transition-all"
              onClick={() => setShowScript(true)}
            >
              <CheckCircle2 className="w-8 h-8 text-primary/20 mb-2" />
              <p className="text-[11px] font-bold uppercase tracking-widest text-white/20 mb-1">Negotiation Script</p>
              <p className="text-[11px] text-white/15">Click to reveal your deal-closing line</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-3 px-1">
        <div className="flex items-center gap-1.5">
          <Tag className="w-3 h-3 text-white/15" />
          <span className="text-[10px] text-white/15 uppercase tracking-wider">Live prices · May vary</span>
        </div>
        <div className="flex gap-0.5">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className={`w-3 h-3 ${i < Math.round(result.score / 2) ? "fill-amber-400/60 text-amber-400/60" : "text-white/8"}`} />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* Keep backward compat export */
export function DealCard({ result }: Props) {
  return <PriceGrid result={result} />;
}

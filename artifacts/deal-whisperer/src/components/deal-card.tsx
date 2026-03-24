import { SearchResponse } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import {
  ExternalLink, Copy, AlertTriangle, ShieldCheck, CheckCircle2,
  TrendingDown, Star, Sparkles, Package, Tag, ArrowUpRight, Flame
} from "lucide-react";
import { useState } from "react";

interface DealCardProps {
  result: SearchResponse;
}

function ScoreMeter({ score }: { score: number }) {
  const pct = (score / 10) * 100;
  const color = score >= 8 ? "#34d399" : score >= 6 ? "#fbbf24" : score >= 4 ? "#f97316" : "#f87171";
  const label = score >= 9 ? "Exceptional" : score >= 8 ? "Excellent" : score >= 7 ? "Very Good" : score >= 6 ? "Good Deal" : score >= 5 ? "Average" : score >= 4 ? "Fair" : "Poor Value";
  const bg = score >= 8 ? "from-emerald-500/20 to-emerald-600/10" : score >= 6 ? "from-amber-500/20 to-amber-600/10" : "from-rose-500/20 to-rose-600/10";

  return (
    <div className={`flex flex-col items-center justify-center w-28 h-28 rounded-2xl bg-gradient-to-br ${bg} border border-white/10 relative overflow-hidden group`}>
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{ background: `conic-gradient(${color} ${pct}%, transparent ${pct}%)`, borderRadius: "inherit", transform: "rotate(-90deg)" }} />
      </div>
      <span className="text-5xl font-black leading-none" style={{ color }}>{score}</span>
      <span className="text-[9px] text-white/40 font-semibold uppercase tracking-widest mt-0.5">/10</span>
      <span className="text-[9px] font-bold mt-1.5 px-2 py-0.5 rounded-full bg-white/5" style={{ color }}>{label}</span>
    </div>
  );
}

export function DealCard({ result }: DealCardProps) {
  const [copied, setCopied] = useState(false);
  const [expandedAlt, setExpandedAlt] = useState<number | null>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(result.negotiationLine);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const isBudgetFriendly = result.score >= 8;

  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-3xl mx-auto mt-8 mb-4"
    >
      {/* Glow layer */}
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-primary/30 via-indigo-500/20 to-purple-600/30 rounded-[2.2rem] blur-2xl opacity-50 group-hover:opacity-80 transition-all duration-700" />

        <div className="relative rounded-[2rem] overflow-hidden border border-white/[0.08] bg-[rgba(7,8,18,0.92)] backdrop-blur-2xl">

          {/* ── Header ── */}
          <div className="relative p-7 pb-6 overflow-hidden">
            {/* Decorative corner glow */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-primary/8 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
            {isBudgetFriendly && (
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-emerald-500/0 via-emerald-500/60 to-emerald-500/0" />
            )}

            <div className="flex justify-between items-start gap-4 relative z-10">
              <div className="flex-1 min-w-0">
                {/* Badge */}
                <div className="flex items-center gap-2 mb-4">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 text-primary text-[11px] font-bold uppercase tracking-wider border border-primary/20">
                    <TrendingDown className="w-3 h-3" />
                    <span>Best Deal Found</span>
                  </div>
                  {isBudgetFriendly && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[11px] font-bold uppercase tracking-wider border border-emerald-500/20">
                      <Flame className="w-3 h-3" />
                      <span>Hot Pick</span>
                    </div>
                  )}
                </div>

                {/* Price */}
                <div className="flex items-baseline gap-3 mb-1.5">
                  <h2 className="text-5xl font-black text-white tracking-tight leading-none">{result.bestDeal.price}</h2>
                </div>

                <p className="text-white/55 font-medium mb-3">
                  via <span className="text-white/85 font-bold">{result.bestDeal.platform}</span>
                </p>

                <p className="text-sm text-white/60 leading-relaxed max-w-md">{result.bestDeal.description}</p>

                {result.bestDeal.url && (
                  <a
                    href={result.bestDeal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 mt-5 px-6 py-2.5 bg-white text-black rounded-full text-sm font-bold hover:bg-white/90 active:scale-95 transition-all shadow-[0_0_25px_rgba(255,255,255,0.12)] group/btn"
                  >
                    <span>View Deal</span>
                    <ArrowUpRight className="w-4 h-4 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
                  </a>
                )}
              </div>

              <div className="flex-shrink-0">
                <ScoreMeter score={result.score} />
              </div>
            </div>

            {/* Score bar */}
            <div className="mt-6 relative z-10">
              <div className="flex items-center justify-between text-[11px] text-white/30 mb-1.5">
                <span className="font-medium">Deal quality score</span>
                <span className="font-bold text-white/50">{result.score}/10</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(result.score / 10) * 100}%` }}
                  transition={{ delay: 0.4, duration: 0.8, ease: "easeOut" }}
                  className={`h-full rounded-full ${result.score >= 8 ? "bg-gradient-to-r from-emerald-400 to-emerald-500" : result.score >= 6 ? "bg-gradient-to-r from-amber-400 to-amber-500" : "bg-gradient-to-r from-rose-400 to-rose-500"}`}
                />
              </div>
            </div>
          </div>

          {/* ── Divider ── */}
          <div className="h-px bg-white/[0.05] mx-7" />

          {/* ── Body ── */}
          <div className="grid grid-cols-1 md:grid-cols-2">

            {/* Left column */}
            <div className="p-7 space-y-6 border-b md:border-b-0 md:border-r border-white/[0.05]">

              {/* AI Verdict */}
              <div>
                <h4 className="flex items-center gap-2 text-xs font-bold text-white/50 uppercase tracking-widest mb-3">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  AI Verdict
                </h4>
                <p className="text-sm text-white/70 leading-relaxed">{result.summary}</p>
              </div>

              {/* Red flags */}
              {result.redFlags?.length > 0 && (
                <div>
                  <h4 className="flex items-center gap-2 text-xs font-bold text-white/50 uppercase tracking-widest mb-3">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                    Watch Out For
                  </h4>
                  <div className="space-y-2.5">
                    {result.redFlags.map((flag, i) => (
                      <div key={i} className="flex gap-3 items-start p-3 rounded-xl bg-rose-500/5 border border-rose-500/10">
                        <div className="w-5 h-5 rounded-full bg-rose-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-rose-400 text-[10px] font-bold">{i + 1}</span>
                        </div>
                        <p className="text-sm text-white/65 leading-relaxed">{flag}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right column */}
            <div className="p-7 space-y-6">

              {/* Negotiation script */}
              <div>
                <h4 className="flex items-center gap-2 text-xs font-bold text-white/50 uppercase tracking-widest mb-3">
                  <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                  Negotiation Script
                </h4>
                <div className="relative group/copy">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-primary/10 to-indigo-500/10 border border-primary/20 text-sm text-white/80 font-serif italic leading-relaxed">
                    "{result.negotiationLine}"
                  </div>
                  <button
                    onClick={handleCopy}
                    className="absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/15 text-white/50 hover:text-white text-[11px] font-semibold opacity-0 group-hover/copy:opacity-100 transition-all backdrop-blur-sm"
                  >
                    {copied ? <><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /><span className="text-emerald-400">Copied!</span></> : <><Copy className="w-3.5 h-3.5" /><span>Copy</span></>}
                  </button>
                </div>
              </div>

              {/* Alternatives */}
              {result.alternatives?.length > 0 && (
                <div>
                  <h4 className="flex items-center gap-2 text-xs font-bold text-white/50 uppercase tracking-widest mb-3">
                    <Package className="w-3.5 h-3.5 text-white/30" />
                    Alternatives
                  </h4>
                  <div className="space-y-2">
                    {result.alternatives.map((alt, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 + i * 0.1 }}
                        onClick={() => setExpandedAlt(expandedAlt === i ? null : i)}
                        className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.12] hover:bg-white/[0.06] transition-all cursor-pointer group/alt"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="w-6 h-6 rounded-lg bg-white/8 flex items-center justify-center text-[11px] font-bold text-white/40 flex-shrink-0">
                              {i + 1}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-white/85 text-sm truncate">{alt.platform}</p>
                              {expandedAlt === i && (
                                <motion.p
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: "auto" }}
                                  className="text-[11px] text-white/45 mt-1 leading-snug"
                                >
                                  {alt.description}
                                </motion.p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0 pl-3">
                            <span className="font-black text-white text-sm">{alt.price}</span>
                            {alt.url && (
                              <a
                                href={alt.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-all"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                  <p className="text-[10px] text-white/20 mt-2 text-center">Tap an alternative to see details</p>
                </div>
              )}
            </div>
          </div>

          {/* ── Footer ── */}
          <div className="px-7 py-4 border-t border-white/[0.05] flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-white/20" />
              <span className="text-[11px] text-white/25">Prices from live web search · May vary</span>
            </div>
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className={`w-3 h-3 ${i < Math.round(result.score / 2) ? "fill-amber-400 text-amber-400" : "text-white/10"}`} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

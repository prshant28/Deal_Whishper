import { SearchResponse } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import {
  ExternalLink, Copy, AlertTriangle, ShieldCheck, CheckCircle2,
  TrendingDown, Star, Sparkles, Package
} from "lucide-react";
import { useState } from "react";

interface DealCardProps {
  result: SearchResponse;
}

function ScoreRing({ score }: { score: number }) {
  const color =
    score >= 8 ? "text-emerald-400" : score >= 6 ? "text-amber-400" : "text-rose-400";
  const label =
    score >= 8 ? "Excellent Deal" : score >= 6 ? "Good Deal" : score >= 4 ? "Fair Deal" : "Poor Value";

  return (
    <div className="flex flex-col items-center justify-center w-24 h-24 rounded-2xl bg-white/5 border border-white/10 relative">
      <span className={`text-4xl font-bold ${color}`}>{score}</span>
      <span className="text-[9px] text-white/40 uppercase tracking-widest font-semibold">/10</span>
      <span className={`text-[9px] font-semibold mt-0.5 ${color}`}>{label}</span>
    </div>
  );
}

export function DealCard({ result }: DealCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(result.negotiationLine);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="w-full max-w-3xl mx-auto mt-8 mb-4"
    >
      {/* Card glow */}
      <div className="relative group">
        <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/40 via-indigo-500/30 to-purple-600/40 rounded-[2rem] blur-xl opacity-60 group-hover:opacity-100 transition duration-700" />

        <div className="relative rounded-[2rem] overflow-hidden border border-white/10 bg-[rgba(10,10,20,0.85)] backdrop-blur-2xl">

          {/* ── Top Header ── */}
          <div className="relative p-7 pb-5 border-b border-white/5 overflow-hidden">
            <div className="absolute top-0 right-0 w-72 h-72 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />

            <div className="flex justify-between items-start relative z-10">
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-primary/20 text-primary text-[11px] font-bold uppercase tracking-wider mb-4 border border-primary/25">
                  <TrendingDown className="w-3.5 h-3.5" />
                  <span>Best Deal Found</span>
                </div>

                <div className="flex items-baseline space-x-3 mb-1.5">
                  <h2 className="text-4xl font-bold text-white tracking-tight">{result.bestDeal.price}</h2>
                  {result.score >= 8 && (
                    <span className="inline-flex items-center space-x-1 text-emerald-400 text-xs font-semibold">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Top Pick</span>
                    </span>
                  )}
                </div>

                <p className="text-base text-white/60 font-medium mb-3">
                  via{" "}
                  <span className="text-white/90 font-semibold">{result.bestDeal.platform}</span>
                </p>

                <p className="text-sm text-white/65 leading-relaxed max-w-lg">
                  {result.bestDeal.description}
                </p>
              </div>

              <div className="ml-6 flex-shrink-0">
                <ScoreRing score={result.score} />
              </div>
            </div>

            {result.bestDeal.url && (
              <a
                href={result.bestDeal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-2 mt-5 px-6 py-2.5 bg-white text-black rounded-full text-sm font-semibold hover:bg-white/90 active:scale-95 transition-all shadow-[0_0_20px_rgba(255,255,255,0.15)]"
              >
                <span>View Deal</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>

          {/* ── Body ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/5">

            {/* Left: Summary + Red Flags */}
            <div className="p-7 space-y-7">
              <div>
                <h4 className="flex items-center space-x-2 text-sm font-semibold text-white mb-3">
                  <ShieldCheck className="w-4.5 h-4.5 text-emerald-400" />
                  <span>AI Verdict</span>
                </h4>
                <p className="text-sm text-white/65 leading-relaxed">{result.summary}</p>
              </div>

              {result.redFlags?.length > 0 && (
                <div>
                  <h4 className="flex items-center space-x-2 text-sm font-semibold text-white mb-3">
                    <AlertTriangle className="w-4.5 h-4.5 text-rose-400" />
                    <span>Watch Out For</span>
                  </h4>
                  <ul className="space-y-2.5">
                    {result.redFlags.map((flag, idx) => (
                      <li key={idx} className="flex items-start space-x-2.5 text-sm text-white/65">
                        <div className="w-1.5 h-1.5 rounded-full bg-rose-400/60 mt-1.5 flex-shrink-0" />
                        <span>{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Right: Negotiation + Alternatives */}
            <div className="p-7 space-y-7 bg-white/[0.015]">
              <div>
                <h4 className="flex items-center space-x-2 text-sm font-semibold text-white mb-3">
                  <CheckCircle2 className="w-4.5 h-4.5 text-primary" />
                  <span>Negotiation Script</span>
                </h4>
                <div className="relative group/copy">
                  <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20 text-sm text-white/85 italic font-serif leading-relaxed">
                    "{result.negotiationLine}"
                  </div>
                  <button
                    onClick={handleCopy}
                    className="absolute top-2.5 right-2.5 p-2 rounded-xl bg-black/50 text-white/50 hover:text-white opacity-0 group-hover/copy:opacity-100 transition-all backdrop-blur-sm"
                    title="Copy script"
                  >
                    {copied ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {copied && (
                  <p className="text-xs text-emerald-400 mt-2 font-medium">✓ Copied to clipboard</p>
                )}
              </div>

              {result.alternatives?.length > 0 && (
                <div>
                  <h4 className="flex items-center space-x-2 text-xs font-semibold text-white/40 uppercase tracking-widest mb-3">
                    <Package className="w-3.5 h-3.5" />
                    <span>Alternatives</span>
                  </h4>
                  <div className="space-y-2.5">
                    {result.alternatives.map((alt, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-center p-3.5 rounded-xl bg-white/5 border border-white/5 hover:border-white/15 transition-colors group/alt"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs w-4 h-4 rounded-full bg-white/10 flex items-center justify-center text-white/40 font-bold flex-shrink-0">
                              {idx + 1}
                            </span>
                            <p className="font-semibold text-white/90 text-sm truncate">{alt.platform}</p>
                          </div>
                          <p className="text-[11px] text-white/40 line-clamp-1 mt-0.5 pl-6">{alt.description}</p>
                        </div>
                        <div className="text-right pl-3 flex-shrink-0">
                          <p className="font-bold text-white text-sm">{alt.price}</p>
                          {alt.url && (
                            <a
                              href={alt.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-primary/70 hover:text-primary flex items-center justify-end space-x-0.5 mt-0.5"
                            >
                              <span>View</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Score breakdown */}
              <div className="pt-2 border-t border-white/5">
                <div className="flex items-center justify-between text-xs text-white/30">
                  <span>Value score</span>
                  <div className="flex items-center space-x-1">
                    {[...Array(10)].map((_, i) => (
                      <div
                        key={i}
                        className={`w-3 h-1.5 rounded-full transition-all ${
                          i < result.score
                            ? result.score >= 8
                              ? "bg-emerald-400"
                              : result.score >= 6
                              ? "bg-amber-400"
                              : "bg-rose-400"
                            : "bg-white/10"
                        }`}
                      />
                    ))}
                    <span className="ml-1 text-white/50 font-medium">{result.score}/10</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

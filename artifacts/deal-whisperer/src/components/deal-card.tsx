import { SearchResponse } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { ExternalLink, Copy, AlertTriangle, ShieldCheck, CheckCircle2, ChevronRight, TrendingDown } from "lucide-react";
import { useState } from "react";

interface DealCardProps {
  result: SearchResponse;
}

export function DealCard({ result }: DealCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(result.negotiationLine);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="w-full max-w-3xl mx-auto mt-8 mb-24"
    >
      <div className="relative group">
        {/* Glow effect behind card */}
        <div className="absolute -inset-1 bg-gradient-to-r from-primary/30 via-indigo-500/30 to-purple-600/30 rounded-[2rem] blur-xl opacity-50 group-hover:opacity-100 transition duration-1000"></div>
        
        <div className="relative glass-panel rounded-[2rem] overflow-hidden">
          
          {/* Header Section */}
          <div className="p-8 pb-6 border-b border-white/5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
            
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div>
                <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-primary/20 text-primary text-xs font-semibold uppercase tracking-wider mb-4 border border-primary/20">
                  <TrendingDown className="w-3.5 h-3.5" />
                  <span>Best Deal Found</span>
                </div>
                <h2 className="text-4xl font-display font-bold text-white mb-2 tracking-tight">
                  {result.bestDeal.price}
                </h2>
                <p className="text-xl text-white/70 font-medium">
                  via {result.bestDeal.platform}
                </p>
              </div>
              
              {/* Score Badge */}
              <div className="flex flex-col items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-white/5 border border-white/10 shadow-inner">
                <span className="text-3xl font-display font-bold text-white">{result.score}</span>
                <span className="text-[10px] text-white/50 uppercase tracking-widest font-semibold mt-0.5">/ 10</span>
              </div>
            </div>
            
            <p className="text-white/80 leading-relaxed text-sm max-w-2xl relative z-10">
              {result.bestDeal.description}
            </p>
            
            {result.bestDeal.url && (
              <a 
                href={result.bestDeal.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-2 mt-6 px-6 py-3 bg-white text-black hover:bg-white/90 rounded-full font-semibold transition-all hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.2)]"
              >
                <span>View Deal</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/5">
            {/* Left Column: Summary & Red Flags */}
            <div className="p-8 space-y-8">
              <div>
                <h4 className="text-white font-semibold flex items-center space-x-2 mb-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span>AI Verdict</span>
                </h4>
                <p className="text-sm text-white/70 leading-relaxed">
                  {result.summary}
                </p>
              </div>

              {result.redFlags && result.redFlags.length > 0 && (
                <div>
                  <h4 className="text-white font-semibold flex items-center space-x-2 mb-3">
                    <AlertTriangle className="w-5 h-5 text-rose-400" />
                    <span>Watch Out For</span>
                  </h4>
                  <ul className="space-y-2">
                    {result.redFlags.map((flag, idx) => (
                      <li key={idx} className="flex items-start space-x-2 text-sm text-white/70">
                        <div className="w-1.5 h-1.5 rounded-full bg-rose-400/50 mt-1.5 flex-shrink-0" />
                        <span>{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Right Column: Negotiation & Alternatives */}
            <div className="p-8 space-y-8 bg-white/[0.01]">
              <div>
                <h4 className="text-white font-semibold mb-3 flex items-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                  <span>Negotiation Script</span>
                </h4>
                <div className="relative group/copy">
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-sm text-white/80 italic font-serif relative">
                    "{result.negotiationLine}"
                  </div>
                  <button 
                    onClick={handleCopy}
                    className="absolute top-2 right-2 p-2 rounded-lg bg-black/40 text-white/60 hover:text-white opacity-0 group-hover/copy:opacity-100 transition-opacity backdrop-blur-md"
                    title="Copy to clipboard"
                  >
                    {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {result.alternatives && result.alternatives.length > 0 && (
                <div>
                  <h4 className="text-white font-semibold mb-3 text-sm uppercase tracking-wider text-white/50">
                    Alternative Options
                  </h4>
                  <div className="space-y-3">
                    {result.alternatives.map((alt, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-colors">
                        <div>
                          <p className="font-medium text-white/90 text-sm">{alt.platform}</p>
                          <p className="text-xs text-white/50 line-clamp-1">{alt.description}</p>
                        </div>
                        <div className="text-right pl-4">
                          <p className="font-bold text-white whitespace-nowrap">{alt.price}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </motion.div>
  );
}

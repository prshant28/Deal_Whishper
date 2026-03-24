import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface WaveformProps {
  isPlaying: boolean;
  className?: string;
}

export function Waveform({ isPlaying, className }: WaveformProps) {
  return (
    <div className={cn("flex items-end space-x-1 h-6", className)}>
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className={cn(
            "w-1.5 bg-primary rounded-full transition-all duration-300",
            isPlaying ? "waveform-bar" : "h-1"
          )}
        />
      ))}
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="flex items-center space-x-1.5 p-4 glass-panel rounded-2xl w-fit rounded-tl-sm">
      <div className="w-2 h-2 rounded-full bg-white/60 typing-dot" />
      <div className="w-2 h-2 rounded-full bg-white/60 typing-dot" />
      <div className="w-2 h-2 rounded-full bg-white/60 typing-dot" />
    </div>
  );
}

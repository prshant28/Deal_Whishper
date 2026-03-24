import { useState, useCallback, useRef, useEffect } from 'react';

export function useAudioPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const playBase64 = useCallback((base64: string, mimeType: string) => {
    // Stop any currently playing audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    try {
      const src = `data:${mimeType};base64,${base64}`;
      const audio = new Audio(src);
      audioRef.current = audio;

      audio.onplay = () => setIsPlaying(true);
      audio.onended = () => setIsPlaying(false);
      audio.onerror = (e) => {
        console.error("Audio playback error", e);
        setIsPlaying(false);
      };

      audio.play().catch(e => {
        console.error("Failed to play audio. Browser might require interaction.", e);
        setIsPlaying(false);
      });
    } catch (e) {
      console.error("Error creating audio object", e);
      setIsPlaying(false);
    }
  }, []);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  return { isPlaying, playBase64, stop };
}

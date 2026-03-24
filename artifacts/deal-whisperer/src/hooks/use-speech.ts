import { useState, useEffect, useCallback, useRef } from 'react';

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(false);
  const [permissionState, setPermissionState] = useState<'unknown' | 'granted' | 'denied' | 'prompt'>('unknown');
  const recognitionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition not supported in this browser.");
      return;
    }

    setIsSupported(true);

    const reco = new SpeechRecognition();
    reco.continuous = false;
    reco.interimResults = true;
    reco.lang = 'en-US';
    reco.maxAlternatives = 1;

    reco.onstart = () => {
      setIsListening(true);
      setError(null);
    };

    reco.onresult = (event: any) => {
      let currentTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        currentTranscript += event.results[i][0].transcript;
      }
      setTranscript(currentTranscript);
    };

    reco.onerror = (event: any) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError('Microphone access denied. Please allow microphone in your browser settings.');
        setPermissionState('denied');
      } else if (event.error === 'no-speech') {
        setError(null);
      } else {
        setError(event.error);
      }
      setIsListening(false);
    };

    reco.onend = () => {
      setIsListening(false);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };

    recognitionRef.current = reco;

    // Check existing permission state
    if (navigator.permissions) {
      navigator.permissions.query({ name: 'microphone' as PermissionName }).then(result => {
        setPermissionState(result.state as any);
        result.onchange = () => setPermissionState(result.state as any);
      }).catch(() => {});
    }
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setPermissionState('granted');
      setError(null);
      return true;
    } catch (err: any) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setPermissionState('denied');
        setError('Microphone access denied. Please allow microphone in your browser settings.');
      } else {
        setError('Could not access microphone: ' + err.message);
      }
      return false;
    }
  }, []);

  const startListening = useCallback(async () => {
    if (!recognitionRef.current) return;

    setTranscript('');

    // If permission unknown or never asked, request it first
    if (permissionState === 'unknown' || permissionState === 'prompt') {
      const granted = await requestPermission();
      if (!granted) return;
    }

    // Stop any previous recognition silently
    try { recognitionRef.current.abort(); } catch (_) {}

    try {
      recognitionRef.current.start();
    } catch (e: any) {
      // Already started — abort and retry
      try {
        recognitionRef.current.abort();
        setTimeout(() => {
          try { recognitionRef.current.start(); } catch (_) {}
        }, 150);
      } catch (_) {}
    }
  }, [permissionState, requestPermission]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (_) {}
    }
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  return {
    isListening,
    transcript,
    setTranscript,
    startListening,
    stopListening,
    toggleListening,
    requestPermission,
    permissionState,
    error,
    isSupported,
  };
}

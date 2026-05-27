import React, { useState, useEffect } from "react";
import { Mic, MicOff, AlertCircle } from "lucide-react";
import { ColorTheme } from "../types";

interface VoiceInputProps {
  theme: ColorTheme;
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

export const VoiceInput: React.FC<VoiceInputProps> = ({
  theme,
  onTranscript,
  disabled = false,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    // Check Web Speech API support
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = "en-US";

      rec.onstart = () => {
        setIsListening(true);
        setErrorText(null);
      };

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          onTranscript(transcript);
        }
      };

      rec.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        if (event.error === "not-allowed") {
          setErrorText("Access denied. Please check site permissions.");
        } else {
          setErrorText(`Voice input error: ${event.error}`);
        }
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      setRecognition(rec);
    }
  }, [onTranscript]);

  const toggleListening = () => {
    if (!recognition) {
      setErrorText("Voice input is not supported in this browser.");
      return;
    }

    if (isListening) {
      recognition.stop();
    } else {
      try {
        setErrorText(null);
        recognition.start();
      } catch (err: any) {
        console.error("Failed to start speech recognition:", err);
        setErrorText("Speech recognition already running or blocked.");
      }
    }
  };

  const isSupported = !!recognition;

  return (
    <div id="voice-input-wrapper" className="relative shrink-0">
      {/* Microphone Button */}
      <button
        id="toggle-voice-btn"
        type="button"
        onClick={toggleListening}
        disabled={disabled || !isSupported}
        title={isSupported ? "Voice-to-text task entry" : "Voice input not supported"}
        className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all duration-300 relative overflow-hidden cursor-pointer ${
          !isSupported
            ? "bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed"
            : isListening
            ? "bg-red-500 border-red-600 text-white shadow-lg shadow-red-200 animate-pulse"
            : `${theme.cardClass} hover:border-slate-300 ${theme.textClass}`
        }`}
      >
        {isListening ? (
          <div className="flex items-center justify-center gap-[2px]">
            {/* Pulsing micro voice waves */}
            <span className="w-[3px] h-3 bg-white rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
            <span className="w-[3px] h-4 bg-white rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
            <span className="w-[3px] h-3 bg-white rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
          </div>
        ) : isSupported ? (
          <Mic size={18} />
        ) : (
          <MicOff size={18} />
        )}
      </button>

      {/* Floating status error notice */}
      {errorText && (
        <div
          id="speech-recognition-error"
          className="absolute right-0 top-12 mt-1 z-50 bg-rose-50 text-rose-700 text-xs py-1.5 px-3 rounded-lg border border-rose-200/50 shadow-md flex items-center gap-1.5 whitespace-nowrap"
        >
          <AlertCircle size={12} className="shrink-0" />
          <span>{errorText}</span>
          <button
            onClick={() => setErrorText(null)}
            className="ml-1 hover:text-rose-950 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* Mic Active Listening Label */}
      {isListening && (
        <div className="absolute right-0 top-12 mt-1 z-30 bg-slate-900 text-white text-[10px] uppercase tracking-wider py-1 px-2.5 rounded-md shadow-md animate-fade-in font-mono whitespace-nowrap">
          Listening... Speak clearly
        </div>
      )}
    </div>
  );
};

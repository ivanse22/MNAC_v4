import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback
} from 'react';
import { ArtWork, Itinerary, UserRole } from '../types';
import { ARTWORKS_DATA } from '../data/artworks';
import {
  TtsVoiceName,
  getPreloadedAudioPath,
  getVoiceDisplayName,
  generateTourScript,
  textToSpeech
} from '../services/geminiService';

interface AmbientAudioContextValue {
  activeArtwork: ArtWork | null;
  activeTour: Itinerary | null;
  stopIndex: number;
  isPlaying: boolean;
  isLoadingAudio: boolean;
  progress: number; // 0..100
  duration: number; // seconds
  currentTime: number; // seconds
  script: string;
  selectedVoice: TtsVoiceName;
  playbackSpeed: number;
  voiceEngineLabel: string;
  playSingleArtwork: (artwork: ArtWork, role?: UserRole, voice?: TtsVoiceName) => Promise<void>;
  startTourPlayback: (
    tour: Itinerary,
    index: number,
    role?: UserRole,
    voice?: TtsVoiceName
  ) => Promise<void>;
  togglePlay: () => void;
  seekToPercent: (percent: number) => void;
  nextStop: () => void;
  prevStop: () => void;
  selectStop: (index: number) => void;
  setVoice: (voice: TtsVoiceName) => void;
  setSpeed: (speed: number) => void;
  dismissAudio: () => void;
}

const AmbientAudioContext = createContext<AmbientAudioContextValue | null>(null);

export const useAmbientAudio = (): AmbientAudioContextValue => {
  const ctx = useContext(AmbientAudioContext);
  if (!ctx) {
    throw new Error('useAmbientAudio must be used within AmbientAudioProvider');
  }
  return ctx;
};

export const AmbientAudioProvider: React.FC<{ children: React.ReactNode; userRole: UserRole }> = ({
  children,
  userRole
}) => {
  const [activeArtwork, setActiveArtwork] = useState<ArtWork | null>(null);
  const [activeTour, setActiveTour] = useState<Itinerary | null>(null);
  const [stopIndex, setStopIndex] = useState<number>(0);

  const [selectedVoice, setSelectedVoice] = useState<TtsVoiceName>('Aoede');
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [voiceEngineLabel, setVoiceEngineLabel] = useState<string>('Voz Neuronal · Elvira');

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [script, setScript] = useState<string>('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const requestIdRef = useRef<number>(0);
  const roleRef = useRef<UserRole>(userRole);
  roleRef.current = userRole;

  const cleanupSpeechAndBlob = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, []);

  const loadAndPlayArtwork = useCallback(
    async (
      artwork: ArtWork,
      voice: TtsVoiceName,
      role: UserRole,
      autoPlay = true
    ) => {
      const reqId = ++requestIdRef.current;
      cleanupSpeechAndBlob();

      if (audioRef.current) {
        audioRef.current.pause();
      }

      setActiveArtwork(artwork);
      setIsLoadingAudio(true);
      setProgress(0);
      setCurrentTime(0);
      setDuration(0);

      const narrator = getVoiceDisplayName(voice);
      const preloadedUrl = getPreloadedAudioPath(artwork.id, voice);

      let hasPreloaded = false;
      try {
        const head = await fetch(preloadedUrl, { method: 'HEAD' });
        const ct = head.headers.get('content-type') || '';
        hasPreloaded = head.ok && !ct.includes('text/html');
      } catch {
        hasPreloaded = false;
      }

      if (reqId !== requestIdRef.current) return;

      const curatedScript = `${artwork.title}, de ${artwork.artist}, año ${artwork.year}. ${artwork.description}`;

      if (hasPreloaded && audioRef.current) {
        setScript(curatedScript);
        setVoiceEngineLabel(`Voz Neuronal · ${narrator}`);
        audioRef.current.src = preloadedUrl;
        audioRef.current.playbackRate = playbackSpeed;
        setIsLoadingAudio(false);
        if (autoPlay) {
          audioRef.current
            .play()
            .then(() => {
              if (reqId === requestIdRef.current) setIsPlaying(true);
            })
            .catch(() => {
              if (reqId === requestIdRef.current) setIsPlaying(false);
            });
        }
        return;
      }

      // Fallback a Gemini TTS o síntesis del navegador
      const generatedText = await generateTourScript(artwork, role);
      if (reqId !== requestIdRef.current) return;
      setScript(generatedText);

      const ttsUrl = await textToSpeech(generatedText, voice);
      if (reqId !== requestIdRef.current) {
        if (ttsUrl) URL.revokeObjectURL(ttsUrl);
        return;
      }

      setIsLoadingAudio(false);
      if (ttsUrl && audioRef.current) {
        blobUrlRef.current = ttsUrl;
        setVoiceEngineLabel(`Gemini TTS · ${narrator}`);
        audioRef.current.src = ttsUrl;
        audioRef.current.playbackRate = playbackSpeed;
        if (autoPlay) {
          audioRef.current
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        }
      } else if (autoPlay && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        setVoiceEngineLabel('Voz del Sistema');
        const utt = new SpeechSynthesisUtterance(generatedText);
        utt.lang = 'es-ES';
        utt.rate = playbackSpeed * 0.96;
        utt.onend = () => {
          setIsPlaying(false);
          setProgress(100);
        };
        window.speechSynthesis.speak(utt);
        setIsPlaying(true);
      }
    },
    [cleanupSpeechAndBlob, playbackSpeed]
  );

  const playSingleArtwork = useCallback(
    async (artwork: ArtWork, role?: UserRole, voice?: TtsVoiceName) => {
      const targetVoice = voice || selectedVoice;
      if (voice && voice !== selectedVoice) setSelectedVoice(voice);
      // Si ya es la misma obra individual cargada, solo alternar play/pause
      if (activeArtwork?.id === artwork.id && !activeTour && audioRef.current?.src) {
        if (isPlaying) {
          audioRef.current.pause();
          setIsPlaying(false);
        } else {
          audioRef.current
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        }
        return;
      }
      setActiveTour(null);
      setStopIndex(0);
      await loadAndPlayArtwork(artwork, targetVoice, role ?? roleRef.current, true);
    },
    [activeArtwork?.id, activeTour, isPlaying, loadAndPlayArtwork, selectedVoice]
  );

  const startTourPlayback = useCallback(
    async (tour: Itinerary, index: number, role?: UserRole, voice?: TtsVoiceName) => {
      const targetVoice = voice || selectedVoice;
      if (voice && voice !== selectedVoice) setSelectedVoice(voice);
      const clampedIdx = Math.max(0, Math.min(tour.stops.length - 1, index));
      const stopArtId = tour.stops[clampedIdx];
      const art = ARTWORKS_DATA.find((a) => a.id === stopArtId);
      if (!art) return;

      // Si ya estamos exactamente en este mismo tour, parada y voz, conservar reproducción continua sin reiniciar!
      if (
        activeTour?.id === tour.id &&
        stopIndex === clampedIdx &&
        activeArtwork?.id === art.id &&
        targetVoice === selectedVoice &&
        audioRef.current?.src
      ) {
        return;
      }

      setActiveTour(tour);
      setStopIndex(clampedIdx);
      await loadAndPlayArtwork(art, targetVoice, role ?? roleRef.current, true);
    },
    [activeArtwork?.id, activeTour?.id, loadAndPlayArtwork, selectedVoice, stopIndex]
  );

  const togglePlay = useCallback(() => {
    if (!activeArtwork || isLoadingAudio) return;
    if (isPlaying) {
      audioRef.current?.pause();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.pause();
      }
      setIsPlaying(false);
    } else {
      if (audioRef.current?.src) {
        audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.resume();
        setIsPlaying(true);
      }
    }
  }, [activeArtwork, isLoadingAudio, isPlaying]);

  const seekToPercent = useCallback((percent: number) => {
    const clamped = Math.max(0, Math.min(100, percent));
    setProgress(clamped);
    if (audioRef.current && audioRef.current.duration) {
      const nextTime = (clamped / 100) * audioRef.current.duration;
      audioRef.current.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  }, []);

  const selectStop = useCallback(
    (index: number) => {
      if (!activeTour || index < 0 || index >= activeTour.stops.length) return;
      const art = ARTWORKS_DATA.find((a) => a.id === activeTour.stops[index]);
      if (!art) return;
      setStopIndex(index);
      loadAndPlayArtwork(art, selectedVoice, roleRef.current, true);
    },
    [activeTour, loadAndPlayArtwork, selectedVoice]
  );

  const nextStop = useCallback(() => {
    if (activeTour && stopIndex < activeTour.stops.length - 1) {
      selectStop(stopIndex + 1);
    }
  }, [activeTour, selectStop, stopIndex]);

  const prevStop = useCallback(() => {
    if (activeTour && stopIndex > 0) {
      selectStop(stopIndex - 1);
    }
  }, [activeTour, selectStop, stopIndex]);

  const setVoice = useCallback(
    (voice: TtsVoiceName) => {
      if (voice === selectedVoice) return;
      setSelectedVoice(voice);
      if (activeArtwork) {
        loadAndPlayArtwork(activeArtwork, voice, roleRef.current, isPlaying || true);
      }
    },
    [activeArtwork, isPlaying, loadAndPlayArtwork, selectedVoice]
  );

  const setSpeed = useCallback((speed: number) => {
    setPlaybackSpeed(speed);
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, []);

  const dismissAudio = useCallback(() => {
    requestIdRef.current += 1;
    audioRef.current?.pause();
    if (audioRef.current) audioRef.current.removeAttribute('src');
    cleanupSpeechAndBlob();
    setIsPlaying(false);
    setActiveArtwork(null);
    setActiveTour(null);
    setProgress(0);
    setCurrentTime(0);
    setDuration(0);
  }, [cleanupSpeechAndBlob]);

  useEffect(() => {
    return () => {
      cleanupSpeechAndBlob();
    };
  }, [cleanupSpeechAndBlob]);

  return (
    <AmbientAudioContext.Provider
      value={{
        activeArtwork,
        activeTour,
        stopIndex,
        isPlaying,
        isLoadingAudio,
        progress,
        duration,
        currentTime,
        script,
        selectedVoice,
        playbackSpeed,
        voiceEngineLabel,
        playSingleArtwork,
        startTourPlayback,
        togglePlay,
        seekToPercent,
        nextStop,
        prevStop,
        selectStop,
        setVoice,
        setSpeed,
        dismissAudio
      }}
    >
      {children}
      <audio
        ref={audioRef}
        onLoadedMetadata={() => {
          if (audioRef.current?.duration) setDuration(audioRef.current.duration);
        }}
        onTimeUpdate={() => {
          if (audioRef.current && audioRef.current.duration) {
            const cur = audioRef.current.currentTime;
            const dur = audioRef.current.duration;
            setCurrentTime(cur);
            setDuration(dur);
            setProgress((cur / dur) * 100 || 0);
          }
        }}
        onEnded={() => {
          setIsPlaying(false);
          setProgress(100);
        }}
      />
    </AmbientAudioContext.Provider>
  );
};

"use client";

import { useEffect, useRef, useState, useCallback } from "react";

export function useRetroAudio() {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  
  const [isMuted, setIsMuted] = useState(false); // Default to ON

  // Load state on mount
  useEffect(() => {
    const saved = localStorage.getItem("lgxd_bgm_muted");
    if (saved === "true") {
      setIsMuted(true);
    }
  }, []);

  // Save state on change
  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      localStorage.setItem("lgxd_bgm_muted", String(next));
      
      // If we are unmuting, we must explicitly start the BGM here because 
      // toggleMute is the user-gesture event handler that unlocks the audio context
      if (!next) {
        // We use a small timeout to ensure state settles, but since it's web audio,
        // it doesn't strictly depend on React state, just the AudioContext
      }
      return next;
    });
  }, []);

  const ensureCtxRunning = async () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === "suspended") {
      await audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const getCtxSync = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioCtxRef.current;
  };

  const playTone = (freq: number, type: OscillatorType, duration: number, vol = 0.1, startTimeOffset = 0) => {
    const ctx = getCtxSync();
    
    // Web Audio Best Practice: ALWAYS schedule slightly in the future (20ms) 
    // to avoid main-thread timing jitter and ensure setValueAtTime isn't ignored.
    const startTime = ctx.currentTime + startTimeOffset + 0.02;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    
    // Envelope to avoid clicking (smooth fade out)
    gain.gain.setValueAtTime(vol, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(startTime);
    osc.stop(startTime + duration);
  };

  const playBoot = useCallback(async () => {
    await ensureCtxRunning(); // Ensure context is fully running before reading currentTime
    const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
    notes.forEach((freq, i) => {
      // Add a 150ms initial delay (0.15 + ...) exclusively for the boot sequence.
      // Since it's the very first sound, OS audio hardware is often "asleep" and takes 
      // ~50-150ms to initialize the physical output stream. If we start exactly at 0, 
      // the first notes get silently swallowed by the sleeping hardware.
      playTone(freq, "square", 0.15, 0.08, 0.15 + (i * 0.1)); 
    });
  }, []);

  const playBlip = useCallback(async (offset = 0) => {
    await ensureCtxRunning();
    playTone(400 + offset, "square", 0.05, 0.05);
  }, []);

  const playBubble = useCallback(async () => {
    const ctx = await ensureCtxRunning();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    const startTime = ctx.currentTime + 0.02; // Jitter buffer
    
    // Bubble sound is a sine wave that sweeps quickly downwards in pitch
    osc.type = "sine";
    const startFreq = 800 + Math.random() * 400; // Between 800-1200Hz
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(startFreq / 4, startTime + 0.1);
    
    // Quick pop envelope
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.08, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.1);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(startTime);
    osc.stop(startTime + 0.1);
  }, []);

  const playTick = useCallback(async () => {
    await ensureCtxRunning();
    playTone(1200, "triangle", 0.02, 0.01);
  }, []);

  const playConfirm = useCallback(async () => {
    await ensureCtxRunning();
    playTone(523.25, "square", 0.1, 0.08, 0);
    playTone(659.25, "square", 0.3, 0.08, 0.1); // C5 -> E5
  }, []);

  const playError = useCallback(async () => {
    await ensureCtxRunning();
    // Two dissonant low notes
    playTone(150, "sawtooth", 0.3, 0.08);
    playTone(165, "sawtooth", 0.3, 0.08);
  }, []);

  const playShutdown = useCallback(async () => {
    await ensureCtxRunning();
    const notes = [523.25, 392.00, 329.63, 261.63]; // C5, G4, E4, C4
    notes.forEach((freq, i) => {
      playTone(freq, "square", 0.15, 0.08, i * 0.08); // 80ms offset per note
    });
  }, []);

  const playBGM = useCallback(() => {
    if (typeof window === 'undefined') return;
    
    if (!bgmAudioRef.current) {
      bgmAudioRef.current = new Audio("/bgm.mp3");
      bgmAudioRef.current.loop = true;
      bgmAudioRef.current.volume = 0.3;
    }
    
    if (bgmAudioRef.current.paused) {
      bgmAudioRef.current.play().catch(err => {
        console.warn("BGM autoplay blocked or failed:", err);
      });
    }
  }, []);

  const stopBGM = useCallback(() => {
    if (bgmAudioRef.current) {
      bgmAudioRef.current.pause();
      bgmAudioRef.current.currentTime = 0;
    }
  }, []);

  return {
    isMuted,
    toggleMute,
    playBoot,
    playBlip,
    playTick,
    playConfirm,
    playError,
    playShutdown,
    playBGM,
    stopBGM,
    playBubble,
    ensureCtxRunning
  };
}

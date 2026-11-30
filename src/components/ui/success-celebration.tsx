import { translations, type Language } from '@/lib/translations';
import confetti from 'canvas-confetti';
import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';

interface SuccessCelebrationProps {
  show: boolean;
  onComplete?: () => void;
  language?: Language;
  message?: string;
  playSound?: boolean;
}

export function SuccessCelebration({
  show,
  onComplete,
  language = 'en',
  message,
  playSound = false,
}: SuccessCelebrationProps) {
  const [isVisible, setIsVisible] = useState(false);

  const t = translations[language];
  const displayMessage = message || t.success;

  useEffect(() => {
    if (show) {
      setIsVisible(true);

      // Play success sound if enabled
      if (playSound) {
        // Create a simple success beep using Web Audio API
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = 800;
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
      }

      // Trigger confetti burst
      const duration = 2000;
      const animationEnd = Date.now() + duration;
      const colors = ['#22c55e', '#3b82f6', '#fbbf24'];

      const frame = () => {
        confetti({
          particleCount: 5,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: colors,
        });
        confetti({
          particleCount: 5,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: colors,
        });

        if (Date.now() < animationEnd) {
          requestAnimationFrame(frame);
        }
      };

      frame();

      // Center burst
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: colors,
      });

      // Hide after 2 seconds
      const timer = setTimeout(() => {
        setIsVisible(false);
        onComplete?.();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [show, onComplete, playSound]);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
      <div className="bg-white rounded-full p-6 shadow-2xl border-4 border-green-500 animate-bounce pointer-events-none">
        <div className="flex flex-col items-center gap-2">
          <Check className="h-12 w-12 text-green-600" strokeWidth={3} />
          <p className="text-lg font-bold text-green-600">{displayMessage}</p>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useCallback, useState } from 'react';
import { AudioEngine, computeZoneWeights } from '@/lib/audioEngine';
import { ParticleSystem, ParticleParams } from '@/lib/particles';
import { useSoundscapeStore } from '@/hooks/useSoundscape';

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<AudioEngine | null>(null);
  const particlesRef = useRef<ParticleSystem | null>(null);
  const animFrameRef = useRef<number>(0);
  const [showHint, setShowHint] = useState(true);
  const { setMouse, setPressed, setWeights } = useSoundscapeStore();

  const init = useCallback(async () => {
    const state = useSoundscapeStore.getState();
    if (state.isInitialized) return;

    const engine = new AudioEngine();
    await engine.init();
    audioRef.current = engine;

    if (canvasRef.current) {
      particlesRef.current = new ParticleSystem(canvasRef.current);
    }

    useSoundscapeStore.setState({ isInitialized: true });
    setShowHint(false);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = e.clientX / window.innerWidth;
      const y = e.clientY / window.innerHeight;
      setMouse(x, y);

      const weights = computeZoneWeights(x);
      setWeights(weights.forest, weights.fire, weights.ocean);

      if (audioRef.current) {
        audioRef.current.updateWeights(weights);
        audioRef.current.updateYAxis(y);
      }
    };

    const handleMouseDown = () => {
      setPressed(true);
      audioRef.current?.setClickBoost(true);
    };

    const handleMouseUp = () => {
      setPressed(false);
      audioRef.current?.setClickBoost(false);
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0];
      const x = touch.clientX / window.innerWidth;
      const y = touch.clientY / window.innerHeight;
      setMouse(x, y);

      const weights = computeZoneWeights(x);
      setWeights(weights.forest, weights.fire, weights.ocean);

      if (audioRef.current) {
        audioRef.current.updateWeights(weights);
        audioRef.current.updateYAxis(y);
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      setPressed(true);
      audioRef.current?.setClickBoost(true);
      handleTouchMove(e);
    };

    const handleTouchEnd = () => {
      setPressed(false);
      audioRef.current?.setClickBoost(false);
    };

    const handleResize = () => {
      particlesRef.current?.resize();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('resize', handleResize);
    };
  }, [setMouse, setPressed, setWeights]);

  useEffect(() => {
    const animate = () => {
      const state = useSoundscapeStore.getState();

      const params: ParticleParams = {
        mouseX: state.mouseX,
        mouseY: state.mouseY,
        isPressed: state.isPressed,
        weights: {
          forest: state.forestWeight,
          fire: state.fireWeight,
          ocean: state.oceanWeight,
        },
      };

      if (particlesRef.current) {
        particlesRef.current.update(params);
        particlesRef.current.render(params);
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      audioRef.current?.destroy();
      particlesRef.current?.destroy();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 bg-black cursor-none overflow-hidden"
      onClick={init}
      onTouchStart={init}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {showHint && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            className="w-20 h-20 rounded-full animate-pulse"
            style={{
              background: 'radial-gradient(circle, rgba(255,255,255,0.06) 0%, transparent 70%)',
              border: '1px solid rgba(255,255,255,0.15)',
            }}
          />
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play, RefreshCw, X } from 'lucide-react';

interface BubblePopProps {
  onGameOver: (score: number) => void;
  onExit: () => void;
}

interface Bubble {
  id: number;
  x: number;
  y: number;
  r: number;
  color: string;
  points: number;
  life: number;
}

export const BubblePop: React.FC<BubblePopProps> = ({ onGameOver, onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [isGameOver, setIsGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  
  const bubbles = useRef<Bubble[]>([]);
  const frameRef = useRef(0);
  const lastTimeRef = useRef(0);

  useEffect(() => {
    if (started && timeLeft > 0) {
      const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && started) {
      endGame();
    }
  }, [started, timeLeft]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Resize
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = (time: number) => {
      if (!started || isGameOver) return;
      const dt = time - lastTimeRef.current;
      lastTimeRef.current = time;

      // Spawn bubbles
      if (Math.random() < 0.05 && bubbles.current.length < 10) {
        const r = Math.random() * 20 + 20;
        bubbles.current.push({
          id: Math.random(),
          x: Math.random() * (canvas.width - 2 * r) + r,
          y: Math.random() * (canvas.height - 2 * r) + r,
          r,
          color: `hsl(${Math.random() * 360}, 70%, 60%)`,
          points: Math.floor(50 / r),
          life: 1.0
        });
      }

      // Update & Draw
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      bubbles.current.forEach(b => {
        b.life -= 0.005;
        b.r = b.r * (0.999 + 0.001 * Math.sin(time / 200)); // pulse
        
        ctx.globalAlpha = b.life;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      });

      // Remove dead bubbles
      bubbles.current = bubbles.current.filter(b => b.life > 0);

      frameRef.current = requestAnimationFrame(loop);
    };

    if (started && !isGameOver) {
      lastTimeRef.current = performance.now();
      frameRef.current = requestAnimationFrame(loop);
    }

    return () => cancelAnimationFrame(frameRef.current);
  }, [started, isGameOver]);

  const handleTap = (e: React.PointerEvent) => {
    if (!started || isGameOver) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    let hit = false;
    // Iterate backwards to hit top bubble first
    for (let i = bubbles.current.length - 1; i >= 0; i--) {
      const b = bubbles.current[i];
      const dist = Math.sqrt((x - b.x) ** 2 + (y - b.y) ** 2);
      if (dist < b.r + 10) { // +10 forgiveness
        setScore(s => s + b.points);
        bubbles.current.splice(i, 1);
        hit = true;
        // Particle effect could go here
        break;
      }
    }
  };

  const startGame = () => {
    setScore(0);
    setTimeLeft(30);
    setIsGameOver(false);
    setStarted(true);
    bubbles.current = [];
  };

  const endGame = () => {
    setIsGameOver(true);
    setStarted(false);
    onGameOver(score);
  };

  return (
    <div className="relative w-full h-[400px] bg-gradient-to-b from-blue-900 to-purple-900 rounded-xl overflow-hidden touch-none select-none">
      <canvas 
        ref={canvasRef} 
        className="w-full h-full block"
        onPointerDown={handleTap}
      />
      
      {/* HUD */}
      <div className="absolute top-4 right-4 flex gap-4">
        <div className="text-white font-bold text-xl bg-black/40 px-3 py-1 rounded-full">
          Poäng: {score}
        </div>
        <div className={`text-white font-bold text-xl px-3 py-1 rounded-full ${timeLeft < 5 ? 'bg-red-500 animate-pulse' : 'bg-black/40'}`}>
          Tid: {timeLeft}s
        </div>
      </div>

      <div className="absolute top-4 left-4">
        <button onClick={onExit} className="bg-white/20 p-2 rounded-full text-white hover:bg-white/40">
          <ArrowLeft />
        </button>
      </div>

      {(!started || isGameOver) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 text-white p-6 text-center">
          {isGameOver ? (
            <>
              <h2 className="text-3xl font-bold mb-2 text-yellow-400">Tiden är ute!</h2>
              <p className="text-xl mb-6">Du smällde bubblor för: {score} poäng</p>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold mb-2 text-pink-400">Bubble Pop</h2>
              <p className="mb-6 opacity-80">Smäll så många bubblor du kan på 30 sekunder!</p>
            </>
          )}
          
          <button 
            onClick={startGame}
            className="bg-brand hover:bg-brand-dark text-white px-8 py-4 rounded-full font-bold text-xl shadow-lg transition-transform active:scale-95 flex items-center gap-2"
          >
            {isGameOver ? <RefreshCw /> : <Play />}
            {isGameOver ? 'Spela igen (3 coins)' : 'Starta'}
          </button>
        </div>
      )}
    </div>
  );
};
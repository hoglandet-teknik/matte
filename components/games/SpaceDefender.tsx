import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play, RefreshCw, Crosshair } from 'lucide-react';

interface SpaceDefenderProps {
  onGameOver: (score: number) => void;
  onExit: () => void;
}

interface GameObject {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  color: string;
}

export const SpaceDefender: React.FC<SpaceDefenderProps> = ({ onGameOver, onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [health, setHealth] = useState(3);
  const [isGameOver, setIsGameOver] = useState(false);
  const [started, setStarted] = useState(false);

  const state = useRef({
    playerX: 200,
    bullets: [] as GameObject[],
    enemies: [] as GameObject[],
    lastShot: 0,
    lastSpawn: 0,
    difficulty: 1
  });

  useEffect(() => {
    if (!started || isGameOver) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;

    let animationFrame: number;

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const st = state.current;

      // Auto Fire
      if (Date.now() - st.lastShot > 300) {
        st.bullets.push({ x: st.playerX, y: canvas.height - 50, w: 4, h: 10, hp: 1, color: '#63b3ed' });
        st.lastShot = Date.now();
      }

      // Spawn Enemies
      if (Date.now() - st.lastSpawn > Math.max(500, 2000 - st.difficulty * 100)) {
        st.enemies.push({
          x: Math.random() * (canvas.width - 30) + 15,
          y: -30,
          w: 25,
          h: 25,
          hp: 1,
          color: '#f56565'
        });
        st.lastSpawn = Date.now();
        st.difficulty += 0.1;
      }

      // Move Bullets
      st.bullets.forEach(b => b.y -= 7);
      st.bullets = st.bullets.filter(b => b.y > -10);

      // Move Enemies
      st.enemies.forEach(e => e.y += (1 + st.difficulty * 0.2));

      // Collisions
      st.enemies.forEach(e => {
        // Hit by bullet
        st.bullets.forEach(b => {
          if (b.hp > 0 && Math.abs(b.x - e.x) < 20 && Math.abs(b.y - e.y) < 20) {
             e.hp = 0;
             b.hp = 0;
             setScore(s => s + 10);
          }
        });

        // Hit player
        if (e.hp > 0 && e.y > canvas.height - 60 && Math.abs(e.x - st.playerX) < 25) {
           e.hp = 0;
           setHealth(h => {
             const newH = h - 1;
             if (newH <= 0) endGame();
             return newH;
           });
        }

        // Off screen
        if (e.y > canvas.height) {
          e.hp = 0;
        }
      });

      // Cleanup
      st.enemies = st.enemies.filter(e => e.hp > 0);
      st.bullets = st.bullets.filter(b => b.hp > 0);

      // Draw Player
      ctx.fillStyle = '#4299e1';
      ctx.beginPath();
      ctx.moveTo(st.playerX, canvas.height - 50);
      ctx.lineTo(st.playerX - 15, canvas.height - 20);
      ctx.lineTo(st.playerX + 15, canvas.height - 20);
      ctx.fill();

      // Draw Enemies
      st.enemies.forEach(e => {
        ctx.fillStyle = e.color;
        ctx.fillRect(e.x - e.w/2, e.y - e.h/2, e.w, e.h);
      });

      // Draw Bullets
      ctx.fillStyle = '#63b3ed';
      st.bullets.forEach(b => {
        ctx.fillRect(b.x - b.w/2, b.y - b.h/2, b.w, b.h);
      });

      animationFrame = requestAnimationFrame(loop);
    };

    animationFrame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrame);
  }, [started, isGameOver]);

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!started || isGameOver) return;
    try { (e.target as HTMLElement).setPointerCapture(e.pointerId); } catch(err) {}
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    state.current.playerX = Math.max(15, Math.min(canvas.width - 15, x));
  };

  const startGame = () => {
    setScore(0);
    setHealth(3);
    setStarted(true);
    setIsGameOver(false);
    state.current.enemies = [];
    state.current.bullets = [];
    state.current.difficulty = 1;
    state.current.playerX = 150;
  };

  const endGame = () => {
    setIsGameOver(true);
    onGameOver(score);
  };

  return (
    <div className="relative w-full h-[400px] bg-gray-900 rounded-xl overflow-hidden touch-none select-none">
      <div className="absolute inset-0 opacity-20" style={{backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '20px 20px'}}></div>
      
      <canvas 
        ref={canvasRef} 
        className="relative w-full h-full block touch-none z-10"
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerMove}
      />
      
      <div className="absolute top-4 right-4 flex gap-4 z-20">
        <div className="text-white font-bold bg-black/40 px-3 py-1 rounded-full border border-white/10">
          Poäng: {score}
        </div>
        <div className="flex gap-1">
          {[...Array(3)].map((_, i) => (
             <div key={i} className={`w-4 h-4 rounded-full ${i < health ? 'bg-green-400' : 'bg-gray-700'}`}></div>
          ))}
        </div>
      </div>

      <div className="absolute top-4 left-4 z-20">
        <button onClick={onExit} className="bg-white/20 p-2 rounded-full text-white hover:bg-white/40 backdrop-blur-sm">
          <ArrowLeft />
        </button>
      </div>

      {(!started || isGameOver) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white p-6 text-center backdrop-blur-sm z-30">
          {isGameOver ? (
            <>
              <h2 className="text-3xl font-bold mb-2 text-red-400">Skeppet förstört!</h2>
              <p className="text-xl mb-6">Slutpoäng: {score}</p>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold mb-2 text-cyan-300">Space Defender</h2>
              <p className="mb-6 text-gray-300">Dra för att styra. Skjut fienderna!</p>
            </>
          )}
          
          <button 
            onClick={startGame}
            className="bg-brand hover:bg-brand-dark text-white px-8 py-4 rounded-full font-bold text-xl shadow-lg transition-transform active:scale-95 flex items-center gap-2"
          >
            {isGameOver ? <RefreshCw /> : <Play />}
            {isGameOver ? 'Spela igen (4 coins)' : 'Starta'}
          </button>
        </div>
      )}
    </div>
  );
};
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play, RefreshCw, AlertCircle } from 'lucide-react';

interface FruitSliceProps {
  onGameOver: (score: number) => void;
  onExit: () => void;
}

interface Entity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  type: 'fruit' | 'bomb';
  sliced: boolean;
  scale: number;
  rotation: number;
  rotSpeed: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export const FruitSlice: React.FC<FruitSliceProps> = ({ onGameOver, onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [isGameOver, setIsGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  
  const state = useRef({
    entities: [] as Entity[],
    particles: [] as Particle[],
    trail: [] as {x: number, y: number, life: number}[],
    isDragging: false,
    lastSpawn: 0,
    comboCount: 0,
    comboTimer: 0
  });

  // Timer logic
  useEffect(() => {
    if (started && timeLeft > 0 && !isGameOver) {
      const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && started && !isGameOver) {
      endGame();
    }
  }, [started, timeLeft, isGameOver]);

  // Game Loop
  useEffect(() => {
    if (!started || isGameOver) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Resize
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;

    let animationFrame: number;

    const loop = () => {
      // Clear
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const st = state.current;

      // Spawn
      if (Date.now() - st.lastSpawn > 1200) {
        spawnBatch(canvas.width, canvas.height);
        st.lastSpawn = Date.now();
      }

      // Physics & Logic
      st.entities.forEach(e => {
        e.x += e.vx;
        e.y += e.vy;
        e.vy += 0.15; // Gravity
        e.rotation += e.rotSpeed;
      });

      // Remove off-screen
      st.entities = st.entities.filter(e => e.y < canvas.height + 100);

      // Trail Decay
      st.trail.forEach(t => t.life -= 0.1);
      st.trail = st.trail.filter(t => t.life > 0);

      // Particles
      st.particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;
      });
      st.particles = st.particles.filter(p => p.life > 0);

      // Draw Entities
      st.entities.forEach(e => {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.rotation);
        
        if (e.sliced) {
          ctx.globalAlpha = 0.5;
          ctx.scale(e.scale * 0.9, e.scale * 0.9);
        } else {
          ctx.scale(e.scale, e.scale);
        }

        ctx.beginPath();
        if (e.type === 'bomb') {
           ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
           ctx.fillStyle = '#1a202c';
           ctx.fill();
           ctx.strokeStyle = '#e53e3e';
           ctx.lineWidth = 3;
           ctx.stroke();
           // Fuse
           ctx.beginPath();
           ctx.moveTo(0, -e.radius);
           ctx.lineTo(5, -e.radius - 10);
           ctx.strokeStyle = '#cbd5e0';
           ctx.lineWidth = 2;
           ctx.stroke();
        } else {
           ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
           ctx.fillStyle = e.color;
           ctx.fill();
           // Highlight
           ctx.beginPath();
           ctx.arc(-e.radius/3, -e.radius/3, e.radius/4, 0, Math.PI*2);
           ctx.fillStyle = 'rgba(255,255,255,0.3)';
           ctx.fill();
        }
        ctx.restore();
      });

      // Draw Particles
      st.particles.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI*2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Draw Trail
      if (st.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(st.trail[0].x, st.trail[0].y);
        for (let i = 1; i < st.trail.length; i++) {
          ctx.lineTo(st.trail[i].x, st.trail[i].y);
        }
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }

      animationFrame = requestAnimationFrame(loop);
    };

    animationFrame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrame);
  }, [started, isGameOver]);

  const spawnBatch = (w: number, h: number) => {
    const count = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < count; i++) {
      const isBomb = Math.random() < 0.2;
      state.current.entities.push({
        id: Math.random(),
        x: w * 0.2 + Math.random() * w * 0.6,
        y: h,
        vx: (Math.random() - 0.5) * 4,
        vy: -(Math.random() * 5 + 10),
        radius: isBomb ? 25 : 30,
        color: isBomb ? 'black' : ['#f56565', '#ed8936', '#48bb78', '#ecc94b'][Math.floor(Math.random() * 4)],
        type: isBomb ? 'bomb' : 'fruit',
        sliced: false,
        scale: 1,
        rotation: 0,
        rotSpeed: (Math.random() - 0.5) * 0.2
      });
    }
  };

  const createExplosion = (x: number, y: number, color: string) => {
    for(let i=0; i<10; i++) {
      state.current.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8,
        life: 1.0,
        color
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!started || isGameOver) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Capture pointer to prevent scrolling
    try { (e.target as HTMLElement).setPointerCapture(e.pointerId); } catch(err) {}

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    state.current.trail.push({x, y, life: 1.0});

    // Check collisions
    state.current.entities.forEach(entity => {
      if (entity.sliced) return;
      const dist = Math.sqrt((x - entity.x)**2 + (y - entity.y)**2);
      if (dist < entity.radius) {
        if (entity.type === 'bomb') {
          createExplosion(entity.x, entity.y, '#e53e3e');
          endGame();
        } else {
          entity.sliced = true;
          entity.scale = 0; // Hide instantly but keep for logic if needed
          createExplosion(entity.x, entity.y, entity.color);
          setScore(s => s + 10);
        }
      }
    });
  };

  const startGame = () => {
    setScore(0);
    setTimeLeft(45);
    setStarted(true);
    setIsGameOver(false);
    state.current.entities = [];
    state.current.particles = [];
  };

  const endGame = () => {
    setIsGameOver(true);
    onGameOver(score);
  };

  return (
    <div className="relative w-full h-[400px] bg-gradient-to-b from-gray-800 to-gray-900 rounded-xl overflow-hidden touch-none select-none">
      <canvas 
        ref={canvasRef} 
        className="w-full h-full block touch-none"
        onPointerDown={(e) => { state.current.isDragging = true; handlePointerMove(e); }}
        onPointerMove={handlePointerMove}
        onPointerUp={() => state.current.isDragging = false}
      />
      
      {/* HUD */}
      <div className="absolute top-4 right-4 flex gap-3">
        <div className="text-white font-bold bg-black/40 px-3 py-1 rounded-full border border-white/10">
          Poäng: {score}
        </div>
        <div className={`text-white font-bold px-3 py-1 rounded-full border border-white/10 ${timeLeft < 10 ? 'bg-red-500 animate-pulse' : 'bg-black/40'}`}>
          {timeLeft}s
        </div>
      </div>

      <div className="absolute top-4 left-4">
        <button onClick={onExit} className="bg-white/20 p-2 rounded-full text-white hover:bg-white/40 backdrop-blur-sm">
          <ArrowLeft />
        </button>
      </div>

      {(!started || isGameOver) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white p-6 text-center backdrop-blur-sm z-10">
          {isGameOver ? (
            <>
              <h2 className="text-4xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-orange-400">Game Over!</h2>
              <p className="text-xl mb-6 text-gray-300">Du fick {score} poäng</p>
            </>
          ) : (
            <>
              <h2 className="text-4xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-400">Fruit Slice</h2>
              <p className="mb-6 text-gray-300">Svep för att dela frukten. Undvik bomberna!</p>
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
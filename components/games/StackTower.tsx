import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play, RefreshCw } from 'lucide-react';

interface StackTowerProps {
  onGameOver: (score: number) => void;
  onExit: () => void;
}

interface Block {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

export const StackTower: React.FC<StackTowerProps> = ({ onGameOver, onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [score, setScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [started, setStarted] = useState(false);

  // Game State
  const state = useRef({
    stack: [] as Block[],
    currentBlock: { x: 0, w: 100, speed: 4, dir: 1, hue: 0 },
    cameraY: 0,
    baseY: 0, // Calculated on init
    width: 0,
    height: 0,
    lastTapTime: 0
  });

  // Init & Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    // Handle High DPI (Retina)
    const dpr = window.devicePixelRatio || 1;
    const rect = container.getBoundingClientRect();
    
    // Set display size (css pixels)
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    // Set actual size in memory (scaled to account for extra pixel density)
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    // Normalize coordinate system to use CSS pixels
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);

    // Update state dimensions
    state.current.width = rect.width;
    state.current.height = rect.height;
    state.current.baseY = rect.height - 50;

    let animationFrame: number;

    const loop = () => {
      if (!ctx) return;
      
      // Clear with correct sizing
      ctx.clearRect(0, 0, state.current.width, state.current.height);

      if (started && !isGameOver) {
        const st = state.current;

        // Move Current Block
        st.currentBlock.x += st.currentBlock.speed * st.currentBlock.dir;
        
        // Bounce off edges
        // Allow it to go slightly off screen so it doesn't just stick to the edge visually
        const rightLimit = st.width - st.currentBlock.w;
        if (st.currentBlock.x > rightLimit) {
          st.currentBlock.dir = -1;
          st.currentBlock.x = rightLimit;
        } else if (st.currentBlock.x < 0) {
          st.currentBlock.dir = 1;
          st.currentBlock.x = 0;
        }

        // Camera Follow Logic (Smooth lerp)
        const targetY = st.stack.length * 30;
        st.cameraY += (targetY - st.cameraY) * 0.1;
      }

      draw(ctx);
      animationFrame = requestAnimationFrame(loop);
    };

    animationFrame = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(animationFrame);
  }, [started, isGameOver]);

  const draw = (ctx: CanvasRenderingContext2D) => {
    const st = state.current;
    
    ctx.save();
    // Apply camera shift
    ctx.translate(0, st.cameraY);

    // Draw Stack
    st.stack.forEach(b => {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, st.baseY - b.y, b.w, b.h);
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, st.baseY - b.y, b.w, b.h);
    });

    // Draw Current Moving Block (only if game is running)
    if (started && !isGameOver) {
      const cb = st.currentBlock;
      const currentY = st.baseY - (st.stack.length * 30);
      
      ctx.fillStyle = `hsl(${cb.hue}, 70%, 60%)`;
      ctx.fillRect(cb.x, currentY, cb.w, 30);
      ctx.strokeStyle = 'white';
      ctx.strokeRect(cb.x, currentY, cb.w, 30);
    }

    ctx.restore();
  };

  const handleTap = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Prevent double taps (debounce 300ms)
    const now = Date.now();
    if (now - state.current.lastTapTime < 300) return;
    state.current.lastTapTime = now;

    if (!started || isGameOver) return;
    
    const st = state.current;
    const cb = st.currentBlock;
    const prev = st.stack[st.stack.length - 1];

    if (!prev) return; // Should not happen

    // --- LOGIC FIX: INTERSECTION ---
    // Calculate the overlap interval [start, end]
    const prevRight = prev.x + prev.w;
    const currRight = cb.x + cb.w;

    const intersectionLeft = Math.max(prev.x, cb.x);
    const intersectionRight = Math.min(prevRight, currRight);
    const overlap = intersectionRight - intersectionLeft;

    // Debug Log (Temporary)
    console.log('Drop:', { 
      prevX: Math.round(prev.x), 
      currX: Math.round(cb.x), 
      prevW: Math.round(prev.w), 
      overlap: Math.round(overlap) 
    });

    if (overlap > 0) {
      // Success: Block lands
      
      // Determine new position (the intersection)
      const newX = intersectionLeft;
      const newW = overlap;

      st.stack.push({
        x: newX,
        y: st.stack.length * 30,
        w: newW,
        h: 30,
        color: `hsl(${cb.hue}, 70%, 60%)`
      });

      setScore(s => s + 1);

      // Setup next block
      st.currentBlock = {
        x: 0, // Reset to left side
        w: newW, // Inherit new width
        speed: Math.min(10, 4 + st.stack.length * 0.2), // Increase speed slightly
        dir: 1,
        hue: (cb.hue + 20) % 360
      };

    } else {
      // Fail: Missed completely
      endGame();
    }
  };

  const startGame = () => {
    if (!containerRef.current) return;
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // Reset State
    state.current.width = width;
    state.current.height = height;
    state.current.baseY = height - 50;
    
    // Initial Block (Base) - Centered
    const baseW = 120;
    const baseX = (width - baseW) / 2;
    
    state.current.stack = [{ 
      x: baseX, 
      y: 0, 
      w: baseW, 
      h: 30, 
      color: '#4fd1c5' 
    }];
    
    // First Moving Block - Matches base width
    state.current.currentBlock = { 
      x: 0, 
      w: baseW, 
      speed: 4, 
      dir: 1, 
      hue: 20 
    };
    
    state.current.cameraY = 0;
    
    setScore(0);
    setStarted(true);
    setIsGameOver(false);
  };

  const endGame = () => {
    setIsGameOver(true);
    onGameOver(score);
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-[400px] bg-gray-900 rounded-xl overflow-hidden touch-none select-none shadow-inner"
      onPointerDown={handleTap} // Use container for tap area
    >
      <canvas 
        ref={canvasRef} 
        className="w-full h-full block touch-none"
      />
      
      {/* HUD */}
      <div className="absolute top-4 right-4 text-white font-bold bg-black/40 px-3 py-1 rounded-full border border-white/10 z-10 pointer-events-none">
        Poäng: {score}
      </div>

      <div className="absolute top-4 left-4 z-10">
        <button 
          onClick={(e) => { e.stopPropagation(); onExit(); }} 
          className="bg-white/20 p-2 rounded-full text-white hover:bg-white/40 backdrop-blur-sm"
        >
          <ArrowLeft />
        </button>
      </div>

      {(!started || isGameOver) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white p-6 text-center backdrop-blur-sm z-20" onPointerDown={(e) => e.stopPropagation()}>
          {isGameOver ? (
            <>
              <h2 className="text-3xl font-bold mb-2 text-red-400 animate-bounce">Tornet föll!</h2>
              <p className="text-xl mb-6">Höjd: {score}</p>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold mb-2 text-blue-300">Stack Tower</h2>
              <p className="mb-6 text-gray-300">Tryck när blocket är ovanför tornet!</p>
            </>
          )}
          
          <button 
            onClick={startGame}
            className="bg-brand hover:bg-brand-dark text-white px-8 py-4 rounded-full font-bold text-xl shadow-lg transition-transform active:scale-95 flex items-center gap-2"
          >
            {isGameOver ? <RefreshCw /> : <Play />}
            {isGameOver ? 'Spela igen (2 coins)' : 'Starta'}
          </button>
        </div>
      )}
    </div>
  );
};
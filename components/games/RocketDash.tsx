import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play, RefreshCw, Trophy } from 'lucide-react';

interface RocketDashProps {
  onGameOver: (score: number) => void;
  onExit: () => void;
}

export const RocketDash: React.FC<RocketDashProps> = ({ onGameOver, onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [missionText, setMissionText] = useState('');
  const [isGameOver, setIsGameOver] = useState(false);
  const [started, setStarted] = useState(false);

  // Constants
  const GRAVITY = 0.6;
  const JUMP_FORCE = -10;
  
  const state = useRef({
    y: 200,
    vy: 0,
    isGrounded: false,
    isSliding: false,
    obstacles: [] as {x: number, type: 'ground'|'air', w: number, h: number}[],
    speed: 6,
    distance: 0,
    startY: 0, // for touch slide detection
    width: 0,
    height: 0
  });

  useEffect(() => {
    if (!started || isGameOver) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    state.current.width = canvas.width;
    state.current.height = canvas.height;
    state.current.y = canvas.height - 60;

    let animationFrame: number;

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const st = state.current;
      const groundY = canvas.height - 40;

      // Update Player
      if (!st.isGrounded) {
        st.vy += GRAVITY;
        st.y += st.vy;
      } else {
        st.vy = 0;
        st.y = groundY - (st.isSliding ? 20 : 40); // Slide is lower
      }

      // Check Ground
      if (st.y >= groundY - (st.isSliding ? 20 : 40)) {
        st.y = groundY - (st.isSliding ? 20 : 40);
        st.isGrounded = true;
      }

      // Speed up
      st.speed += 0.001;
      st.distance += st.speed;
      setScore(Math.floor(st.distance / 10));

      // Spawn Obstacles
      if (Math.random() < 0.02) {
        const type = Math.random() > 0.6 ? 'air' : 'ground';
        st.obstacles.push({
          x: canvas.width,
          type,
          w: 30,
          h: type === 'ground' ? 30 : 50
        });
      }

      // Move & Draw Obstacles
      ctx.fillStyle = '#e53e3e';
      st.obstacles.forEach(o => {
        o.x -= st.speed;
        const oy = o.type === 'ground' ? groundY - o.h : groundY - 70;
        ctx.fillRect(o.x, oy, o.w, o.h);

        // Collision Check
        const playerH = st.isSliding ? 20 : 40;
        const playerY = st.y - playerH/2; // center roughly
        // Simple AABB
        // Player Box: x:50, y: st.y-playerH, w:30, h:playerH
        const px = 50;
        const py = st.y - playerH;
        
        if (
          px < o.x + o.w &&
          px + 30 > o.x &&
          py < oy + o.h &&
          py + playerH > oy
        ) {
          endGame();
        }
      });

      // Cleanup
      st.obstacles = st.obstacles.filter(o => o.x > -100);

      // Draw Ground
      ctx.fillStyle = '#4a5568';
      ctx.fillRect(0, groundY, canvas.width, 40);

      // Draw Player
      ctx.fillStyle = '#ecc94b';
      const ph = st.isSliding ? 20 : 40;
      ctx.fillRect(50, st.y - ph, 30, ph);
      
      // Eye
      ctx.fillStyle = 'black';
      ctx.fillRect(70, st.y - ph + 5, 5, 5);

      animationFrame = requestAnimationFrame(loop);
    };

    animationFrame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrame);
  }, [started, isGameOver]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!started || isGameOver) return;
    state.current.startY = e.clientY;
    
    // Jump if grounded
    if (state.current.isGrounded) {
       state.current.vy = JUMP_FORCE;
       state.current.isGrounded = false;
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (state.current.isSliding) {
       state.current.isSliding = false;
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
     if (!started) return;
     const diff = e.clientY - state.current.startY;
     if (diff > 50 && state.current.isGrounded) {
        state.current.isSliding = true;
     }
  };

  const startGame = () => {
    setScore(0);
    setStarted(true);
    setIsGameOver(false);
    setMissionText(['Samla 1000m', 'Undvik spikarna', 'Spring snabbt!'][Math.floor(Math.random()*3)]);
    
    state.current = {
      ...state.current,
      y: 0,
      vy: 0,
      speed: 6,
      distance: 0,
      obstacles: [],
      isSliding: false
    };
  };

  const endGame = () => {
    setIsGameOver(true);
    onGameOver(Math.floor(state.current.distance / 10));
  };

  return (
    <div className="relative w-full h-[400px] bg-sky-900 rounded-xl overflow-hidden touch-none select-none">
      <canvas 
        ref={canvasRef} 
        className="w-full h-full block touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />
      
      <div className="absolute top-4 right-4 text-white font-bold bg-black/40 px-3 py-1 rounded-full">
        Distans: {score}m
      </div>

      <div className="absolute top-4 left-4">
        <button onClick={onExit} className="bg-white/20 p-2 rounded-full text-white hover:bg-white/40 backdrop-blur-sm">
          <ArrowLeft />
        </button>
      </div>
      
      {started && !isGameOver && (
        <div className="absolute bottom-4 left-4 text-white/50 text-sm font-bold animate-pulse">
           Tryck för hopp, dra ner för glid
        </div>
      )}

      {(!started || isGameOver) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white p-6 text-center backdrop-blur-sm z-10">
          {isGameOver ? (
            <>
              <h2 className="text-3xl font-bold mb-2 text-yellow-400">Krasch!</h2>
              <p className="text-xl mb-6">Du sprang {score} meter</p>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold mb-2 text-yellow-300">Rocket Dash</h2>
              <p className="text-yellow-100 italic mb-4">Uppdrag: {missionText || "Spring så långt du kan!"}</p>
            </>
          )}
          
          <button 
            onClick={startGame}
            className="bg-brand hover:bg-brand-dark text-white px-8 py-4 rounded-full font-bold text-xl shadow-lg transition-transform active:scale-95 flex items-center gap-2"
          >
            {isGameOver ? <RefreshCw /> : <Play />}
            {isGameOver ? 'Spela igen (5 coins)' : 'Starta'}
          </button>
        </div>
      )}
    </div>
  );
};
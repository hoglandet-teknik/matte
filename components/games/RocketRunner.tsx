import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play, RefreshCw } from 'lucide-react';

interface RocketRunnerProps {
  onGameOver: (score: number) => void;
  onExit: () => void;
}

export const RocketRunner: React.FC<RocketRunnerProps> = ({ onGameOver, onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [started, setStarted] = useState(false);

  // Game State Refs (mutable for loop)
  const gameState = useRef({
    playerY: 200,
    velocity: 0,
    gravity: 0.6,
    lift: -12,
    obstacles: [] as {x: number, y: number, w: number, h: number}[],
    coins: [] as {x: number, y: number}[],
    speed: 5,
    distance: 0,
    running: false,
    width: 0,
    height: 0
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Responsive Canvas
    const resize = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      gameState.current.width = canvas.width;
      gameState.current.height = canvas.height;
      gameState.current.playerY = canvas.height - 50;
    };
    window.addEventListener('resize', resize);
    resize();

    let animationFrame: number;

    const loop = () => {
      if (!gameState.current.running) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const state = gameState.current;

      // Update
      state.velocity += state.gravity;
      state.playerY += state.velocity;
      
      // Ground collision
      if (state.playerY > state.height - 40) {
        state.playerY = state.height - 40;
        state.velocity = 0;
      }
      // Ceiling
      if (state.playerY < 0) {
        state.playerY = 0;
        state.velocity = 0;
      }

      state.distance += state.speed;
      if (state.distance % 100 === 0) setScore(Math.floor(state.distance / 10));

      // Spawn Obstacles
      if (Math.random() < 0.02) {
        state.obstacles.push({
          x: state.width,
          y: state.height - 40 - (Math.random() * 50 + 20),
          w: 30,
          h: 30
        });
      }

      // Move Entities
      state.obstacles.forEach(o => o.x -= state.speed);
      
      // Collision Check
      const playerRect = { x: 50, y: state.playerY - 40, w: 30, h: 40 };
      
      for (let obs of state.obstacles) {
        if (
          playerRect.x < obs.x + obs.w &&
          playerRect.x + playerRect.w > obs.x &&
          playerRect.y < obs.y + obs.h &&
          playerRect.y + playerRect.h > obs.y
        ) {
          endGame();
          return;
        }
      }

      // Cleanup
      state.obstacles = state.obstacles.filter(o => o.x > -50);

      // Draw
      ctx.clearRect(0, 0, state.width, state.height);
      
      // Ground
      ctx.fillStyle = '#4fd1c5';
      ctx.fillRect(0, state.height - 20, state.width, 20);

      // Player
      ctx.fillStyle = '#ed8936';
      ctx.beginPath();
      ctx.arc(playerRect.x + 15, playerRect.y + 20, 15, 0, Math.PI * 2);
      ctx.fill();
      // Eye
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(playerRect.x + 22, playerRect.y + 15, 5, 0, Math.PI * 2);
      ctx.fill();

      // Obstacles
      ctx.fillStyle = '#e53e3e';
      state.obstacles.forEach(o => {
        ctx.fillRect(o.x, o.y, o.w, o.h);
      });

      animationFrame = requestAnimationFrame(loop);
    };

    if (started && !isGameOver) {
      gameState.current.running = true;
      loop();
    }

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrame);
    };
  }, [started, isGameOver]);

  const jump = () => {
    if (gameState.current.playerY > gameState.current.height - 60) {
      gameState.current.velocity = gameState.current.lift;
    }
  };

  const handleTouch = (e: React.PointerEvent) => {
    e.preventDefault();
    jump();
  };

  const startGame = () => {
    setStarted(true);
    setIsGameOver(false);
    setScore(0);
    gameState.current = {
      ...gameState.current,
      playerY: 200,
      velocity: 0,
      obstacles: [],
      distance: 0,
      running: true
    };
  };

  const endGame = () => {
    gameState.current.running = false;
    setIsGameOver(true);
    onGameOver(Math.floor(gameState.current.distance / 10));
  };

  return (
    <div className="relative w-full h-[400px] bg-gray-900 rounded-xl overflow-hidden touch-none select-none">
      <canvas 
        ref={canvasRef} 
        className="w-full h-full block"
        onPointerDown={handleTouch}
      />
      
      {/* HUD */}
      <div className="absolute top-4 right-4 text-white font-bold text-xl bg-black/50 px-3 py-1 rounded-full">
        Score: {score}
      </div>

      <div className="absolute top-4 left-4">
        <button onClick={onExit} className="bg-white/20 p-2 rounded-full text-white hover:bg-white/40">
          <ArrowLeft />
        </button>
      </div>

      {/* Start / Game Over Screen */}
      {(!started || isGameOver) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 text-white p-6 text-center">
          {isGameOver ? (
            <>
              <h2 className="text-3xl font-bold mb-2 text-red-400">Krasch!</h2>
              <p className="text-xl mb-6">Din poäng: {score}</p>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold mb-2 text-brand-light">Rocket Runner</h2>
              <p className="mb-6 opacity-80">Tryck för att hoppa över blocken!</p>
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
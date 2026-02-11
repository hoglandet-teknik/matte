import React from 'react';

// --- SHARED WRAPPER ---
// Enforces a square aspect ratio so the figure is never collapsed.
// Labels are placed in a separate flow below the figure.
const FigureWrapper: React.FC<{ children: React.ReactNode, caption?: string }> = ({ children, caption }) => (
  <div className="flex flex-col items-center justify-center w-full my-6">
    <div className="w-full max-w-[350px] aspect-square bg-white rounded-xl border-2 border-gray-100 flex items-center justify-center p-4 shadow-sm relative overflow-hidden">
       {children}
    </div>
    {caption && (
      <div className="mt-3 text-lg font-bold text-gray-700 text-center bg-gray-50 px-4 py-1 rounded-lg border border-gray-200">
        {caption}
      </div>
    )}
  </div>
);

// --- FRACTION PIE ---
export const FractionPie: React.FC<{ num: number; den: number }> = ({ num, den }) => {
  const radius = 50;
  const center = 50;
  
  const slices = [];
  for (let i = 0; i < den; i++) {
    const startAngle = (i * 360) / den;
    const endAngle = ((i + 1) * 360) / den;
    
    // Convert polar to cartesian
    const x1 = center + radius * Math.cos((Math.PI * startAngle) / 180);
    const y1 = center + radius * Math.sin((Math.PI * startAngle) / 180);
    const x2 = center + radius * Math.cos((Math.PI * endAngle) / 180);
    const y2 = center + radius * Math.sin((Math.PI * endAngle) / 180);
    
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    
    const d = `M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    
    slices.push(
      <path 
        key={i} 
        d={d} 
        fill={i < num ? '#4fd1c5' : '#edf2f7'} 
        stroke="white" 
        strokeWidth="2" 
      />
    );
  }

  return (
    <div className="flex flex-col items-center my-4">
      <svg viewBox="0 0 100 100" className="w-48 h-48 drop-shadow-md" preserveAspectRatio="xMidYMid meet">
        {den === 1 ? <circle cx="50" cy="50" r="50" fill="#4fd1c5" /> : slices}
      </svg>
      <div className="mt-2 text-lg font-bold text-gray-600">
        {num}/{den}
      </div>
    </div>
  );
};

// --- GEOMETRY RECTANGLE ---
export const GeoRect: React.FC<{ w: number; h: number; label?: string }> = ({ w, h, label }) => {
  // We use a fixed ViewBox 0 0 300 300.
  // We allow a 40px margin on all sides, drawing area 220x220.
  const MAX_SIZE = 220;
  const scale = Math.min(MAX_SIZE / w, MAX_SIZE / h);
  const drawW = w * scale;
  const drawH = h * scale;
  
  const cx = 150;
  const cy = 150;
  
  return (
    <FigureWrapper caption={label}>
      <svg viewBox="0 0 300 300" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
        <rect 
          x={cx - drawW/2} 
          y={cy - drawH/2} 
          width={drawW} 
          height={drawH} 
          fill="#faf089" 
          stroke="#d69e2e" 
          strokeWidth="4"
        />
        {/* Width label (Top) */}
        <text x={cx} y={cy - drawH/2 - 15} textAnchor="middle" className="text-xl font-bold fill-gray-600">{w} cm</text>
        {/* Height label (Right) */}
        <text x={cx + drawW/2 + 15} y={cy} dominantBaseline="middle" className="text-xl font-bold fill-gray-600">{h} cm</text>
      </svg>
    </FigureWrapper>
  );
};

// --- GEOMETRY TRIANGLE ---
export const GeoTriangle: React.FC<{ b: number; h: number; label?: string }> = ({ b, h, label }) => {
  const MAX_SIZE = 220;
  const scale = Math.min(MAX_SIZE / b, MAX_SIZE / h);
  const drawB = b * scale;
  const drawH = h * scale;
  
  const cx = 150;
  const cy = 150 + drawH/2 - 20; 

  const p1 = { x: cx - drawB/2, y: cy };
  const p2 = { x: cx + drawB/2, y: cy };
  const p3 = { x: cx, y: cy - drawH };

  return (
    <FigureWrapper caption={label}>
      <svg viewBox="0 0 300 300" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
        {/* Triangle */}
        <path 
          d={`M ${p1.x} ${p1.y} L ${p2.x} ${p2.y} L ${p3.x} ${p3.y} Z`}
          fill="#faf089" 
          stroke="#d69e2e" 
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Height Line */}
        <line x1={cx} y1={cy} x2={cx} y2={p3.y} stroke="#d69e2e" strokeWidth="2" strokeDasharray="8,4" />
        <path d={`M ${cx} ${cy} L ${cx + 12} ${cy} L ${cx + 12} ${cy - 12} L ${cx} ${cy - 12}`} fill="none" stroke="#d69e2e" strokeWidth="2" />

        {/* Base Label (Bottom) */}
        <text x={cx} y={cy + 30} textAnchor="middle" className="text-xl font-bold fill-gray-600">{b} cm</text>
        {/* Height Label (Middle) */}
        <text x={cx + 10} y={cy - drawH/2} dominantBaseline="middle" className="text-xl font-bold fill-gray-600">{h} cm</text>
      </svg>
    </FigureWrapper>
  );
};

// --- COORDINATE PLANE ---
export const CoordinatePlane: React.FC<{ targetX?: number; targetY?: number; onSelect?: (x: number, y: number) => void }> = ({ targetX, targetY, onSelect }) => {
  const [selected, setSelected] = React.useState<{x:number, y:number} | null>(null);

  const handleClick = (x: number, y: number) => {
    if (onSelect) {
      setSelected({x, y});
      onSelect(x, y);
    }
  };

  const gridSize = 11; // 0 to 10
  const cell = 30;
  const offset = 40;

  return (
    <div className="overflow-x-auto p-4 bg-white rounded-xl shadow-inner border border-gray-200 flex justify-center my-4">
      <svg width={cell * gridSize + offset * 2} height={cell * gridSize + offset * 2}>
        <defs>
          <marker id="arrow" markerWidth="10" markerHeight="10" refX="0" refY="3" orient="auto" markerUnits="strokeWidth">
            <path d="M0,0 L0,6 L9,3 z" fill="#718096" />
          </marker>
        </defs>

        {/* Grid lines */}
        {Array.from({ length: gridSize }).map((_, i) => (
          <React.Fragment key={i}>
            <line 
              x1={offset + i * cell} y1={offset} 
              x2={offset + i * cell} y2={offset + (gridSize - 1) * cell} 
              stroke="#e2e8f0" strokeWidth="1" 
            />
            <line 
              x1={offset} y1={offset + i * cell} 
              x2={offset + (gridSize - 1) * cell} y2={offset + i * cell} 
              stroke="#e2e8f0" strokeWidth="1" 
            />
            
            <text x={offset + i * cell} y={offset + (gridSize - 1) * cell + 20} textAnchor="middle" className="text-xs fill-gray-500">{i}</text>
            <text x={offset - 15} y={offset + (gridSize - 1 - i) * cell + 5} textAnchor="end" className="text-xs fill-gray-500">{i}</text>
          </React.Fragment>
        ))}

        {/* Axes */}
        <line x1={offset} y1={offset + (gridSize - 1) * cell} x2={offset + (gridSize) * cell + 10} y2={offset + (gridSize - 1) * cell} stroke="#718096" strokeWidth="2" markerEnd="url(#arrow)" />
        <line x1={offset} y1={offset + (gridSize - 1) * cell} x2={offset} y2={offset - 10} stroke="#718096" strokeWidth="2" markerEnd="url(#arrow)" />
        
        <text x={offset + gridSize * cell} y={offset + (gridSize - 1) * cell + 20} className="font-bold fill-gray-700">x</text>
        <text x={offset - 20} y={offset - 10} className="font-bold fill-gray-700">y</text>

        {/* Click targets */}
        {onSelect && Array.from({ length: gridSize }).map((_, x) => 
          Array.from({ length: gridSize }).map((__, y) => {
             const svgX = offset + x * cell;
             const svgY = offset + (gridSize - 1 - y) * cell;
             return (
               <circle 
                 key={`${x}-${y}`} 
                 cx={svgX} 
                 cy={svgY} 
                 r={12} 
                 fill="transparent" 
                 className="cursor-pointer hover:fill-blue-200/50"
                 onClick={() => handleClick(x, y)}
               />
             );
          })
        )}

        {/* Target Point */}
        {targetX !== undefined && targetY !== undefined && !onSelect && (
           <circle 
             cx={offset + targetX * cell} 
             cy={offset + (gridSize - 1 - targetY) * cell} 
             r={6} 
             fill="#e53e3e" 
           />
        )}

        {/* User Selection */}
        {selected && (
           <circle 
             cx={offset + selected.x * cell} 
             cy={offset + (gridSize - 1 - selected.y) * cell} 
             r={8} 
             fill="#38b2ac" 
           />
        )}

      </svg>
    </div>
  );
};

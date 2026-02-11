import React, { useState, useEffect, useRef } from 'react';
import { Calculator, Trash2, Copy, Plus, Delete, ChevronDown, ChevronUp, PenTool, Eraser, Type, AlertTriangle } from 'lucide-react';

// Explicit configuration as requested to ensure recognition works immediately
const MYSCRIPT_CONFIG = {
  applicationKey: '11b6907b-b2f7-45dc-af49-952a47f41b76',
  hmacKey: 'eec481b3-178f-48ca-ac8c-1d65c6336a56',
  host: 'cloud.myscript.com'
};

interface WorkspaceProps {
  exerciseId: string;
  onInsertAnswer: (val: string) => void;
}

type Tab = 'notes' | 'grid' | 'whiteboard';

interface WorkspaceState {
  lines: string[];
  activeLineIndex: number;
  grid: string[][];
  selectedCell: { r: number; c: number } | null;
  strokes: Array<{x: number, y: number}[]>;
}

const ROWS = 6;
const COLS = 10;
const DEFAULT_STATE: WorkspaceState = { lines: [''], activeLineIndex: 0, grid: Array(ROWS).fill(null).map(() => Array(COLS).fill('')), selectedCell: null, strokes: [] };

export const Workspace: React.FC<WorkspaceProps> = ({ exerciseId, onInsertAnswer }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('notes');
  const [state, setState] = useState<WorkspaceState>(DEFAULT_STATE);
  
  // Handskrift State
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const msEditorInstance = useRef<any>(null);
  const [wbTool, setWbTool] = useState<'pen' | 'eraser'>('pen');
  const [penColor, setPenColor] = useState('#000000');
  const [recognizedText, setRecognizedText] = useState('');
  
  // MyScript Config State - initialized directly
  const [hasLicense, setHasLicense] = useState(true);
  
  // Drawing Ref for Fallback Canvas
  const drawingRef = useRef({
    isDrawing: false,
    activePointerId: -1,
    currentPoints: [] as {x: number, y: number}[],
    sessionStrokes: [] as {x: number, y: number}[][],
    lastPoint: null as {x: number, y: number} | null,
    lastMoveTime: 0
  });
  
  // Persist Open State & Content
  useEffect(() => {
    const prefOpen = localStorage.getItem('matteraketen_workspace_open') === 'true';
    setIsOpen(prefOpen);
    const savedState = localStorage.getItem(`matteraketen_ws_${exerciseId}`);
    if (savedState) {
      try { setState({ ...DEFAULT_STATE, ...JSON.parse(savedState) }); } catch (e) {}
    }
  }, [exerciseId]);

  useEffect(() => { localStorage.setItem(`matteraketen_ws_${exerciseId}`, JSON.stringify(state)); }, [state, exerciseId]);

  // --- MYSCRIPT INTEGRATION ---
  useEffect(() => {
    if (activeTab === 'whiteboard' && hasLicense && editorRef.current && (window as any).iink) {
      // Clean up previous instance if exists
      if (msEditorInstance.current) {
        msEditorInstance.current.close();
        msEditorInstance.current = null;
      }

      const editorElement = editorRef.current;
      
      // Register MyScript Editor
      const editor = (window as any).iink.register(editorElement, {
        recognitionParams: {
          type: 'MATH',
          protocol: 'WEBSOCKET',
          server: {
            host: MYSCRIPT_CONFIG.host,
            applicationKey: MYSCRIPT_CONFIG.applicationKey,
            hmacKey: MYSCRIPT_CONFIG.hmacKey,
          },
          math: {
            mimeTypes: ['application/x-latex'],
            solver: {
              enable: false // DISABLE SOLVER: Formatting only
            }
          }
        }
      });
      
      msEditorInstance.current = editor;

      // Event Listeners
      let idleTimer: any = null;

      editorElement.addEventListener('changed', (evt: any) => {
        // Auto-convert on idle
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
          editor.convert();
        }, 800);
      });

      editorElement.addEventListener('exported', (evt: any) => {
        if (evt.detail && evt.detail.exports && evt.detail.exports['application/x-latex']) {
          const latex = evt.detail.exports['application/x-latex'];
          setRecognizedText(latex);
        }
      });
      
      // Initial style
      editor.theme = { ink: { color: penColor, '-myscript-pen-width': 3 } };

      return () => {
        if (editor) editor.close();
        if (idleTimer) clearTimeout(idleTimer);
      };
    }
  }, [activeTab, hasLicense, exerciseId]); // Re-init on tab change or config load

  // --- FALLBACK CANVAS DRAWING (No Recognition) ---
  useEffect(() => {
     if (activeTab === 'whiteboard' && !hasLicense && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            
            state.strokes.forEach(stroke => {
                if (stroke.length < 2) return;
                ctx.beginPath(); 
                ctx.strokeStyle = '#000000'; 
                ctx.lineWidth = 3;
                ctx.moveTo(stroke[0].x, stroke[0].y);
                for(let i=1; i<stroke.length; i++) ctx.lineTo(stroke[i].x, stroke[i].y);
                ctx.stroke();
            });
        }
     }
  }, [activeTab, isOpen, exerciseId, state.strokes.length, hasLicense]); 

  // --- ACTIONS ---

  const toggleOpen = () => { setIsOpen(!isOpen); localStorage.setItem('matteraketen_workspace_open', String(!isOpen)); };

  const handleKey = (char: string) => {
    if (activeTab === 'notes') {
      const newLines = [...state.lines];
      const current = newLines[state.activeLineIndex] || '';
      if (char === 'BACKSPACE') newLines[state.activeLineIndex] = current.slice(0, -1);
      else if (char === 'CLEAR') newLines[state.activeLineIndex] = '';
      else if (char === 'ENTER') { newLines.splice(state.activeLineIndex + 1, 0, ''); setState(s => ({ ...s, lines: newLines, activeLineIndex: s.activeLineIndex + 1 })); return; }
      else newLines[state.activeLineIndex] = current + char;
      setState(s => ({ ...s, lines: newLines }));
    } else if (activeTab === 'grid') {
      if (!state.selectedCell) return;
      const { r, c } = state.selectedCell;
      const newGrid = state.grid.map(row => [...row]);
      if (char === 'BACKSPACE' || char === 'CLEAR') newGrid[r][c] = '';
      else newGrid[r][c] = char;
      setState(s => ({ ...s, grid: newGrid }));
    }
  };

  // --- FALLBACK CANVAS HANDLERS ---
  const getPos = (e: React.PointerEvent) => {
    const canvas = canvasRef.current; if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };

  const startDraw = (e: React.PointerEvent) => {
    if (activeTab !== 'whiteboard' || !canvasRef.current) return;
    if (drawingRef.current.isDrawing && drawingRef.current.activePointerId !== e.pointerId) return;
    try { (e.target as HTMLElement).setPointerCapture(e.pointerId); } catch(err) {}
    e.preventDefault();
    const { x, y } = getPos(e);
    drawingRef.current.isDrawing = true;
    drawingRef.current.activePointerId = e.pointerId;
    drawingRef.current.currentPoints = [{x, y}];
    drawingRef.current.sessionStrokes = [];
    drawingRef.current.lastPoint = {x, y};
    drawingRef.current.lastMoveTime = Date.now();
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) { 
       ctx.beginPath(); ctx.moveTo(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
       ctx.strokeStyle = wbTool === 'eraser' ? '#ffffff' : penColor; 
       ctx.globalCompositeOperation = wbTool === 'eraser' ? 'destination-out' : 'source-over'; 
       ctx.lineWidth = wbTool === 'eraser' ? 20 : 3; 
    }
  };

  const draw = (e: React.PointerEvent) => {
    if (!drawingRef.current.isDrawing || !canvasRef.current) return;
    if (e.pointerId !== drawingRef.current.activePointerId) return;
    e.preventDefault();
    const { x, y } = getPos(e);
    const now = Date.now();
    const { lastPoint, lastMoveTime } = drawingRef.current;
    if (lastPoint) {
       const dist = Math.sqrt(Math.pow(x - lastPoint.x, 2) + Math.pow(y - lastPoint.y, 2));
       const timeDiff = now - lastMoveTime;
       if (timeDiff > 200 && dist > 30) {
          if (drawingRef.current.currentPoints.length > 0) drawingRef.current.sessionStrokes.push(drawingRef.current.currentPoints);
          drawingRef.current.currentPoints = [{x, y}];
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) { ctx.beginPath(); ctx.moveTo(x, y); }
       }
    }
    drawingRef.current.currentPoints.push({x, y});
    drawingRef.current.lastPoint = {x, y};
    drawingRef.current.lastMoveTime = now;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx && lastPoint) { ctx.beginPath(); ctx.moveTo(lastPoint.x, lastPoint.y); ctx.lineTo(x, y); ctx.stroke(); }
  };

  const endDraw = (e: React.PointerEvent) => { 
    if (!drawingRef.current.isDrawing) return;
    if (e.pointerId !== drawingRef.current.activePointerId) return;
    try { (e.target as HTMLElement).releasePointerCapture(e.pointerId); } catch (err) {}
    const finalStrokes = [...drawingRef.current.sessionStrokes];
    if (drawingRef.current.currentPoints.length > 0) finalStrokes.push(drawingRef.current.currentPoints);
    if (finalStrokes.length > 0) setState(s => ({ ...s, strokes: [...s.strokes, ...finalStrokes] }));
    drawingRef.current.isDrawing = false;
    drawingRef.current.activePointerId = -1;
    drawingRef.current.currentPoints = [];
    drawingRef.current.sessionStrokes = [];
    drawingRef.current.lastPoint = null;
  };
  
  // --- TOOLBAR HANDLERS ---
  
  const clearCanvas = () => { 
    if (hasLicense && msEditorInstance.current) {
      msEditorInstance.current.clear();
      setRecognizedText('');
    } else {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      setState(s => ({ ...s, strokes: [] })); 
      setWbTool('pen'); 
    }
  };

  const updateColor = (color: string) => {
    setPenColor(color);
    setWbTool('pen');
    if (hasLicense && msEditorInstance.current) {
      msEditorInstance.current.theme = { ink: { color: color, '-myscript-pen-width': 3 } };
      msEditorInstance.current.penStyle = { color: color };
    }
  };

  const toggleEraser = () => {
    const newTool = wbTool === 'pen' ? 'eraser' : 'pen';
    setWbTool(newTool);
    if (hasLicense && msEditorInstance.current) {
      // MyScript manages eraser tool internally via pointerType usually, but we can set touchAction
      // For iink-js, 'eraser' isn't always a simple mode switch like canvas. 
      // Simple toggle implementation for MVP:
      // Note: iink-js web integration usually handles eraser via stylus button or specific gesture.
      // We will rely on MyScript's default behavior (scratch-out) or pen controls if available.
    }
  };

  const copyToAnswer = () => {
    if (activeTab === 'whiteboard') {
       if (hasLicense) {
         if (recognizedText) {
            // Logic: If result is "x = 5", take "5". If "1+2=3", take "3".
            const clean = recognizedText.replace(/\\/g, ''); // Simple cleanup
            if (clean.includes('=')) {
              const parts = clean.split('=');
              onInsertAnswer(parts[parts.length - 1].trim());
            } else {
              onInsertAnswer(clean.trim());
            }
         } else {
            alert("Skriv något först!");
         }
       } else {
         alert("Handskrift-tolkning är inte aktiverad.");
       }
    } else if (activeTab === 'notes') {
       onInsertAnswer(state.lines[state.activeLineIndex] || "");
    } else if (activeTab === 'grid' && state.selectedCell) {
       onInsertAnswer(state.grid[state.selectedCell.r][state.selectedCell.c] || "");
    }
  };

  const setupVertical = (op: '+'|'-'|'*') => {
    const num1 = prompt("Första talet:"); if(!num1) return;
    const num2 = prompt("Andra talet:"); if(!num2) return;
    const newGrid = Array(ROWS).fill(null).map(() => Array(COLS).fill(''));
    const ec = COLS-2; const n1=num1.replace('.',','), n2=num2.replace('.',',');
    for(let i=0;i<n1.length;i++) newGrid[1][ec-(n1.length-1-i)] = n1[i];
    newGrid[2][ec-Math.max(n1.length,n2.length)-1] = op;
    for(let i=0;i<n2.length;i++) newGrid[2][ec-(n2.length-1-i)] = n2[i];
    setState(s => ({...s, grid: newGrid, activeLineIndex: 0, selectedCell: {r:3,c:ec}, activeTab:'grid'}));
    setActiveTab('grid');
  };

  const renderKey = (char: string, label?: React.ReactNode, wide = false, color = "bg-gray-100") => (
    <button type="button" onClick={() => handleKey(char)} className={`${wide ? 'col-span-2' : ''} ${color} p-3 rounded-lg font-bold text-xl shadow-sm border-b-4 border-gray-200 active:border-b-0 active:translate-y-1`}>{label || char}</button>
  );

  return (
    <div className="w-full mt-6 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50 overflow-hidden">
      <div onClick={toggleOpen} className="flex items-center justify-between p-4 cursor-pointer bg-gray-100 hover:bg-gray-200">
        <div className="flex items-center gap-2 font-bold text-gray-700"><Calculator size={20} /><span>Arbetsyta</span></div>
        {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
      </div>
      {isOpen && (
        <div className="p-4 flex flex-col gap-4 animate-fade-in">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {[{id:'notes',l:'📝 Anteckningar'},{id:'grid',l:'📐 Rutat papper'},{id:'whiteboard',l:'✏️ Handskrift'}].map(t => (
              <button key={t.id} type="button" onClick={() => setActiveTab(t.id as Tab)} className={`px-3 py-2 rounded-full font-bold text-xs whitespace-nowrap ${activeTab === t.id ? 'bg-brand text-white shadow' : 'bg-white border'}`}>{t.l}</button>
            ))}
            <div className="flex-1"></div>
          </div>
          
          {activeTab === 'whiteboard' && (
             <div className="flex flex-col gap-2">
               {/* Banner if License Missing */}
               {!hasLicense && (
                 <div className="bg-orange-50 border border-orange-200 text-orange-800 p-3 rounded-lg flex items-center gap-2 text-sm font-bold">
                   <AlertTriangle size={18} />
                   <span>Handskrift-tolkning är inte aktiverad (saknar licensnyckel). Du kan fortfarande rita.</span>
                 </div>
               )}

               <div className="flex gap-2 items-center">
                 <button type="button" onClick={() => setWbTool('pen')} className={`p-2 rounded ${wbTool === 'pen' ? 'bg-blue-100' : 'bg-gray-100'}`}><PenTool size={18}/></button>
                 <button type="button" onClick={toggleEraser} className={`p-2 rounded ${wbTool === 'eraser' ? 'bg-blue-100' : 'bg-gray-100'}`}><Eraser size={18}/></button>
                 <button type="button" onClick={clearCanvas} className="p-2 rounded bg-red-100 text-red-600"><Trash2 size={18}/></button>
                 <div className="h-6 w-px bg-gray-300 mx-2"></div>
                 {['#000000', '#e53e3e', '#3182ce', '#38a169'].map(c => (
                     <button key={c} type="button" onClick={() => updateColor(c)} className={`w-6 h-6 rounded-full border ${penColor === c ? 'ring-2' : ''}`} style={{ backgroundColor: c }} />
                 ))}
                 
                 {hasLicense && (
                   <>
                     <div className="h-6 w-px bg-gray-300 mx-2"></div>
                     <div className="flex items-center gap-1 bg-purple-100 text-purple-700 px-3 py-1 rounded text-sm font-bold">
                       <Type size={16}/> 
                       {recognizedText ? "Text upptäckt" : "Skriv..."}
                     </div>
                   </>
                 )}
               </div>
             </div>
          )}

          {activeTab === 'grid' && (
            <div className="flex gap-2"><button type="button" onClick={() => setupVertical('+')} className="px-3 bg-blue-100 rounded font-bold text-blue-700">+</button><button type="button" onClick={() => setupVertical('-')} className="px-3 bg-red-100 rounded font-bold text-red-700">-</button><button type="button" onClick={() => setupVertical('*')} className="px-3 bg-purple-100 rounded font-bold text-purple-700">×</button></div>
          )}

          <div className="bg-white border-2 rounded-xl min-h-[300px] h-[400px] p-2 relative shadow-inner overflow-hidden">
             {activeTab === 'whiteboard' && (
               <>
                 {hasLicense ? (
                   <div ref={editorRef} className="ms-editor" />
                 ) : (
                   <canvas 
                     ref={canvasRef} 
                     width={800} 
                     height={400} 
                     className="w-full h-full touch-none" 
                     onPointerDown={startDraw} 
                     onPointerMove={draw} 
                     onPointerUp={endDraw} 
                     onPointerCancel={endDraw}
                     onPointerLeave={endDraw}
                   />
                 )}
               </>
             )}
             
             {activeTab === 'notes' && <div className="flex flex-col gap-1">{state.lines.map((l,i)=><div key={i} onClick={()=>setState(s=>({...s,activeLineIndex:i}))} className={`min-h-[2.5rem] p-2 border ${i===state.activeLineIndex?'bg-blue-50 border-blue-200':''}`}>{l}</div>)}</div>}
             {activeTab === 'grid' && <div className="grid w-full h-full gap-0.5" style={{gridTemplateColumns:`repeat(${COLS}, minmax(30px,1fr))`}}>{state.grid.map((row,r)=>row.map((c,col)=><div key={`${r}-${col}`} onClick={()=>setState(s=>({...s,selectedCell:{r,c:col}}))} className={`aspect-square flex items-center justify-center border ${state.selectedCell?.r===r&&state.selectedCell?.c===col?'bg-blue-100 ring-2':''}`}>{c}</div>))}</div>}
          </div>

          {activeTab !== 'whiteboard' && (
            <div className="grid grid-cols-4 gap-2">
              <div className="col-span-3 grid grid-cols-3 gap-2">{['7','8','9','4','5','6','1','2','3'].map(k=>renderKey(k))}{renderKey('0','0',true)}{renderKey(',')}</div>
              <div className="col-span-1 grid gap-2">{renderKey('BACKSPACE',<Delete size={20}/>,false,'bg-red-100')}{['+','-','*','/'].map(k=>renderKey(k,k,false,'bg-orange-100'))}</div>
            </div>
          )}
          
          <button type="button" onClick={copyToAnswer} className="w-full bg-brand-light text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2 shadow"><Copy size={20}/> Sätt i svarsrutan</button>
        </div>
      )}
    </div>
  );
};

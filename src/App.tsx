import React, { useState, useEffect, useRef } from 'react';

const MOCK_NAMES = [
  "Maxi", "Messi", "Kante", "Suarez", "Michael", 
  "Sofía", "Lucas", "Martina", "Valeria", "Diego", 
  "Camila", "Juan", "Renata", "Pedro", "Elena",
  "Mateo", "Valentina", "Joaquín", "Isabella", "Nicolás"
];

const COLORS_POOL = [
  "azul", "rojo", "verde", "amarillo", "naranja", 
  "violeta", "celeste", "marrón", "gris", "negro", 
  "blanco", "rosa", "fucsia", "lila", "turquesa", 
  "bordó", "beige", "crema", "dorado", "plateado", 
  "magenta", "cian", "verde militar", "azul marino", 
  "mostaza", "coral", "salmón", "esmeralda", "carmín", "índigo"
];

interface Student {
  id: number;
  name: string;
  isPlayer: boolean;
  isEliminated: boolean;
}

interface RoundLog {
  round: number;
  studentName: string;
  color: string;
  failed?: boolean;
}

export default function App() {
  const [playerName, setPlayerName] = useState('');
  const [roomName, setRoomName] = useState('');
  const [gameState, setGameState] = useState<'lobby' | 'playing' | 'failed' | 'success'>('lobby');
  
  const [roundNumber, setRoundNumber] = useState(1);
  const [students, setStudents] = useState<Student[]>([]);
  const [turnIndex, setTurnIndex] = useState(0);
  const [mentionedColors, setMentionedColors] = useState<Set<string>>(new Set());
  const [logs, setLogs] = useState<RoundLog[]>([]);
  
  const [totalTime, setTotalTime] = useState(0);
  const totalTimeRef = useRef<number>(0);
  const totalTimerInterval = useRef<any>(null);

  const [currentInput, setCurrentInput] = useState('');
  const [isBotTyping, setIsBotTyping] = useState(false);

  const joinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim() || !roomName.trim()) return;
    startNewGame();
  };

  const startNewGame = () => {
    const shuffledNames = [...MOCK_NAMES].sort(() => Math.random() - 0.5).slice(0, 12);
    const newStudents: Student[] = [
      { id: 1, name: playerName, isPlayer: true, isEliminated: false },
      ...shuffledNames.map((name, i) => ({ id: i + 2, name, isPlayer: false, isEliminated: false }))
    ];
    
    // In neobrutalism roulette, the player is usually fixed at index 0 physically, but randomly assigned a turn? 
    // No, keep the same random logic, it works.
    const finalOrder = newStudents.sort(() => Math.random() - 0.5);

    setStudents(finalOrder);
    setTurnIndex(0);
    setRoundNumber(1);
    setMentionedColors(new Set());
    setLogs([]);
    setCurrentInput('');
    setIsBotTyping(false);
    setGameState('playing');

    setTotalTime(0);
    totalTimeRef.current = 0;
    if (totalTimerInterval.current) clearInterval(totalTimerInterval.current);
    totalTimerInterval.current = setInterval(() => {
      totalTimeRef.current += 1000;
      setTotalTime(totalTimeRef.current);
    }, 1000);
  };

  const advanceTurn = (newStudentsState: Student[], currentTurnIdx: number) => {
    const aliveStudents = newStudentsState.filter(s => !s.isEliminated);
    
    if (aliveStudents.length === 1) {
       setGameState('success');
       clearInterval(totalTimerInterval.current);
       return;
    } else if (aliveStudents.length === 0) {
       setGameState('failed');
       clearInterval(totalTimerInterval.current);
       return;
    }

    let nextIndex = currentTurnIdx + 1;
    let nextRound = roundNumber;

    while(true) {
       if (nextIndex >= newStudentsState.length) {
           nextIndex = 0;
           nextRound++;
       }
       if (!newStudentsState[nextIndex].isEliminated) {
           break;
       }
       nextIndex++;
    }

    setTurnIndex(nextIndex);
    if (nextRound !== roundNumber) {
        setRoundNumber(nextRound);
    }
  };

  const handleColorSubmit = (e?: React.FormEvent, submittedColor?: string) => {
    if (e) e.preventDefault();
    if (gameState !== 'playing' || isBotTyping) return;
    
    const color = (submittedColor || currentInput).trim().toLowerCase();
    if (!color) return;

    const currentStudent = students[turnIndex];
    const newStudentsState = [...students];

    if (mentionedColors.has(color)) {
      newStudentsState[turnIndex] = { ...currentStudent, isEliminated: true };
      setStudents(newStudentsState);
      
      setMentionedColors(prev => new Set(prev).add(color));
      setLogs(prev => [...prev, { round: roundNumber, studentName: currentStudent.name, color, failed: true }]);
      
      advanceTurn(newStudentsState, turnIndex);
    } else {
      setMentionedColors(prev => new Set(prev).add(color));
      setLogs(prev => [...prev, { round: roundNumber, studentName: currentStudent.name, color }]);
      
      advanceTurn(newStudentsState, turnIndex);
    }
    setCurrentInput('');
  };

  useEffect(() => {
    if (gameState !== 'playing' || turnIndex >= 13) return;

    const currentStudent = students[turnIndex];
    if (!currentStudent.isPlayer && !currentStudent.isEliminated) {
      setIsBotTyping(true);
      setCurrentInput('');

      const availableColors = COLORS_POOL.filter(c => !mentionedColors.has(c));
      const failChance = 0.05 + (0.15 * (roundNumber - 1));
      const shouldFail = Math.random() < failChance || availableColors.length === 0;
      
      let colorToTypeFinal = '';
      if (shouldFail && mentionedColors.size > 0) {
          const usedArr = Array.from(mentionedColors);
          colorToTypeFinal = usedArr[Math.floor(Math.random() * usedArr.length)];
      } else {
          colorToTypeFinal = availableColors.length > 0 
           ? availableColors[Math.floor(Math.random() * availableColors.length)]
           : COLORS_POOL[Math.floor(Math.random() * COLORS_POOL.length)];
      }

      let charIndex = 0;
      const initialDelay = setTimeout(() => {
        const typeInterval = setInterval(() => {
          setCurrentInput(colorToTypeFinal.substring(0, charIndex + 1));
          charIndex++;
          if (charIndex === colorToTypeFinal.length) {
            clearInterval(typeInterval);
            setIsBotTyping(false);
            setTimeout(() => {
              handleColorSubmit(undefined, colorToTypeFinal);
            }, 600);
          }
        }, 150);
      }, 1000);

      return () => clearTimeout(initialDelay);
    } else {
      setIsBotTyping(false);
      setCurrentInput('');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnIndex, gameState, students, roundNumber]); 

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remSeconds.toString().padStart(2, '0')}`;
  };

  if (gameState === 'lobby') {
    return (
      <div id="root">
        <header>
          <h1 className="logo-title">Que no se repita el color</h1>
          <p className="subtitle">SUPERVIVENCIA EXTREMA</p>
        </header>

        <div className="card">
          <form onSubmit={joinRoom}>
            <div className="form-group">
              <label className="input-label">Jugador</label>
              <input 
                type="text" 
                placeholder="Nombre del jugador..." 
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: '2.5rem' }}>
              <label className="input-label">Sala</label>
              <input 
                type="text" 
                placeholder="Nombre de la sala..." 
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                required
              />
            </div>
            
            <button type="submit" className="btn-success">
              INICIAR JUEGO
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (gameState === 'failed' || gameState === 'success') {
    const winner = students.find(s => !s.isEliminated);

    return (
      <div id="root">
        <div className="card" style={{ textAlign: 'center' }}>
          <h1 className="logo-title" style={{ fontSize: '4rem', marginBottom: '1rem' }}>
            {gameState === 'success' ? '🏆 CAMPEÓN!' : '💀 GAME OVER'}
          </h1>
          <p className="subtitle" style={{ fontSize: '1.5rem', marginBottom: '1rem', fontWeight: 800 }}>
            {gameState === 'success' 
              ? `${winner?.name} ${winner?.isPlayer ? '(TÚ)' : ''}` 
              : `Todos perecieron en la Ronda ${roundNumber}`}
          </p>

          <div className="stats-row">
            <div className="stat-box">
              <div className="number">{roundNumber}</div>
              <div className="label">RONDAS</div>
            </div>
            <div className="stat-box">
              <div className="number">{formatTime(totalTime)}</div>
              <div className="label">TIEMPO</div>
            </div>
          </div>

          <div className="card used-colors-section" style={{ backgroundColor: '#fff' }}>
            <label className="input-label" style={{ marginBottom: '1rem', borderBottom: '3px solid #111', paddingBottom: '0.5rem' }}>HISTORIAL GLOBAL DE COLORES</label>
            <div className="pills-container">
              {logs.map((log, i) => (
                <div key={i} className={`pill ${log.failed ? 'error-pill' : ''}`}>
                  <span className="player-name">R{log.round} - {log.studentName}</span>
                  <span className="arrow">→</span>
                  <span style={{ fontWeight: 800, textTransform: 'uppercase' }}>{log.color}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="action-buttons">
            <button className="btn-success" onClick={startNewGame}>
              JUGAR DE NUEVO
            </button>
            <button className="btn-secondary" onClick={() => setGameState('lobby')}>
              SALIR
            </button>
          </div>
        </div>
      </div>
    );
  }

  // PLAYING STATE
  const currentStudent = students[turnIndex];

  return (
    <div id="root" style={{ maxWidth: '1200px' }}>
      <div className="game-layout">
        
        {/* Main Board */}
        <div className="game-main-area">
          <header className="game-header">
            <div className="round-badge">RONDA {roundNumber}</div>
            <div className="time-display">{formatTime(totalTime)}</div>
          </header>

          <div className="roulette-wrapper">
            <div className="roulette">
               {students.map((student, i) => {
                 const angle = (360 / 13) * i;
                 return (
                   <div 
                     key={student.id} 
                     className={`player-node ${i === turnIndex ? 'active' : ''} ${student.isEliminated ? 'eliminated' : ''}`}
                     style={{ '--node-angle': angle } as React.CSSProperties}
                     title={student.name}
                   >
                     {student.name.charAt(0).toUpperCase()}
                   </div>
                 );
               })}
               
               <div className="roulette-center-card">
                  <div className="turn-label">TURNO DE</div>
                  <div className="player-name">{currentStudent?.name}</div>
                  <div className="instruction">Di un color único.</div>
               </div>
            </div>
          </div>

          <div className="bottom-panel">
            <form className="color-input-form" onSubmit={handleColorSubmit}>
              <input 
                type="text" 
                placeholder="Escribe tu color..." 
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                disabled={!currentStudent?.isPlayer || isBotTyping}
                required
                autoFocus
              />
              <button 
                type="submit" 
                className="btn-submit"
                disabled={!currentStudent?.isPlayer || isBotTyping || !currentInput.trim()}
              >
                ENVIAR
              </button>
            </form>
          </div>
        </div>

        {/* Eliminations Sidebar */}
        <div className="game-sidebar">
          <div className="card sidebar-card">
            <h2 className="sidebar-title">HISTORIAL DE FALLOS</h2>
            <p className="sidebar-subtitle">⚠ COLORES QUE CAUSARON ELIMINACIÓN</p>
            
            <div className="banned-list">
              {logs.filter(log => log.failed).map((log, i) => (
                <div key={i} className="banned-item failed">
                  <span className="banned-round">R{log.round}</span>
                  <span className="banned-color">{log.color}</span>
                  <span className="banned-icon">❌</span>
                </div>
              ))}
              {logs.filter(log => log.failed).length === 0 && (
                <div style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic', fontWeight: 600 }}>Nadie se ha equivocado todavía. Confía en tu memoria.</div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

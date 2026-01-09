import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause, Clock, Bell, AlertCircle, History, RefreshCcw, Menu, X, Trash2, Calendar, BarChart2, TrendingUp, BookOpen, PieChart, ChevronRight } from 'lucide-react';

// --- UTILITIES ---

const formatTimeOfDay = (timestamp) => {
  if (!timestamp) return '--:--:--';
  return new Date(timestamp).toLocaleTimeString('en-IN', { 
    timeZone: 'Asia/Kolkata',
    hour: '2-digit', 
    minute: '2-digit', 
    second: '2-digit',
    hour12: true
  });
};

const formatDate = (timestamp) => {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const formatDuration = (ms) => {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const milliseconds = Math.floor((ms % 1000) / 10);
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(2, '0')}`;
};

const formatDurationSimple = (ms) => {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
};

// --- CUSTOM CHART COMPONENTS ---

const ChartTabs = ({ activeTab, onTabChange }) => (
  <div className="flex bg-slate-100 p-1 rounded-lg mb-4">
    {['week', 'month', 'year'].map(tab => (
      <button
        key={tab}
        onClick={() => onTabChange(tab)}
        className={`flex-1 py-1 px-3 text-xs font-bold uppercase rounded-md transition-all ${
          activeTab === tab ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
        }`}
      >
        {tab}
      </button>
    ))}
  </div>
);

const UniversalChart = ({ data, type }) => {
  if (!data || data.length === 0) return <div className="h-40 flex items-center justify-center text-xs text-slate-400">No data</div>;

  const maxVal = Math.max(...data.map(d => d.value), 1);
  const height = 150;
  const width = 100; // Percent
  
  return (
    <div className="w-full h-[180px] flex flex-col justify-end">
      {type === 'bar' ? (
        <div className="flex items-end justify-between gap-1 h-full w-full">
          {data.map((item, idx) => (
            <div key={idx} className="flex flex-col items-center flex-1 group relative">
               {/* Tooltip */}
               <div className="absolute -top-8 bg-slate-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                {item.fullLabel || item.label}: {item.value}m
              </div>
              <div 
                className="w-full bg-indigo-500 rounded-t-sm transition-all duration-500 hover:bg-indigo-600 relative"
                style={{ height: `${(item.value / maxVal) * 100}%`, minHeight: '4px' }}
              >
              </div>
              <span className="text-[9px] text-slate-400 mt-2 font-bold uppercase truncate w-full text-center">{item.label}</span>
            </div>
          ))}
        </div>
      ) : (
        // Line Chart (SVG)
        <div className="relative h-full w-full">
            <svg viewBox={`0 0 ${data.length * 10} 100`} preserveAspectRatio="none" className="w-full h-full overflow-visible">
                {/* Gradient Fill */}
                <defs>
                    <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                    </linearGradient>
                </defs>
                
                {/* Area Path */}
                <path 
                    d={`M0,100 ${data.map((d, i) => `L${i * 10 + 5},${100 - (d.value / maxVal) * 100}`).join(' ')} L${(data.length - 1) * 10 + 5},100 Z`}
                    fill="url(#lineGradient)"
                />
                
                {/* Line Path */}
                <path 
                    d={`M0,${100 - (data[0].value / maxVal) * 100} ${data.map((d, i) => `L${i * 10 + 5},${100 - (d.value / maxVal) * 100}`).join(' ')}`}
                    fill="none"
                    stroke="#4f46e5"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
            
            {/* Labels overlay */}
             <div className="absolute bottom-[-20px] left-0 right-0 flex justify-between px-2">
                <span className="text-[9px] text-slate-400 font-bold">{data[0]?.label}</span>
                <span className="text-[9px] text-slate-400 font-bold">{data[data.length-1]?.label}</span>
            </div>
            
             {/* Simple hover overlay (simplified for SVG) */}
             <div className="absolute top-0 right-0 bg-white/80 px-2 py-1 rounded text-[10px] text-indigo-600 font-bold border border-indigo-100">
                Peak: {maxVal}m
             </div>
        </div>
      )}
    </div>
  );
};

const SimplePieChart = ({ data }) => {
  const total = data.reduce((acc, curr) => acc + curr.value, 0);
  let currentDeg = 0;
  const gradientParts = data.map(item => {
    const deg = (item.value / total) * 360;
    const str = `${item.color} ${currentDeg}deg ${currentDeg + deg}deg`;
    currentDeg += deg;
    return str;
  });

  const gradientString = gradientParts.join(', ');

  return (
    <div className="flex items-center gap-6">
      <div 
        className="w-24 h-24 rounded-full shrink-0 shadow-inner"
        style={{ background: `conic-gradient(${gradientString})` }}
      ></div>
      <div className="flex flex-col gap-2">
        {data.map((item, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
            <div>
              <span className="text-xs font-bold text-slate-600 block">{item.label}</span>
              <span className="text-[10px] text-slate-400 font-mono">{Math.round((item.value/total)*100)}% ({item.value})</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function StudyTrackerApp() {
  const [currentView, setCurrentView] = useState('home'); 
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [history, setHistory] = useState([]);

  // Analytics State
  const [chartPeriod, setChartPeriod] = useState('week'); // 'week', 'month', 'year'

  const [isRunning, setIsRunning] = useState(false);
  const [startTime, setStartTime] = useState(null); 
  const [accumulatedTime, setAccumulatedTime] = useState(0); 
  const [displayTime, setDisplayTime] = useState(0); 
  
  const [sessionStartTime, setSessionStartTime] = useState(null); 
  const [stopTime, setStopTime] = useState(null); 

  const [alarmDuration, setAlarmDuration] = useState(45); 
  const [alarmTriggeredTime, setAlarmTriggeredTime] = useState(null);
  const [isAlarmRinging, setIsAlarmRinging] = useState(false);

  const timerRef = useRef(null);
  const alarmIntervalRef = useRef(null);
  const audioCtxRef = useRef(null);
  const silentAudioRef = useRef(null);

  useEffect(() => {
    const savedHistory = localStorage.getItem('study_history');
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) audioCtxRef.current = new AudioContext();
    
    const audio = new Audio("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABBGYXRhAgAAAAEA");
    audio.loop = true;
    silentAudioRef.current = audio;

    return () => {
      if (audioCtxRef.current?.state !== 'closed') audioCtxRef.current?.close();
      if (timerRef.current) clearInterval(timerRef.current);
      if (alarmIntervalRef.current) clearInterval(alarmIntervalRef.current);
      if (silentAudioRef.current) {
          silentAudioRef.current.pause();
          silentAudioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', () => handleStart());
      navigator.mediaSession.setActionHandler('pause', () => handleStop());
      navigator.mediaSession.setActionHandler('stop', () => handleReset());
    }
  }, [isRunning, startTime, accumulatedTime]);

  const updateMediaNotification = (currentTimeMs, isPaused) => {
    if ('mediaSession' in navigator) {
      const minutes = Math.floor(currentTimeMs / 60000);
      const seconds = Math.floor((currentTimeMs % 60000) / 1000);
      const timeStr = `${minutes}m ${seconds}s`;

      navigator.mediaSession.metadata = new MediaMetadata({
        title: isPaused ? "Session Paused" : "Focus Session Active",
        artist: `Time: ${timeStr}`,
        album: "Focus Flow Tracker",
        artwork: [
          { src: 'https://via.placeholder.com/512/4f46e5/ffffff?text=Focus', sizes: '512x512', type: 'image/png' }
        ]
      });

      navigator.mediaSession.playbackState = isPaused ? "paused" : "playing";
    }
  };

  const saveToHistory = (sessionData) => {
    const newHistory = [sessionData, ...history];
    setHistory(newHistory);
    localStorage.setItem('study_history', JSON.stringify(newHistory));
  };

  const clearHistory = () => {
    if (confirm('Clear all study records?')) {
      setHistory([]);
      localStorage.removeItem('study_history');
    }
  };

  const playAlarmSound = () => {
    try {
      if (!audioCtxRef.current) return;
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const t = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'square';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(600, t); 
      osc2.frequency.setValueAtTime(620, t);

      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.05, t + 0.1); 
      gain.gain.setValueAtTime(0.05, t + 0.5);
      gain.gain.linearRampToValueAtTime(0, t + 0.6);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.6);
      osc2.stop(t + 0.6);
    } catch (e) {
      console.error("Audio play failed", e);
    }
  };

  const triggerAlarm = (timestamp) => {
    setAlarmTriggeredTime(timestamp);
    setIsAlarmRinging(true);
    playAlarmSound();
    if (alarmIntervalRef.current) clearInterval(alarmIntervalRef.current);
    alarmIntervalRef.current = setInterval(playAlarmSound, 1500); 
  };

  const stopAlarm = () => {
    if (alarmIntervalRef.current) {
      clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
    setIsAlarmRinging(false);
  };

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        const now = Date.now();
        const currentSessionDuration = now - startTime;
        const totalDuration = accumulatedTime + currentSessionDuration;
        
        setDisplayTime(totalDuration);
        updateMediaNotification(totalDuration, false);

        if (!alarmTriggeredTime) {
          const durationVal = Number(alarmDuration) || 0;
          const alarmMs = durationVal * 60 * 1000;
          if (durationVal > 0 && totalDuration >= alarmMs) {
            triggerAlarm(now);
          }
        }
      }, 50);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isRunning, startTime, accumulatedTime, alarmDuration, alarmTriggeredTime]);

  const handleStart = () => {
    const now = Date.now();
    if (audioCtxRef.current?.state === 'suspended') audioCtxRef.current.resume();
    if (silentAudioRef.current) silentAudioRef.current.play().catch(e => console.log("Audio play failed", e));

    if (!sessionStartTime) setSessionStartTime(now);
    setStartTime(now);
    setIsRunning(true);
    setStopTime(null); 
  };

  const handleStop = () => {
    const now = Date.now();
    const currentSessionDuration = now - startTime;
    setAccumulatedTime(prev => prev + currentSessionDuration);
    setStopTime(now);
    setIsRunning(false);
    stopAlarm();
    updateMediaNotification(accumulatedTime + currentSessionDuration, true);
    if (silentAudioRef.current) silentAudioRef.current.pause();
  };

  const handleReset = () => {
    if (sessionStartTime && displayTime > 1000) { 
      const sessionData = {
        id: Date.now(),
        date: Date.now(),
        start: sessionStartTime,
        stop: stopTime || Date.now(),
        alarm: alarmTriggeredTime,
        total: displayTime
      };
      saveToHistory(sessionData);
    }
    setIsRunning(false);
    setStartTime(null);
    setAccumulatedTime(0);
    setDisplayTime(0);
    setSessionStartTime(null);
    setStopTime(null);
    setAlarmTriggeredTime(null);
    stopAlarm();
    
    if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = "none";
        navigator.mediaSession.metadata = null;
    }
    if (silentAudioRef.current) silentAudioRef.current.pause();
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setAlarmDuration(val === '' ? '' : val);
  };

  const durationVal = Number(alarmDuration) || 0;
  const progress = durationVal > 0 ? Math.min((displayTime / (durationVal * 60 * 1000)) * 100, 100) : 0;
  const hasStarted = sessionStartTime !== null;

  // --- ANALYTICS LOGIC ---
  const analyticsData = useMemo(() => {
    if (history.length === 0) return null;

    // 1. Total Time (All Sessions)
    const totalMs = history.reduce((acc, curr) => acc + curr.total, 0);

    // 2. Average per Session (Total / Count)
    const avgSessionMs = totalMs / history.length;

    // 3. CHART DATA PREPARATION
    const today = new Date();
    let chartData = [];

    if (chartPeriod === 'week') {
        // Last 7 days Bar Chart
        const daysMap = {};
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const dayKey = d.toDateString();
            const label = d.toLocaleDateString('en-IN', { weekday: 'short' }); 
            daysMap[dayKey] = { label, value: 0 };
            chartData.push(daysMap[dayKey]);
        }
        history.forEach(item => {
            const itemDate = new Date(item.date).toDateString();
            if (daysMap[itemDate]) daysMap[itemDate].value += Math.round(item.total / 60000);
        });

    } else if (chartPeriod === 'month') {
        // Last 30 days Line Chart
        const daysMap = {};
        for (let i = 29; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const dayKey = d.toDateString();
            const label = d.getDate(); // Just the date number
            const fullLabel = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
            daysMap[dayKey] = { label, fullLabel, value: 0 };
            chartData.push(daysMap[dayKey]);
        }
        history.forEach(item => {
            const itemDate = new Date(item.date).toDateString();
            if (daysMap[itemDate]) daysMap[itemDate].value += Math.round(item.total / 60000);
        });

    } else if (chartPeriod === 'year') {
        // 12 Months Bar Chart
        const monthsMap = {};
        for (let i = 11; i >= 0; i--) {
            const d = new Date(today);
            d.setMonth(today.getMonth() - i);
            // Key format: "Month Year"
            const monthKey = `${d.getMonth()}-${d.getFullYear()}`;
            const label = d.toLocaleDateString('en-IN', { month: 'short' });
            monthsMap[monthKey] = { label, value: 0 };
            chartData.push(monthsMap[monthKey]);
        }
        history.forEach(item => {
            const d = new Date(item.date);
            const monthKey = `${d.getMonth()}-${d.getFullYear()}`;
            if (monthsMap[monthKey]) monthsMap[monthKey].value += Math.round(item.total / 60000); // Add minutes
        });
    }

    // 4. Session Duration Breakdown (Simplified)
    const distribution = [
      { label: 'Short (< 30m)', value: 0, color: '#60a5fa' },
      { label: 'Medium (30m - 1h)', value: 0, color: '#4f46e5' },
      { label: 'Long (> 1h)', value: 0, color: '#312e81' },
    ];

    history.forEach(item => {
      const mins = item.total / 60000;
      if (mins < 30) distribution[0].value++;
      else if (mins <= 60) distribution[1].value++;
      else distribution[2].value++;
    });

    const activeDistribution = distribution.filter(d => d.value > 0);

    return {
      totalTime: formatDurationSimple(totalMs),
      avgTime: formatDurationSimple(avgSessionMs),
      sessions: history.length,
      chartData,
      activeDistribution
    };
  }, [history, chartPeriod]);

  // --- NAVIGATION ---
  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  const navigateTo = (view) => { setCurrentView(view); setIsMenuOpen(false); };

  return (
    <div className={`h-screen w-full transition-colors duration-500 flex flex-col font-sans overflow-hidden ${isAlarmRinging ? 'bg-indigo-50' : 'bg-slate-50'}`}>
      
      {/* Header */}
      <div className={`p-4 text-center shrink-0 transition-colors duration-300 relative flex items-center justify-between ${isAlarmRinging ? 'bg-indigo-500 text-white' : 'bg-slate-900 text-white'}`}>
        <button onClick={toggleMenu} className="p-2 -ml-2 hover:bg-white/10 rounded-full transition-colors">
          <Menu size={24} />
        </button>
        
        <div className="flex flex-col items-center">
            <h1 className="text-xl font-bold tracking-wider flex items-center gap-2">
            {isAlarmRinging ? <Bell className="animate-bounce" /> : <BookOpen />}
            {currentView === 'home' ? 'FOCUS FLOW' : currentView === 'analytics' ? 'ANALYTICS' : 'HISTORY'}
            </h1>
        </div>

        <div className="w-10"></div> 
      </div>

      {/* MENU */}
      {isMenuOpen && (
        <div className="absolute inset-0 z-50 bg-slate-900/50 backdrop-blur-sm" onClick={toggleMenu}>
          <div className="absolute left-0 top-0 bottom-0 w-64 bg-white shadow-2xl p-6 flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
                <BookOpen className="text-indigo-600" /> MENU
              </h2>
              <button onClick={toggleMenu} className="p-2 hover:bg-slate-100 rounded-full text-slate-500">
                <X size={24} />
              </button>
            </div>
            
            <nav className="flex flex-col gap-2">
              <button onClick={() => navigateTo('home')} className={`p-4 rounded-xl font-bold text-left flex items-center gap-3 ${currentView === 'home' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600'}`}>
                <Clock size={20} /> Timer
              </button>
              <button onClick={() => navigateTo('analytics')} className={`p-4 rounded-xl font-bold text-left flex items-center gap-3 ${currentView === 'analytics' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600'}`}>
                <BarChart2 size={20} /> Analytics
              </button>
              <button onClick={() => navigateTo('history')} className={`p-4 rounded-xl font-bold text-left flex items-center gap-3 ${currentView === 'history' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600'}`}>
                <History size={20} /> History
              </button>
            </nav>
          </div>
        </div>
      )}

      {/* CONTENT */}
      <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col relative">
        
        {/* === HOME VIEW === */}
        {currentView === 'home' && (
            <div className="flex flex-col h-full bg-white">
                <div className="p-6 border-b border-slate-100">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wide mb-3">
                        Session Goal (Minutes)
                    </label>
                    <div className="flex gap-2 mb-3">
                        {[25, 45, 60, 90].map((mins) => (
                        <button
                            key={mins}
                            onClick={() => !isRunning && setAlarmDuration(mins)}
                            disabled={isRunning}
                            className={`flex-1 py-3 px-3 rounded-lg text-sm font-bold transition-all ${
                            Number(alarmDuration) === mins 
                                ? 'bg-indigo-600 text-white shadow-md' 
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50'
                            }`}
                        >
                            {mins}m
                        </button>
                        ))}
                    </div>
                    <div className="relative">
                        <input
                        type="number"
                        value={alarmDuration}
                        onChange={handleInputChange}
                        disabled={isRunning}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-3 px-3 pl-10 pr-12 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 transition-all"
                        placeholder="0"
                        />
                        <Bell className="w-4 h-4 text-slate-400 absolute left-3 top-4" />
                        <span className="absolute right-3 top-3.5 text-xs text-slate-400 font-bold bg-slate-100 px-2 py-1 rounded">MIN</span>
                    </div>
                </div>

                <div className="p-8 text-center relative flex-1 flex flex-col justify-center">
                    <div className="w-full h-3 bg-slate-100 rounded-full mb-8 overflow-hidden">
                        <div 
                        className={`h-full transition-all duration-500 ${isAlarmRinging ? 'bg-indigo-500' : 'bg-indigo-500'}`} 
                        style={{ width: `${progress}%` }}
                        ></div>
                    </div>

                    <div className={`text-7xl font-mono font-bold tabular-nums tracking-tighter mb-4 ${isAlarmRinging ? 'text-indigo-500 animate-pulse' : 'text-slate-800'}`}>
                        {formatDuration(displayTime)}
                    </div>
                    <div className="text-slate-400 font-bold text-sm uppercase tracking-widest mb-6">
                        {isRunning ? 'FOCUSING...' : 'PAUSED'}
                    </div>

                    {alarmTriggeredTime && (
                        <div className={`self-center inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black animate-in fade-in slide-in-from-bottom-2 border ${isAlarmRinging ? 'bg-indigo-100 text-indigo-600 border-indigo-200 animate-pulse' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                        <AlertCircle size={14} />
                        {isAlarmRinging ? 'GOAL REACHED!' : 'SESSION COMPLETE'}
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-4 px-6 pb-6">
                    {!isRunning ? (
                        <button
                        onClick={handleStart}
                        className={`col-span-1 py-4 rounded-2xl flex items-center justify-center gap-2 text-white font-bold transition-all shadow-lg active:scale-95 text-xl ${
                            hasStarted 
                            ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' 
                            : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
                        }`}
                        >
                        <Play fill="currentColor" size={24} /> {hasStarted ? 'RESUME' : 'START'}
                        </button>
                    ) : (
                        <button
                        onClick={handleStop}
                        className="col-span-1 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-amber-200 text-xl"
                        >
                        <Pause fill="currentColor" size={24} /> PAUSE
                        </button>
                    )}

                    <button
                        onClick={handleReset}
                        disabled={!hasStarted}
                        className="col-span-1 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all text-lg disabled:opacity-50"
                    >
                        <RefreshCcw size={20} /> FINISH
                    </button>
                </div>

                {/* === SESSION DETAILS (Added Back) === */}
                <div className="bg-slate-50 border-t border-slate-100 p-6">
                    <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wide mb-4 flex items-center gap-2">
                        <History size={16} /> Session Details
                    </h3>
                    
                    {/* Start / Stop Row */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                            <span className="block text-xs text-slate-400 font-bold mb-1 uppercase">Started At</span>
                            <span className="block text-lg font-bold text-slate-800 font-mono">
                                {formatTimeOfDay(sessionStartTime)}
                            </span>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                            <span className="block text-xs text-slate-400 font-bold mb-1 uppercase">Stopped At</span>
                            <span className={`block text-lg font-bold font-mono ${stopTime ? 'text-slate-800' : 'text-slate-300'}`}>
                                {formatTimeOfDay(stopTime)}
                            </span>
                        </div>
                    </div>

                    {/* Alarm / Total Row */}
                    {(stopTime || alarmTriggeredTime || sessionStartTime) && (
                        <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-bottom-4">
                            <div className={`p-4 rounded-xl border shadow-sm ${alarmTriggeredTime ? 'bg-indigo-50 border-indigo-200' : 'bg-white border-slate-200'}`}>
                                <span className={`block text-xs font-bold uppercase mb-1 ${alarmTriggeredTime ? 'text-indigo-500' : 'text-slate-400'}`}>Goal Reached</span>
                                <span className={`block text-lg font-black font-mono leading-none ${alarmTriggeredTime ? 'text-indigo-700' : 'text-slate-300'}`}>
                                    {formatTimeOfDay(alarmTriggeredTime)}
                                </span>
                            </div>

                            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 shadow-sm">
                                <span className="block text-xs text-blue-500 font-bold uppercase mb-1">Total Time</span>
                                <span className="block text-lg font-black text-blue-700 font-mono leading-none">
                                    {formatDurationSimple(displayTime)}
                                </span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        )}

        {/* === ANALYTICS VIEW === */}
        {currentView === 'analytics' && (
            <div className="p-6 flex flex-col gap-6">
                {!analyticsData ? (
                    <div className="text-center py-20 text-slate-400">
                        <BarChart2 size={48} className="mx-auto mb-4 opacity-20" />
                        <p className="font-bold">No Data Yet</p>
                        <p className="text-xs">Complete a study session to see insights</p>
                    </div>
                ) : (
                    <>
                        {/* Summary Cards */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                <div className="flex items-center gap-2 text-indigo-500 mb-2">
                                    <Clock size={16} />
                                    <span className="text-xs font-bold uppercase">Total All-Time</span>
                                </div>
                                <span className="text-2xl font-black text-slate-800">{analyticsData.totalTime}</span>
                            </div>
                            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                <div className="flex items-center gap-2 text-emerald-500 mb-2">
                                    <TrendingUp size={16} />
                                    <span className="text-xs font-bold uppercase">Avg / Session</span>
                                </div>
                                <span className="text-2xl font-black text-slate-800">{analyticsData.avgTime}</span>
                            </div>
                        </div>

                        {/* Chart Section with Tabs */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-sm font-black text-slate-700 uppercase tracking-wide flex items-center gap-2">
                                    <BarChart2 size={16} className="text-indigo-500"/> Activity
                                </h3>
                            </div>
                            
                            <ChartTabs activeTab={chartPeriod} onTabChange={setChartPeriod} />
                            
                            <UniversalChart 
                                data={analyticsData.chartData} 
                                type={chartPeriod === 'month' ? 'line' : 'bar'} 
                            />
                        </div>

                        {/* Distribution Chart */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                            <h3 className="text-sm font-black text-slate-700 uppercase tracking-wide flex items-center gap-2 mb-4">
                                <PieChart size={16} className="text-indigo-500"/> Session Duration Breakdown
                            </h3>
                            {analyticsData.activeDistribution.length > 0 ? (
                                <SimplePieChart data={analyticsData.activeDistribution} />
                            ) : (
                                <p className="text-xs text-slate-400">Not enough data</p>
                            )}
                        </div>
                    </>
                )}
            </div>
        )}

        {/* === HISTORY VIEW === */}
        {currentView === 'history' && (
            <div className="p-6 flex flex-col gap-4">
                {history.length === 0 ? (
                    <div className="text-center py-20 text-slate-400">
                        <History size={48} className="mx-auto mb-4 opacity-20" />
                        <p className="font-bold">No history found</p>
                    </div>
                ) : (
                    <>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{history.length} Sessions</span>
                            <button onClick={clearHistory} className="text-red-500 p-2 hover:bg-red-50 rounded-lg transition-colors">
                                <Trash2 size={18} />
                            </button>
                        </div>
                        
                        <div className="flex flex-col gap-3 pb-20">
                            {history.map((item) => (
                                <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                    <div className="flex items-center justify-between mb-3 border-b border-slate-50 pb-2">
                                        <div className="flex items-center gap-2 text-slate-500">
                                            <Calendar size={14} />
                                            <span className="text-xs font-bold">{formatDate(item.date)}</span>
                                        </div>
                                        <span className="text-indigo-600 font-mono font-bold">{formatDurationSimple(item.total)}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        <div><span className="text-slate-400 font-bold">Start:</span> {formatTimeOfDay(item.start)}</div>
                                        <div><span className="text-slate-400 font-bold">Stop:</span> {formatTimeOfDay(item.stop)}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        )}

      </div>
    </div>
  );
}
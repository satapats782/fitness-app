/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { 
  Activity, 
  Utensils, 
  Droplets, 
  Plus, 
  Trash2, 
  Flame, 
  Target, 
  Search,
  Sparkles,
  TrendingDown,
  ChevronRight,
  History as HistoryIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import { LogEntry, UserStats } from './types';
import { DEFAULT_GOAL, COMMON_ACTIVITIES } from './constants';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [logs, setLogs] = useState<LogEntry[]>(() => {
    const saved = localStorage.getItem('vitalize_logs');
    return saved ? JSON.parse(saved) : [];
  });
  const [goal, setGoal] = useState<number>(() => {
    const saved = localStorage.getItem('vitalize_goal');
    return saved ? parseInt(saved) : DEFAULT_GOAL;
  });
  const [water, setWater] = useState<number>(0);
  const [isLoggingFood, setIsLoggingFood] = useState(false);
  const [foodInput, setFoodInput] = useState('');
  const [isEstimating, setIsEstimating] = useState(false);

  useEffect(() => {
    localStorage.setItem('vitalize_logs', JSON.stringify(logs));
    localStorage.setItem('vitalize_goal', goal.toString());
  }, [logs, goal]);

  const stats = logs.reduce((acc, log) => {
    if (log.type === 'food') {
      acc.consumed += log.calories;
      if (log.macros) {
        acc.protein += log.macros.protein;
        acc.carbs += log.macros.carbs;
        acc.fat += log.macros.fat;
      }
    }
    else acc.burned += log.calories;
    return acc;
  }, { consumed: 0, burned: 0, protein: 0, carbs: 0, fat: 0 });

  const remaining = goal - stats.consumed + stats.burned;

  // Mock targets based on goal
  const targets = {
    protein: Math.round(goal * 0.3 / 4),
    carbs: Math.round(goal * 0.45 / 4),
    fat: Math.round(goal * 0.25 / 9),
  };

  const handleAddLog = (entry: Omit<LogEntry, 'id' | 'timestamp'>) => {
    const newLog: LogEntry = {
      ...entry,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    };
    setLogs([newLog, ...logs]);
  };

  const handleDeleteLog = (id: string) => {
    setLogs(logs.filter(l => l.id !== id));
  };

  const handleEstimateCalories = async () => {
    if (!foodInput.trim()) return;
    setIsEstimating(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Estimate the calories for this meal description: "${foodInput}". 
        Return a single JSON object with "calories" (number), "protein" (number of grams), "carbs" (number of grams), and "fat" (number of grams). 
        Be as accurate as possible for typical restaurant or home portions.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              calories: { type: Type.NUMBER },
              protein: { type: Type.NUMBER },
              carbs: { type: Type.NUMBER },
              fat: { type: Type.NUMBER },
            },
            required: ["calories", "protein", "carbs", "fat"],
          },
        },
      });

      const data = JSON.parse(response.text || '{}');
      handleAddLog({
        type: 'food',
        name: foodInput,
        calories: data.calories,
        macros: {
          protein: data.protein,
          carbs: data.carbs,
          fat: data.fat,
        }
      });
      setFoodInput('');
      setIsLoggingFood(false);
    } catch (error) {
      console.error("AI Estimation failed", error);
    } finally {
      setIsEstimating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar Mockup (Visible on lg) */}
      <nav className="hidden lg:flex w-64 h-screen bg-white border-r border-slate-200 flex-col p-8 sticky top-0">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
            <div className="w-4 h-4 bg-white rounded-sm rotate-45"></div>
          </div>
          <span className="font-bold text-xl tracking-tight text-indigo-900">VITALIZE</span>
        </div>
        
        <div className="space-y-6">
          <div className="flex items-center gap-3 text-indigo-600 font-semibold cursor-pointer">
            <div className="w-1 h-6 bg-indigo-600 rounded-full"></div>
            <span>Dashboard</span>
          </div>
          <div className="flex items-center gap-3 text-slate-400 font-medium pl-4 cursor-pointer hover:text-slate-600">
            <span>Log History</span>
          </div>
          <div className="flex items-center gap-3 text-slate-400 font-medium pl-4 cursor-pointer hover:text-slate-600">
            <span>Macro Goals</span>
          </div>
        </div>

        <div className="mt-auto p-4 bg-indigo-50 rounded-2xl">
          <p className="text-[10px] font-bold text-indigo-800 uppercase tracking-widest mb-2">Daily Progress</p>
          <p className="text-xs text-indigo-600 font-medium">Goal: {goal} kcal</p>
          <div className="w-full h-1.5 bg-indigo-200 rounded-full mt-3 overflow-hidden">
            <div 
              className="h-full bg-indigo-600 transition-all duration-500" 
              style={{ width: `${Math.min(100, (stats.consumed / goal) * 100)}%` }}
            ></div>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl mx-auto p-4 md:p-8 lg:p-10 flex flex-col gap-8">
        {/* Header */}
        <header className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Daily Overview</h1>
            <p className="text-slate-500 font-medium">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => {
                const newGoal = prompt("Enter calorie goal:", goal.toString());
                if (newGoal && !isNaN(parseInt(newGoal))) setGoal(parseInt(newGoal));
              }}
              className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-colors shadow-sm"
            >
              <Target size={18} />
            </button>
            <div className="hidden sm:block text-right">
              <p className="text-sm font-bold text-slate-900">User Profile</p>
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Free Member</p>
            </div>
          </div>
        </header>

        {/* Metric Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-2xl border border-slate-200 flex flex-col justify-between h-40 shadow-sm"
          >
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Remaining</span>
            <div>
              <p className="text-5xl font-black text-slate-900 tracking-tight">{Math.max(0, remaining)}</p>
              <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">KCAL TO REACH GOAL</p>
            </div>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-indigo-600 p-6 rounded-2xl flex flex-col justify-between h-40 text-white shadow-xl shadow-indigo-200/50"
          >
            <span className="text-[10px] font-bold opacity-70 uppercase tracking-widest">Food Intake</span>
            <div>
              <p className="text-5xl font-black tracking-tight">{stats.consumed}</p>
              <p className="text-[10px] font-bold opacity-70 mt-1 uppercase tracking-wider">KCAL CONSUMED</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-white p-6 rounded-2xl border border-slate-200 flex flex-col justify-between h-40 shadow-sm"
          >
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Burn</span>
            <div>
              <p className="text-5xl font-black text-emerald-500 tracking-tight">{stats.burned}</p>
              <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">KCAL EXERCISED</p>
            </div>
          </motion.div>
        </div>

        {/* AI Input Section */}
        <div className="bg-slate-900 rounded-[2rem] p-6 text-white shadow-xl">
          <div className="flex items-center gap-3 mb-4">
            <Sparkles size={18} className="text-indigo-400" />
            <h2 className="font-bold tracking-tight">Smart Log</h2>
          </div>
          <div className="relative">
            <input 
              type="text"
              placeholder="What did you eat?"
              value={foodInput}
              onChange={(e) => setFoodInput(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700/50 rounded-2xl py-4 pl-5 pr-14 text-white placeholder:text-slate-500 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              onKeyDown={(e) => e.key === 'Enter' && handleEstimateCalories()}
            />
            <button 
              onClick={handleEstimateCalories}
              disabled={isEstimating || !foodInput}
              className="absolute right-2 top-2 bottom-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 px-4 rounded-xl transition-all"
            >
              {isEstimating ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <ChevronRight size={20} />}
            </button>
          </div>
        </div>

        {/* Bottom Section: Macro & Timeline */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Macro Breakdown */}
          <div className="bg-white p-8 rounded-[2rem] border border-slate-200 flex flex-col shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-6 tracking-tight">Macro Balance</h3>
            <div className="space-y-8">
              <div className="space-y-2">
                <div className="flex justify-between items-end text-sm font-bold">
                  <span className="text-slate-600 uppercase tracking-widest text-[10px]">Proteins</span>
                  <span className="text-indigo-600">{stats.protein}g <span className="text-slate-300 font-normal">/ {targets.protein}g</span></span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }} animate={{ width: `${Math.min(100, (stats.protein / targets.protein) * 100)}%` }}
                    className="h-full bg-indigo-500" 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-end text-sm font-bold">
                  <span className="text-slate-600 uppercase tracking-widest text-[10px]">Carbohydrates</span>
                  <span className="text-emerald-500">{stats.carbs}g <span className="text-slate-300 font-normal">/ {targets.carbs}g</span></span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }} animate={{ width: `${Math.min(100, (stats.carbs / targets.carbs) * 100)}%` }}
                    className="h-full bg-emerald-500" 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-end text-sm font-bold">
                  <span className="text-slate-600 uppercase tracking-widest text-[10px]">Fats</span>
                  <span className="text-amber-500">{stats.fat}g <span className="text-slate-300 font-normal">/ {targets.fat}g</span></span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }} animate={{ width: `${Math.min(100, (stats.fat / targets.fat) * 100)}%` }}
                    className="h-full bg-amber-500" 
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Activity Logs */}
          <div className="bg-slate-900 p-8 rounded-[2rem] text-white flex flex-col shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold tracking-tight">Recent Activity</h3>
              <button onClick={() => setLogs([])} className="text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-red-400">Clear</button>
            </div>
            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 scrollbar-hide">
              <AnimatePresence initial={false}>
                {logs.length === 0 ? (
                  <p className="text-slate-600 text-center py-8 text-sm italic">No entries yet...</p>
                ) : (
                  logs.map((log) => (
                    <motion.div 
                      key={log.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                      className="flex items-center justify-between p-4 bg-slate-800/50 rounded-2xl group border border-slate-700/30"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${
                          log.type === 'food' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-emerald-500/20 text-emerald-400'
                        }`}>
                          {log.type === 'food' ? 'NUT' : 'ACT'}
                        </div>
                        <div>
                          <p className="font-bold text-sm truncate max-w-[120px]">{log.name}</p>
                          <p className="text-[10px] text-slate-500 uppercase tracking-wider">
                            {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-sm font-bold ${log.type === 'food' ? 'text-white' : 'text-emerald-400'}`}>
                          {log.type === 'food' ? '+' : '-'}{log.calories}
                        </span>
                        <button onClick={() => handleDeleteLog(log.id)} className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition-all">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Quick Activities - Geometric Style */}
        <section className="mb-10">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-6">Quick Sessions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {COMMON_ACTIVITIES.slice(0, 3).map((activity) => (
              <button 
                key={activity.name}
                onClick={() => handleAddLog({ type: 'activity', name: activity.name, calories: activity.calPerMin * 30 })}
                className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm hover:border-indigo-400 transition-all text-left"
              >
                <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center mb-4 text-indigo-600">
                  <Activity size={20} />
                </div>
                <p className="font-bold text-slate-900 text-sm tracking-tight">{activity.name}</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">-30 min</p>
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* Mobile Nav Mockup / Water Tracker Overlay */}
      <div className="fixed lg:hidden bottom-6 right-6 flex flex-col gap-3">
        <motion.button 
          whileTap={{ scale: 0.9 }}
          onClick={() => setWater(w => (w + 1) % 9)}
          className="w-14 h-14 bg-indigo-600 text-white rounded-2xl shadow-xl flex items-center justify-center relative group"
        >
          <Droplets size={24} />
          <span className="absolute -top-2 -right-2 bg-emerald-500 text-[10px] font-black w-6 h-6 rounded-full flex items-center justify-center border-2 border-white">{water}</span>
        </motion.button>
      </div>
    </div>
  );
}

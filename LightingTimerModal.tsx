import React, { useState } from 'react';
import { Timer, Clock, X, Play, CheckCircle, Zap, SunMedium, Moon, RotateCcw } from 'lucide-react';

interface LightingTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartTimer: (durationMinutes: number, mode: 'countdown' | 'schedule') => void;
  currentRemainingSeconds: number | null;
  isTimerRunning: boolean;
  onCancelTimer: () => void;
}

const PRESET_DURATIONS = [
  { label: '15 Min', minutes: 15, desc: 'Quick inspection' },
  { label: '30 Min', minutes: 30, desc: 'Feeding round' },
  { label: '1 Hour', minutes: 60, desc: 'Cleaning cycle' },
  { label: '2 Hours', minutes: 120, desc: 'Extended chore' },
  { label: '4 Hours', minutes: 240, desc: 'Evening boost' },
  { label: '8 Hours', minutes: 480, desc: 'Standard day' },
  { label: '16 Hours', minutes: 960, desc: 'Poultry laying cycle (16L:8D)' },
];

export const LightingTimerModal: React.FC<LightingTimerModalProps> = ({
  isOpen,
  onClose,
  onStartTimer,
  currentRemainingSeconds,
  isTimerRunning,
  onCancelTimer,
}) => {
  const [selectedMinutes, setSelectedMinutes] = useState<number>(60);
  const [customMinutes, setCustomMinutes] = useState<number>(60);
  const [activeTab, setActiveTab] = useState<'countdown' | 'schedule'>('countdown');
  const [scheduleLightHours, setScheduleLightHours] = useState<number>(16);

  if (!isOpen) return null;

  const handleStart = () => {
    if (activeTab === 'countdown') {
      onStartTimer(customMinutes, 'countdown');
    } else {
      onStartTimer(scheduleLightHours * 60, 'schedule');
    }
    onClose();
  };

  const formatHoursMinutes = (totalMins: number) => {
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    if (h === 0) return `${m} mins`;
    if (m === 0) return `${h} ${h === 1 ? 'hour' : 'hours'}`;
    return `${h}h ${m}m`;
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-[2.5rem] w-full max-w-xl p-8 md:p-10 shadow-2xl border-4 border-red-100 overflow-hidden relative">
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center space-x-3">
            <div className="bg-red-50 p-3.5 rounded-2xl text-red-600">
              <Timer className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">Lighting Automation Timer</h3>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Automate Brooder & Coop Illumination</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-black"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Status banner if already running */}
        {isTimerRunning && currentRemainingSeconds !== null && (
          <div className="mb-6 p-4 bg-red-50 border-2 border-red-200 rounded-2xl flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="w-3 h-3 bg-red-600 rounded-full animate-ping"></span>
              <div>
                <p className="text-xs font-black text-red-900 uppercase tracking-wider">Active Timer In Progress</p>
                <p className="text-lg font-black font-mono text-slate-900">
                  {Math.floor(currentRemainingSeconds / 3600).toString().padStart(2, '0')}:
                  {Math.floor((currentRemainingSeconds % 3600) / 60).toString().padStart(2, '0')}:
                  {(currentRemainingSeconds % 60).toString().padStart(2, '0')} remaining
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                onCancelTimer();
              }}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-colors"
            >
              Cancel Timer
            </button>
          </div>
        )}

        {/* Tab Selection */}
        <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-2xl mb-6">
          <button
            onClick={() => setActiveTab('countdown')}
            className={`py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center space-x-2 ${
              activeTab === 'countdown' ? 'bg-white text-black shadow-md' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Auto Shutoff Timer</span>
          </button>
          <button
            onClick={() => setActiveTab('schedule')}
            className={`py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center space-x-2 ${
              activeTab === 'schedule' ? 'bg-white text-black shadow-md' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <SunMedium className="w-4 h-4" />
            <span>Photoperiod Cycle</span>
          </button>
        </div>

        {activeTab === 'countdown' ? (
          <div className="space-y-6">
            {/* Presets */}
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">
                Quick Duration Presets
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PRESET_DURATIONS.slice(0, 4).map((preset) => (
                  <button
                    key={preset.minutes}
                    type="button"
                    onClick={() => {
                      setSelectedMinutes(preset.minutes);
                      setCustomMinutes(preset.minutes);
                    }}
                    className={`p-3 rounded-2xl border-2 text-left transition-all ${
                      customMinutes === preset.minutes
                        ? 'border-red-600 bg-red-50/70 text-slate-900 shadow-sm'
                        : 'border-slate-200 hover:border-red-200 text-slate-700 bg-slate-50/50'
                    }`}
                  >
                    <p className="font-black text-sm">{preset.label}</p>
                    <p className="text-[9px] text-slate-400 mt-0.5 truncate">{preset.desc}</p>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {PRESET_DURATIONS.slice(4).map((preset) => (
                  <button
                    key={preset.minutes}
                    type="button"
                    onClick={() => {
                      setSelectedMinutes(preset.minutes);
                      setCustomMinutes(preset.minutes);
                    }}
                    className={`p-3 rounded-2xl border-2 text-left transition-all ${
                      customMinutes === preset.minutes
                        ? 'border-red-600 bg-red-50/70 text-slate-900 shadow-sm'
                        : 'border-slate-200 hover:border-red-200 text-slate-700 bg-slate-50/50'
                    }`}
                  >
                    <p className="font-black text-sm">{preset.label}</p>
                    <p className="text-[9px] text-slate-400 mt-0.5 truncate">{preset.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Slider */}
            <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200">
              <div className="flex justify-between items-baseline mb-2">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Custom Timer Duration</span>
                <span className="text-2xl font-black text-slate-900 font-mono">
                  {formatHoursMinutes(customMinutes)}
                </span>
              </div>
              <input 
                type="range"
                min="5"
                max="720"
                step="5"
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Number(e.target.value))}
                className="w-full h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-red-600"
              />
              <div className="flex justify-between text-[10px] font-bold text-slate-400 mt-2">
                <span>5 mins</span>
                <span>2 hours</span>
                <span>6 hours</span>
                <span>12 hours</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 space-y-4">
              <div className="flex items-center space-x-3 text-slate-800">
                <SunMedium className="w-6 h-6 text-red-600" />
                <div>
                  <h4 className="font-black text-sm">Target Daily Photoperiod</h4>
                  <p className="text-xs text-slate-500">Commercial layer & broiler growth illumination balance</p>
                </div>
              </div>

              <div className="pt-2">
                <div className="flex justify-between items-baseline mb-2">
                  <span className="text-xs font-bold text-slate-600">Light Duration / Day</span>
                  <span className="text-xl font-black text-red-600 font-mono">{scheduleLightHours} Hours Light</span>
                </div>
                <input 
                  type="range"
                  min="8"
                  max="20"
                  step="1"
                  value={scheduleLightHours}
                  onChange={(e) => setScheduleLightHours(Number(e.target.value))}
                  className="w-full h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-red-600"
                />
                <div className="flex justify-between text-[10px] font-bold text-slate-400 mt-2">
                  <span>8h (Winter minimum)</span>
                  <span>14h</span>
                  <span>16h (Industry standard)</span>
                  <span>20h (Brooding)</span>
                </div>
              </div>

              <div className="p-3 bg-white rounded-2xl border border-slate-200 flex items-center justify-between text-xs font-bold">
                <span className="text-slate-600 flex items-center">
                  <Moon className="w-4 h-4 mr-1.5 text-indigo-500" />
                  Dark Rest Interval:
                </span>
                <span className="text-indigo-900 font-black">{24 - scheduleLightHours} Hours Dark</span>
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-8 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black rounded-2xl transition-all uppercase text-xs tracking-wider"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleStart}
            className="flex-1 py-4 bg-red-600 hover:bg-red-700 text-white font-black rounded-2xl transition-all uppercase text-xs tracking-wider flex items-center justify-center space-x-2 shadow-xl hover:scale-[1.02] active:scale-98"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>{isTimerRunning ? 'Update & Restart Timer' : 'Engage Lighting Timer'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default LightingTimerModal;

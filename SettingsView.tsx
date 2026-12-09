import React, { useState } from 'react';
import { Settings, Sliders, Timer, Bell, Shield, RotateCcw, Save, CheckCircle2, Sun, Thermometer, Wind, Utensils, Lightbulb } from 'lucide-react';
import { Language } from '../types';
import TemperatureCalibrationCard from './TemperatureCalibrationCard';

interface SettingsViewProps {
  language: Language;
  currentRawTemp: number;
  targetTemp: number;
  onTargetTempChange: (temp: number) => void;
  calibrationOffset: number;
  onCalibrationOffsetChange: (offset: number) => void;
  onOpenLightingTimer: () => void;
  areLightsOn: boolean;
  lightingRemainingSeconds: number | null;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  language,
  currentRawTemp,
  targetTemp,
  onTargetTempChange,
  calibrationOffset,
  onCalibrationOffsetChange,
  onOpenLightingTimer,
  areLightsOn,
  lightingRemainingSeconds,
}) => {
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [maxTempAlert, setMaxTempAlert] = useState(33.0);
  const [minTempAlert, setMinTempAlert] = useState(19.0);
  const [maxCo2Alert, setMaxCo2Alert] = useState(850);
  const [lowFeedThreshold, setLowFeedThreshold] = useState(20);

  const handleSave = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const formatTimer = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
    return `${mins}m ${secs}s`;
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-6xl mx-auto pb-12 text-white">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 bg-black/50 backdrop-blur-xl px-6 py-5 rounded-3xl border border-white/15 shadow-2xl">
        <div>
          <div className="flex items-center space-x-2 text-xs font-black text-red-400 uppercase tracking-widest mb-1">
            <Settings className="w-4 h-4" />
            <span>Farm Control & Calibration Center</span>
          </div>
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase leading-none">
            System Settings & Calibration
          </h2>
          <p className="text-slate-300 font-medium text-sm mt-2">
            Configure climate setpoints, hardware sensor calibration, lighting timers, and environmental thresholds
          </p>
        </div>

        <button
          onClick={handleSave}
          className="bg-red-600 hover:bg-red-500 text-white px-6 py-3.5 rounded-2xl font-black flex items-center space-x-2 shadow-lg shadow-red-600/30 border border-red-400/30 hover:scale-105 active:scale-95 transition-all text-sm tracking-wider uppercase"
        >
          {savedSuccess ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-white" />
              <span>Settings Saved</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save Configuration</span>
            </>
          )}
        </button>
      </div>

      {/* 1. Main Temperature Calibration Card */}
      <div>
        <h3 className="text-xl font-black text-white tracking-tight mb-4 flex items-center">
          <Thermometer className="w-5 h-5 mr-2 text-red-400" />
          Climate Setpoint & Sensor Calibration
        </h3>
        <TemperatureCalibrationCard
          currentRawTemp={currentRawTemp}
          targetTemp={targetTemp}
          onTargetTempChange={onTargetTempChange}
          calibrationOffset={calibrationOffset}
          onCalibrationOffsetChange={onCalibrationOffsetChange}
          language={language}
        />
      </div>

      {/* 2. Lighting System Timer & Automation Quick Control */}
      <div className="bg-slate-950/60 backdrop-blur-xl rounded-3xl border border-white/15 shadow-2xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-red-500/20 text-red-400 border border-red-400/30 rounded-2xl">
              <Lightbulb className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-black text-white tracking-tight">Lighting Automation & Timer Settings</h3>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Scheduled Illumination & Auto-Off Safeguards
              </p>
            </div>
          </div>

          <button
            onClick={onOpenLightingTimer}
            className="bg-red-600 hover:bg-red-500 text-white px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center space-x-2 transition-all shadow-md border border-red-400/30 hover:scale-105 active:scale-95"
          >
            <Timer className="w-4 h-4" />
            <span>Configure Timer / Schedule</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 bg-white/5 rounded-2xl border border-white/10">
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">Current State</span>
            <div className="flex items-center space-x-2">
              <span className={`w-3 h-3 rounded-full ${areLightsOn ? 'bg-red-500 animate-pulse' : 'bg-slate-500'}`}></span>
              <span className="text-lg font-black text-white uppercase">
                {areLightsOn ? 'Lights Active (ON)' : 'Lights Off'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-2">ESP32 Relay Channel 1</p>
          </div>

          <div className="p-5 bg-white/5 rounded-2xl border border-white/10">
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">Lighting Timer</span>
            <div className="flex items-center space-x-2">
              <Timer className={`w-4 h-4 ${lightingRemainingSeconds !== null ? 'text-red-400' : 'text-slate-400'}`} />
              <span className="text-lg font-black text-white font-mono">
                {lightingRemainingSeconds !== null ? formatTimer(lightingRemainingSeconds) : 'No Timer Set'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-2">
              {lightingRemainingSeconds !== null ? 'Auto shutoff countdown active' : 'Manual control mode'}
            </p>
          </div>

          <div className="p-5 bg-white/5 rounded-2xl border border-white/10">
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">Photoperiod Cycle</span>
            <span className="text-lg font-black text-white">16L : 8D Optimal</span>
            <p className="text-xs text-slate-400 mt-2">Standard commercial egg & growth cycle</p>
          </div>
        </div>
      </div>

      {/* 3. Safety Threshold Alarms */}
      <div className="bg-slate-950/60 backdrop-blur-xl rounded-3xl border border-white/15 shadow-2xl p-6 md:p-8 space-y-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-red-500/20 text-red-400 border border-red-400/30 rounded-2xl">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight">Environmental Alarm Limits</h3>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Automatic triggers for WhatsApp & Dashboard critical warnings
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-white/5 rounded-2xl border border-white/10 space-y-2">
            <div className="flex justify-between items-baseline">
              <span className="text-xs font-bold text-slate-200">Max Temp Alarm</span>
              <span className="font-mono font-black text-red-400">{maxTempAlert.toFixed(1)}°C</span>
            </div>
            <input
              type="range"
              min="28.0"
              max="40.0"
              step="0.5"
              value={maxTempAlert}
              onChange={(e) => setMaxTempAlert(parseFloat(e.target.value))}
              className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-red-500"
            />
            <span className="text-[10px] text-slate-400 block">Triggers heat-stress warning</span>
          </div>

          <div className="p-5 bg-white/5 rounded-2xl border border-white/10 space-y-2">
            <div className="flex justify-between items-baseline">
              <span className="text-xs font-bold text-slate-200">Min Temp Alarm</span>
              <span className="font-mono font-black text-blue-400">{minTempAlert.toFixed(1)}°C</span>
            </div>
            <input
              type="range"
              min="14.0"
              max="24.0"
              step="0.5"
              value={minTempAlert}
              onChange={(e) => setMinTempAlert(parseFloat(e.target.value))}
              className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-blue-400"
            />
            <span className="text-[10px] text-slate-400 block">Triggers chilling / brooder alert</span>
          </div>

          <div className="p-5 bg-white/5 rounded-2xl border border-white/10 space-y-2">
            <div className="flex justify-between items-baseline">
              <span className="text-xs font-bold text-slate-200">Max CO2 Limit</span>
              <span className="font-mono font-black text-amber-400">{maxCo2Alert} ppm</span>
            </div>
            <input
              type="range"
              min="500"
              max="1500"
              step="50"
              value={maxCo2Alert}
              onChange={(e) => setMaxCo2Alert(parseInt(e.target.value))}
              className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-amber-400"
            />
            <span className="text-[10px] text-slate-400 block">Triggers ventilation alert</span>
          </div>

          <div className="p-5 bg-white/5 rounded-2xl border border-white/10 space-y-2">
            <div className="flex justify-between items-baseline">
              <span className="text-xs font-bold text-slate-200">Low Feed Alert</span>
              <span className="font-mono font-black text-amber-400">&lt; {lowFeedThreshold}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="35"
              step="5"
              value={lowFeedThreshold}
              onChange={(e) => setLowFeedThreshold(parseInt(e.target.value))}
              className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-red-500"
            />
            <span className="text-[10px] text-slate-400 block">Triggers hopper refill alert</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsView;

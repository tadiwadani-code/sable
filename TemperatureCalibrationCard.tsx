import React, { useState } from 'react';
import { Thermometer, Sliders, Flame, Fan, CheckCircle2, RotateCcw, AlertTriangle, ShieldCheck, ChevronRight } from 'lucide-react';

interface TemperatureCalibrationCardProps {
  currentRawTemp: number;
  targetTemp: number;
  onTargetTempChange: (temp: number) => void;
  calibrationOffset: number;
  onCalibrationOffsetChange: (offset: number) => void;
  language?: string;
}

const STAGE_PRESETS = [
  { name: 'Brooder (Chicks 1-7d)', temp: 32.5, desc: 'High thermal requirement' },
  { name: 'Grower (8-21d)', temp: 26.5, desc: 'Rapid feathering' },
  { name: 'Finisher (22-42d)', temp: 21.0, desc: 'Heat-stress sensitive' },
  { name: 'Layer Hen Optimal', temp: 24.0, desc: 'Maximum egg production' },
];

export const TemperatureCalibrationCard: React.FC<TemperatureCalibrationCardProps> = ({
  currentRawTemp,
  targetTemp,
  onTargetTempChange,
  calibrationOffset,
  onCalibrationOffsetChange,
}) => {
  const [showAdvancedOffset, setShowAdvancedOffset] = useState<boolean>(false);

  const calibratedTemp = parseFloat((currentRawTemp + calibrationOffset).toFixed(1));
  const tempDiff = parseFloat((calibratedTemp - targetTemp).toFixed(1));

  // Determine HVAC automated state
  let climateState: 'heating' | 'cooling' | 'optimal' = 'optimal';
  let stateMessage = 'Climate Balanced · Within Target Window';
  let stateColor = 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30';

  if (tempDiff < -1.0) {
    climateState = 'heating';
    stateMessage = `Below Setpoint by ${Math.abs(tempDiff)}°C · Brooder Heaters Engaged`;
    stateColor = 'bg-amber-500/20 text-amber-200 border-amber-400/35';
  } else if (tempDiff > 1.2) {
    climateState = 'cooling';
    stateMessage = `Above Setpoint by +${tempDiff}°C · Exhaust Ventilation Fans Engaged`;
    stateColor = 'bg-blue-500/20 text-blue-200 border-blue-400/35';
  }

  return (
    <div className="bg-slate-950/60 backdrop-blur-xl rounded-3xl border border-white/15 shadow-2xl p-6 md:p-8 space-y-6 text-white">
      {/* Title & Status */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-red-500/20 text-red-400 border border-red-400/30 rounded-2xl">
            <Thermometer className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight">Temperature Calibration & Setpoint</h3>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Target Climate & Sensor Offset Tuning
            </p>
          </div>
        </div>

        <div className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-full border text-xs font-black tracking-wider uppercase ${stateColor}`}>
          {climateState === 'heating' && <Flame className="w-3.5 h-3.5 text-amber-400 animate-pulse" />}
          {climateState === 'cooling' && <Fan className="w-3.5 h-3.5 text-blue-400 animate-spin" />}
          {climateState === 'optimal' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          <span>{climateState === 'heating' ? 'Heating Mode' : climateState === 'cooling' ? 'Cooling Fans' : 'Optimal Target'}</span>
        </div>
      </div>

      {/* Numerical Metrics Dashboard */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Calibrated Temp</span>
          <span className="text-2xl font-black text-white font-mono">{calibratedTemp.toFixed(1)}°C</span>
          <span className="text-[9px] text-slate-400 block mt-0.5">Effective reading</span>
        </div>

        <div className="p-4 bg-red-950/50 rounded-2xl border border-red-500/40">
          <span className="text-[10px] font-black uppercase text-red-200 tracking-wider block">Desired Target</span>
          <span className="text-2xl font-black text-red-400 font-mono">{targetTemp.toFixed(1)}°C</span>
          <span className="text-[9px] text-red-200/80 block mt-0.5">Thermostat setpoint</span>
        </div>

        <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Variance Delta</span>
          <span className={`text-2xl font-black font-mono ${tempDiff > 0 ? 'text-blue-400' : tempDiff < 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
            {tempDiff > 0 ? `+${tempDiff}` : tempDiff}°C
          </span>
          <span className="text-[9px] text-slate-400 block mt-0.5">Deviation from goal</span>
        </div>

        <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Sensor Drift Offset</span>
          <span className="text-2xl font-black text-slate-200 font-mono">
            {calibrationOffset >= 0 ? `+${calibrationOffset.toFixed(1)}` : calibrationOffset.toFixed(1)}°C
          </span>
          <span className="text-[9px] text-slate-400 block mt-0.5">Raw: {currentRawTemp.toFixed(1)}°C</span>
        </div>
      </div>

      {/* Main Target Temperature Slider */}
      <div className="bg-black/40 p-6 rounded-3xl border border-white/10 space-y-4">
        <div className="flex justify-between items-baseline">
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-white block">
              Calibrate Desired Target Temperature
            </label>
            <p className="text-[11px] text-slate-400">
              Drag slider to set the ideal temperature you want inside the poultry house
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => onTargetTempChange(Math.max(16, parseFloat((targetTemp - 0.5).toFixed(1))))}
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 font-black text-white flex items-center justify-center transition-all shadow-sm"
              title="Decrease 0.5°C"
            >
              -
            </button>
            <span className="text-2xl font-black text-red-400 font-mono px-3 py-1 bg-black/50 rounded-xl border border-red-500/35 shadow-sm">
              {targetTemp.toFixed(1)}°C
            </span>
            <button
              onClick={() => onTargetTempChange(Math.min(38, parseFloat((targetTemp + 0.5).toFixed(1))))}
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 font-black text-white flex items-center justify-center transition-all shadow-sm"
              title="Increase 0.5°C"
            >
              +
            </button>
          </div>
        </div>

        {/* The Slider Bar */}
        <div className="relative pt-2 pb-1">
          <input
            type="range"
            min="18.0"
            max="36.0"
            step="0.5"
            value={targetTemp}
            onChange={(e) => onTargetTempChange(parseFloat(e.target.value))}
            className="w-full h-3 bg-gradient-to-r from-blue-500/50 via-slate-600 to-red-500/80 rounded-lg appearance-none cursor-pointer accent-red-500 shadow-inner"
          />
          <div className="flex justify-between text-[10px] font-bold text-slate-400 mt-2">
            <span>18.0°C (Cold)</span>
            <span>22.0°C</span>
            <span>26.0°C (Standard)</span>
            <span>30.0°C</span>
            <span>36.0°C (Brooder)</span>
          </div>
        </div>

        {/* Status text */}
        <div className="p-3 bg-white/5 rounded-2xl border border-white/10 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-300 flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Automated HVAC Response:</span>
          </span>
          <span className="font-black text-white">{stateMessage}</span>
        </div>
      </div>

      {/* Preset Stage Buttons */}
      <div>
        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">
          Stage-Specific Target Presets
        </label>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {STAGE_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => onTargetTempChange(preset.temp)}
              className={`p-3 rounded-2xl border text-left transition-all ${
                targetTemp === preset.temp
                  ? 'border-red-500 bg-red-600/25 text-white shadow-sm'
                  : 'border-white/10 hover:border-red-400/40 text-slate-200 bg-white/5'
              }`}
            >
              <div className="flex justify-between items-baseline">
                <span className="font-black text-xs truncate">{preset.name}</span>
                <span className="font-mono font-bold text-xs text-red-400 ml-1">{preset.temp}°C</span>
              </div>
              <p className="text-[9px] text-slate-400 mt-0.5 truncate">{preset.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Advanced Sensor Hardware Drift Calibration Offset */}
      <div className="border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={() => setShowAdvancedOffset(!showAdvancedOffset)}
          className="flex items-center justify-between w-full text-left text-xs font-bold text-slate-300 hover:text-white transition-colors"
        >
          <span className="flex items-center space-x-1.5">
            <Sliders className="w-3.5 h-3.5 text-red-400" />
            <span>Advanced: Calibrate Sensor Hardware Drift ({calibrationOffset >= 0 ? `+${calibrationOffset.toFixed(1)}` : calibrationOffset.toFixed(1)}°C)</span>
          </span>
          <span className="text-[10px] uppercase font-black tracking-wider text-red-400">
            {showAdvancedOffset ? 'Hide Calibration' : 'Adjust Hardware Offset'}
          </span>
        </button>

        {showAdvancedOffset && (
          <div className="mt-4 p-5 bg-black/40 rounded-2xl border border-white/10 animate-fade-in space-y-3">
            <div className="flex justify-between items-baseline">
              <div>
                <p className="text-xs font-black text-white">Hardware Sensor Offset (DHT11 / Node)</p>
                <p className="text-[10px] text-slate-400">
                  Calibrate this sensor reading against your mercury or digital thermometer.
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-lg font-black font-mono text-white">
                  {calibrationOffset >= 0 ? `+${calibrationOffset.toFixed(1)}` : calibrationOffset.toFixed(1)}°C
                </span>
                {calibrationOffset !== 0 && (
                  <button
                    onClick={() => onCalibrationOffsetChange(0)}
                    className="p-1.5 hover:bg-white/15 rounded-lg text-slate-300 hover:text-white transition-colors"
                    title="Reset Offset to 0°C"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <input
              type="range"
              min="-5.0"
              max="5.0"
              step="0.1"
              value={calibrationOffset}
              onChange={(e) => onCalibrationOffsetChange(parseFloat(e.target.value))}
              className="w-full h-2.5 bg-white/15 rounded-lg appearance-none cursor-pointer accent-red-500"
            />
            <div className="flex justify-between text-[10px] font-bold text-slate-400">
              <span>-5.0°C (Sensor reads too high)</span>
              <span>0.0°C (Default)</span>
              <span>+5.0°C (Sensor reads too low)</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TemperatureCalibrationCard;


import React from 'react';
import { LucideIcon, Circle } from 'lucide-react';

interface SensorCardProps {
  title: string;
  value: string;
  unit: string;
  icon: LucideIcon;
  trend?: 'up' | 'down' | 'stable';
  status: 'normal' | 'warning' | 'critical';
  subtext?: string;
}

const SensorCard: React.FC<SensorCardProps> = ({ title, value, unit, icon: Icon, status, subtext }) => {
  const getContainerStyles = () => {
    switch (status) {
      case 'warning': 
        return 'bg-amber-950/55 backdrop-blur-xl border-amber-400/30 border-l-8 border-l-amber-500 shadow-2xl shadow-amber-950/30';
      case 'critical': 
        return 'bg-red-950/65 backdrop-blur-xl border-red-400/35 border-l-8 border-l-red-500 shadow-2xl shadow-red-950/40 animate-pulse-subtle';
      default: 
        return 'bg-slate-950/60 backdrop-blur-xl border-white/15 border-l-8 border-l-emerald-500 shadow-2xl';
    }
  };

  const getIconContainerStyles = () => {
    switch (status) {
      case 'warning': return 'bg-amber-500 text-white shadow-lg shadow-amber-500/30';
      case 'critical': return 'bg-red-600 text-white shadow-lg shadow-red-600/30';
      default: return 'bg-red-600 text-white shadow-lg shadow-red-600/30';
    }
  };

  const getStatusLabelStyles = () => {
    switch (status) {
      case 'warning': return 'text-amber-200 bg-amber-500/20 border border-amber-400/30';
      case 'critical': return 'text-red-200 bg-red-500/25 border border-red-400/35';
      default: return 'text-emerald-200 bg-emerald-500/20 border border-emerald-400/30';
    }
  };

  return (
    <div className={`group relative rounded-3xl border p-6 transition-all duration-500 hover:-translate-y-1 hover:bg-slate-900/70 hover:shadow-2xl ${getContainerStyles()}`}>
      {/* Status Dot */}
      <div className="absolute top-4 right-4 flex items-center space-x-1.5">
        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${getStatusLabelStyles()}`}>
          {status === 'normal' ? 'Stable' : status}
        </span>
        <div className={`w-2 h-2 rounded-full ${
          status === 'critical' ? 'bg-red-500 animate-ping' : 
          status === 'warning' ? 'bg-amber-400' : 'bg-emerald-400'
        }`}></div>
      </div>

      <div className="flex flex-col h-full">
        <div className="flex items-center space-x-4 mb-6">
          <div className={`p-3.5 rounded-2xl transition-transform duration-500 group-hover:scale-110 ${getIconContainerStyles()}`}>
            <Icon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] leading-none mb-1">
              {title}
            </h3>
            <p className="text-[9px] font-mono text-slate-400">System Node ID: #042</p>
          </div>
        </div>

        <div className="flex items-baseline space-x-2 mt-auto">
          <span className="text-4xl font-black tracking-tighter text-white tabular-nums">
            {value}
          </span>
          <span className="text-sm font-black text-slate-400 font-mono">
            {unit}
          </span>
        </div>

        {subtext && (
          <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
            <p className="text-[10px] font-bold text-slate-300 italic">
              {subtext}
            </p>
            <div className="flex space-x-0.5">
              {[1, 2, 3].map(i => (
                <div key={i} className={`w-1 h-1 rounded-full ${status === 'normal' ? 'bg-emerald-400/60' : status === 'warning' ? 'bg-amber-400/60' : 'bg-red-400/60'}`}></div>
              ))}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse-subtle {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.95; transform: scale(0.995); }
        }
        .animate-pulse-subtle {
          animation: pulse-subtle 3s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default SensorCard;

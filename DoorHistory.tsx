
import React from 'react';
import { DoorEvent, Language } from '../types';
import { translations } from '../utils/translations';
import { ShieldCheck, History, Clock, Monitor, Smartphone, Cpu, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

interface DoorHistoryProps {
  events: DoorEvent[];
  language: Language;
}

const DoorHistory: React.FC<DoorHistoryProps> = ({ events, language }) => {
  const t = translations[language];

  const getSourceIcon = (source: string) => {
    switch (source) {
      case 'MANUAL': return <Smartphone className="w-4 h-4 text-blue-500" />;
      case 'HARDWARE': return <Cpu className="w-4 h-4 text-emerald-500" />;
      default: return <Monitor className="w-4 h-4 text-slate-400" />;
    }
  };

  const openCount = events.filter(e => e.action === 'OPEN').length;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in pb-10">
      <div className="bg-slate-950/60 backdrop-blur-xl rounded-[2.5rem] p-10 border border-white/15 shadow-2xl overflow-hidden relative text-white">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-10 gap-4">
          <div>
            <h2 className="text-4xl font-black text-white tracking-tighter flex items-center">
              <ShieldCheck className="w-10 h-10 mr-4 text-red-500" />
              {t.doorHistory}
            </h2>
            <p className="text-slate-300 font-medium text-lg mt-1">Surveillance Log: Primary Access Point v1.0</p>
          </div>
          <div className="flex space-x-3">
             <div className="bg-white/5 px-5 py-3 rounded-2xl border border-white/10 flex flex-col items-center">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Events</span>
                <span className="text-xl font-black text-white">{events.length}</span>
             </div>
             <div className="bg-emerald-500/15 px-5 py-3 rounded-2xl border border-emerald-400/30 flex flex-col items-center">
                <span className="text-[10px] font-black text-emerald-300 uppercase tracking-widest">Open Cycles</span>
                <span className="text-xl font-black text-emerald-200">{openCount}</span>
             </div>
          </div>
        </div>

        <div className="overflow-hidden border border-white/10 rounded-[1.5rem] bg-black/30">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-white/5 border-b border-white/10">
                <th className="px-8 py-5 text-xs font-black text-slate-300 uppercase tracking-widest">{t.event}</th>
                <th className="px-8 py-5 text-xs font-black text-slate-300 uppercase tracking-widest">{t.source}</th>
                <th className="px-8 py-5 text-xs font-black text-slate-300 uppercase tracking-widest">{t.time}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-8 py-20 text-center">
                    <History className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                    <p className="text-slate-300 font-bold">No security events logged in this session.</p>
                  </td>
                </tr>
              ) : (
                events.sort((a, b) => b.timestamp - a.timestamp).map((event) => (
                  <tr key={event.id} className="hover:bg-white/5 transition-colors group">
                    <td className="px-8 py-5">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-xl ${event.action === 'OPEN' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                          {event.action === 'OPEN' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownLeft className="w-4 h-4" />}
                        </div>
                        <span className={`text-sm font-black tracking-tight ${event.action === 'OPEN' ? 'text-red-400' : 'text-emerald-400'}`}>
                          DOOR {event.action}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center space-x-3">
                        <div className="p-1.5 bg-white/10 rounded-lg group-hover:bg-white/15 transition-colors">
                          {getSourceIcon(event.source)}
                        </div>
                        <span className="text-sm font-bold text-slate-200 uppercase tracking-tighter">{event.source}</span>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center space-x-2 text-slate-400 font-mono text-xs">
                        <Clock className="w-3 h-3" />
                        <span className="font-medium">{new Date(event.timestamp).toLocaleString()}</span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-red-600/80 backdrop-blur-xl text-white p-8 rounded-[2rem] flex flex-col justify-between border border-red-400/40 shadow-2xl">
          <div className="flex items-center space-x-4 mb-6">
            <div className="p-4 bg-white/15 rounded-2xl">
              <ShieldCheck className="w-8 h-8 text-white" />
            </div>
            <div>
              <h4 className="text-sm font-black text-white uppercase tracking-[0.2em]">Security Protocol</h4>
              <p className="text-[11px] text-red-100 font-medium">Automatic logging enabled via ESP32 interrupt pins.</p>
            </div>
          </div>
          <p className="text-xs text-red-50 leading-relaxed italic border-l-2 border-red-300 pl-4">
            "Every access event is encrypted and synchronized with the cloud backend to ensure biosecurity integrity across the Sable Poultry network."
          </p>
        </div>

        <div className="bg-slate-950/60 backdrop-blur-xl p-8 rounded-[2rem] flex flex-col items-center justify-center space-y-4 text-center border border-white/15 shadow-2xl">
           <History className="w-10 h-10 text-red-400" />
           <p className="text-xs text-slate-300 font-bold uppercase tracking-widest">Download Full History (CSV)</p>
           <button className="bg-red-600 text-white text-xs font-black px-8 py-3 rounded-xl hover:bg-red-500 transition-all active:scale-95 shadow-lg shadow-red-600/30 border border-red-400/30">
             GENERATE DATA EXPORT
           </button>
        </div>
      </div>
    </div>
  );
};

export default DoorHistory;

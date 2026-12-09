
import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, AreaChart, Area, BarChart, Bar, ComposedChart } from 'recharts';
import { SensorData, GrowthData } from '../types';
import BehaviorMonitor from './BehaviorMonitor';
import { TrendingDown, TrendingUp, Info } from 'lucide-react';

interface AnalysisViewProps {
  sensorHistory: SensorData[];
  growthHistory: GrowthData[];
}

const AnalysisView: React.FC<AnalysisViewProps> = ({ sensorHistory, growthHistory }) => {
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).getHours() + ':00';
  };

  const latestFcr = growthHistory[growthHistory.length - 1]?.fcr || 0;
  const fcrStatus = latestFcr < 1.7 ? 'excellent' : latestFcr < 1.9 ? 'average' : 'poor';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Efficiency Dashboard Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-red-600/80 backdrop-blur-xl text-white p-6 rounded-3xl border border-red-400/40 shadow-2xl">
           <p className="text-[10px] font-black text-red-100 uppercase tracking-widest mb-2">Live Efficiency Index (FCR)</p>
           <div className="flex items-baseline space-x-2">
             <span className="text-4xl font-black text-white">{latestFcr.toFixed(2)}</span>
             <span className="text-xs font-bold text-red-100">Target: 1.50</span>
           </div>
           <div className="mt-4 flex items-center space-x-2">
             <div className="px-2 py-1 rounded text-[10px] font-black uppercase bg-white/15 text-white">
               {fcrStatus} conversion
             </div>
             <TrendingDown className="w-4 h-4 text-white" />
           </div>
        </div>
        <div className="bg-slate-950/60 backdrop-blur-xl p-6 rounded-3xl border border-white/15 shadow-2xl flex flex-col justify-center">
           <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">Avg. Daily Gain</p>
           <span className="text-3xl font-black text-white">+42.5g</span>
           <p className="text-[10px] text-emerald-400 font-bold mt-2">↑ 4% from previous week</p>
        </div>
        <div className="bg-slate-950/60 backdrop-blur-xl p-6 rounded-3xl border border-white/15 shadow-2xl flex flex-col justify-center">
           <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">Feed Efficacy</p>
           <span className="text-3xl font-black text-white">94.2%</span>
           <p className="text-[10px] text-slate-400 font-bold mt-2">Correlation with temperature: High</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Environment Chart */}
        <div className="bg-slate-950/60 backdrop-blur-xl p-6 rounded-3xl border border-white/15 shadow-2xl">
          <h3 className="text-lg font-black text-white mb-4 tracking-tight">Environmental Trends (24h)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={sensorHistory}>
                <defs>
                  <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.35}/>
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="timestamp" tickFormatter={formatTime} tick={{fontSize: 12, fill: '#cbd5e1'}} stroke="rgba(255,255,255,0.15)" />
                <YAxis yAxisId="left" tick={{fontSize: 12, fill: '#cbd5e1'}} stroke="rgba(255,255,255,0.15)" label={{ value: 'Temp (°C)', angle: -90, position: 'insideLeft', fill: '#94a3b8' }} />
                <YAxis yAxisId="right" orientation="right" tick={{fontSize: 12, fill: '#cbd5e1'}} stroke="rgba(255,255,255,0.15)" label={{ value: 'Humidity (%)', angle: 90, position: 'insideRight', fill: '#94a3b8' }} />
                <Tooltip 
                  labelFormatter={(t) => new Date(t).toLocaleString()}
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.92)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.15)', color: '#ffffff', boxShadow: '0 10px 25px rgba(0,0,0,0.4)' }}
                  itemStyle={{ color: '#f8fafc' }}
                />
                <Legend wrapperStyle={{ color: '#e2e8f0' }} />
                <Area yAxisId="left" type="monotone" dataKey="temperature" name="Temp (°C)" stroke="#EF4444" fillOpacity={1} fill="url(#colorTemp)" strokeWidth={2.5} />
                <Line yAxisId="right" type="monotone" dataKey="humidity" name="Humidity (%)" stroke="#34d399" strokeWidth={2.5} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gas Levels Chart */}
        <div className="bg-slate-950/60 backdrop-blur-xl p-6 rounded-3xl border border-white/15 shadow-2xl">
          <h3 className="text-lg font-black text-white mb-4 tracking-tight">Gas Levels (Air Quality)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sensorHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="timestamp" tickFormatter={formatTime} tick={{fontSize: 12, fill: '#cbd5e1'}} stroke="rgba(255,255,255,0.15)" />
                <YAxis tick={{fontSize: 12, fill: '#cbd5e1'}} stroke="rgba(255,255,255,0.15)" />
                <Tooltip
                  labelFormatter={(t) => new Date(t).toLocaleString()}
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.92)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.15)', color: '#ffffff', boxShadow: '0 10px 25px rgba(0,0,0,0.4)' }}
                  itemStyle={{ color: '#f8fafc' }}
                />
                <Legend wrapperStyle={{ color: '#e2e8f0' }} />
                <Line type="monotone" dataKey="co2" name="CO2 (ppm)" stroke="#94a3b8" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="nh3" name="Ammonia (ppm)" stroke="#fbbf24" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Growth & FCR ML Chart */}
        <div className="bg-slate-950/60 backdrop-blur-xl p-6 rounded-3xl border border-white/15 shadow-2xl lg:col-span-2">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
            <h3 className="text-lg font-black text-white tracking-tight">Growth Performance & FCR Efficiency (ML)</h3>
            <div className="flex items-center space-x-2 bg-white/5 px-3 py-2 rounded-xl border border-white/10">
               <Info className="w-4 h-4 text-red-400" />
               <span className="text-[10px] text-slate-300 font-bold">FCR is inverse to efficiency. Lower values = better growth.</span>
            </div>
          </div>
          <div className="h-[350px]">
             <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={growthHistory}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="week" tickFormatter={(w) => `Week ${w}`} tick={{fontSize: 12, fill: '#cbd5e1'}} stroke="rgba(255,255,255,0.15)" />
                <YAxis yAxisId="weight" orientation="left" tick={{fontSize: 12, fill: '#cbd5e1'}} stroke="rgba(255,255,255,0.15)" label={{ value: 'Weight (g)', angle: -90, position: 'insideLeft', fill: '#94a3b8' }} />
                <YAxis yAxisId="fcr" orientation="right" tick={{fontSize: 12, fill: '#cbd5e1'}} stroke="rgba(255,255,255,0.15)" label={{ value: 'FCR Index', angle: 90, position: 'insideRight', fill: '#94a3b8' }} domain={[1.0, 2.0]} />
                <Tooltip
                  cursor={{fill: 'rgba(255,255,255,0.05)'}}
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.92)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.15)', color: '#ffffff', boxShadow: '0 10px 25px rgba(0,0,0,0.4)' }}
                  itemStyle={{ color: '#f8fafc' }}
                />
                <Legend wrapperStyle={{ color: '#e2e8f0' }} />
                <Bar yAxisId="weight" dataKey="actualWeight" name="Weight (g)" fill="#DC2626" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="weight" dataKey="predictedWeight" name="ML Prediction (g)" fill="#FCA5A5" radius={[4, 4, 0, 0]} />
                <Line yAxisId="fcr" type="stepAfter" dataKey="fcr" name="FCR Trend" stroke="#FFFFFF" strokeWidth={3.5} dot={{ r: 5, fill: '#EF4444', stroke: '#FFFFFF', strokeWidth: 2 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Machine Learning Behavior Monitor */}
      <BehaviorMonitor />
    </div>
  );
};

export default AnalysisView;

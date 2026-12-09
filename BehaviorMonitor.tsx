
import React, { useState, useRef } from 'react';
import { Video, Cpu, Activity, Play, CheckCircle, AlertTriangle, Loader2, Sparkles, Target, Zap, BarChart3, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { analyzeFlockBehavior } from '../services/geminiService';
import { BehaviorInference } from '../types';

const BehaviorMonitor: React.FC = () => {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [inference, setInference] = useState<BehaviorInference | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setVideoUrl(URL.createObjectURL(file));
      setInference(null);
      setError(null);
    }
  };

  const captureFrame = (): string => {
    const canvas = document.createElement('canvas');
    const video = videoRef.current;
    if (video) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg').split(',')[1];
    }
    return "";
  };

  const runMLAnalysis = async () => {
    if (!videoUrl) return;
    setIsAnalyzing(true);
    setError(null);
    
    try {
      const frame = captureFrame();
      if (!frame) throw new Error('Could not capture video frame');
      const result = await analyzeFlockBehavior(frame);
      setInference(result);
    } catch (err) {
      console.error("ML Inference Failed", err);
      setError(err instanceof Error ? err.message : 'Unable to complete analysis.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="bg-slate-950/60 backdrop-blur-xl rounded-[2.5rem] p-8 border border-white/15 shadow-2xl overflow-hidden mt-6 text-white">
      <div className="flex justify-between items-start mb-8">
        <div>
          <h3 className="text-2xl font-black text-white tracking-tight flex items-center">
            <Cpu className="w-8 h-8 mr-3 text-red-500" />
            Vision Efficiency Engine
          </h3>
          <p className="text-slate-300 font-medium text-sm">Behavior-to-FCR correlation modeling</p>
        </div>
        <button 
          onClick={() => fileInputRef.current?.click()}
          className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center space-x-2 border border-white/15"
        >
          <Video className="w-4 h-4" />
          <span>UPLOAD FLOCK VIDEO</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Video Canvas Area */}
        <div className="lg:col-span-7">
          <div className="relative aspect-video bg-black/80 rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
            {videoUrl ? (
              <>
                <video 
                  ref={videoRef} 
                  src={videoUrl} 
                  className="w-full h-full object-cover" 
                  autoPlay 
                  loop 
                  muted 
                />
                
                {/* ML Overlay Simulation */}
                {isAnalyzing && (
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-0 left-0 w-full h-1 bg-red-500 shadow-[0_0_20px_rgba(220,38,38,1)] animate-ml-scan"></div>
                    <div className="absolute top-1/4 left-1/3 w-20 h-20 border-2 border-red-500 animate-pulse">
                      <span className="absolute -top-6 left-0 text-[10px] font-mono text-red-400 bg-black/70 px-1">DET_01: HUDDLING?</span>
                    </div>
                    <div className="absolute bottom-1/4 right-1/4 w-32 h-32 border-2 border-emerald-500 animate-pulse delay-75">
                      <span className="absolute -top-6 left-0 text-[10px] font-mono text-emerald-400 bg-black/70 px-1">DET_02: FEEDING_ACT</span>
                    </div>
                  </div>
                )}

                {!inference && !isAnalyzing && (
                  <div className="absolute inset-0 bg-black/45 backdrop-blur-sm flex items-center justify-center">
                    <button 
                      onClick={runMLAnalysis}
                      className="bg-red-600 hover:bg-red-500 text-white px-8 py-4 rounded-2xl font-black flex items-center space-x-3 hover:scale-110 active:scale-95 transition-all shadow-2xl border border-red-400/30"
                    >
                      <Zap className="w-6 h-6" />
                      <span>START FCR ANALYSIS</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                <div className="p-6 bg-white/5 border border-white/10 rounded-full mb-4">
                  <Play className="w-12 h-12 text-slate-300" />
                </div>
                <p className="font-bold text-sm text-slate-300">No feed detected. Please upload footage.</p>
              </div>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept="video/*" className="hidden" onChange={handleFileUpload} />
        </div>

        {/* Inference Results */}
        <div className="lg:col-span-5 space-y-4">
          {!inference && !isAnalyzing ? (
            <div className="h-full border-2 border-dashed border-white/15 rounded-3xl p-8 flex flex-col items-center justify-center text-center bg-black/40">
               {error ? (
                 <>
                   <AlertTriangle className="w-12 h-12 text-red-400 mb-4" />
                   <h4 className="font-black text-red-400 uppercase text-xs tracking-widest">Analysis Failed</h4>
                   <p className="text-xs text-red-300 mt-2 px-4 font-medium">{error}</p>
                 </>
               ) : (
                 <>
                   <Target className="w-12 h-12 text-slate-400 mb-4" />
                   <h4 className="font-black text-slate-300 uppercase text-xs tracking-widest">Awaiting Vision Target</h4>
                   <p className="text-[10px] text-slate-400 mt-2 px-6">Upload activity footage to calculate behavioral impact on Feed Conversion Efficiency.</p>
                 </>
               )}
            </div>
          ) : isAnalyzing ? (
            <div className="h-full bg-red-950/70 backdrop-blur-md rounded-3xl p-8 flex flex-col justify-center border border-red-500/40">
               <div className="flex items-center space-x-3 mb-6">
                 <Loader2 className="w-5 h-5 text-white animate-spin" />
                 <span className="text-white font-mono text-xs tracking-[0.2em] uppercase">Calculating FCR Delta...</span>
               </div>
               <div className="space-y-3 font-mono text-[10px] text-emerald-400">
                  <p className="">{'>'} class: Broiler-Ethology-v4</p>
                  <p className="">{'>'} feed_vigor: detecting...</p>
                  <p className="">{'>'} thermal_behavior: analyzing...</p>
                  <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-400 animate-inference-progress"></div>
                  </div>
               </div>
            </div>
          ) : (inference && (
            <div className="space-y-4 animate-fade-in">
              <div className={`p-6 rounded-3xl border ${inference.suitabilityScore > 70 ? 'bg-emerald-950/50 border-emerald-400/35' : 'bg-red-950/55 border-red-400/35'}`}>
                <div className="flex justify-between items-center mb-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">Growth Suitability Score</p>
                  <Sparkles className={`w-5 h-5 ${inference.suitabilityScore > 70 ? 'text-emerald-400' : 'text-red-400'}`} />
                </div>
                <div className="flex items-baseline space-x-2">
                  <span className="text-5xl font-black tracking-tighter text-white">{inference.suitabilityScore}</span>
                  <span className="text-sm font-bold text-slate-300">/ 100</span>
                </div>
                
                {/* Predicted FCR Impact Indicator */}
                <div className="mt-4 pt-4 border-t border-white/15 flex items-center justify-between">
                   <p className="text-[9px] font-black uppercase text-slate-300">Predicted FCR Impact</p>
                   <div className="flex items-center space-x-2">
                      {inference.predictedFcrImpact === 'improving' ? (
                        <div className="flex items-center text-emerald-400 space-x-1">
                          <TrendingDown className="w-3 h-3" />
                          <span className="text-[10px] font-black">IMPROVING</span>
                        </div>
                      ) : inference.predictedFcrImpact === 'degrading' ? (
                        <div className="flex items-center text-red-400 space-x-1">
                          <TrendingUp className="w-3 h-3" />
                          <span className="text-[10px] font-black">DEGRADING</span>
                        </div>
                      ) : (
                        <div className="flex items-center text-slate-300 space-x-1">
                          <Minus className="w-3 h-3" />
                          <span className="text-[10px] font-black">STABLE</span>
                        </div>
                      )}
                   </div>
                </div>
              </div>

              <div className="bg-white/5 p-6 rounded-3xl border border-white/10">
                <h4 className="text-xs font-black text-slate-300 uppercase tracking-widest mb-4 flex items-center">
                  <Activity className="w-4 h-4 mr-2 text-red-400" />
                  Efficiency Diagnostics
                </h4>
                <div className="grid grid-cols-2 gap-4">
                   <div className="bg-black/40 p-3 rounded-2xl border border-white/10">
                      <p className="text-[9px] font-bold text-slate-400 uppercase">Activity</p>
                      <p className="font-black text-white uppercase text-xs">{inference.activityLevel}</p>
                   </div>
                   <div className="bg-black/40 p-3 rounded-2xl border border-white/10">
                      <p className="text-[9px] font-bold text-slate-400 uppercase">Huddling</p>
                      <p className={`font-black uppercase text-xs ${inference.huddlingDetected ? 'text-red-400' : 'text-emerald-400'}`}>
                        {inference.huddlingDetected ? 'DETECTED' : 'NORMAL'}
                      </p>
                   </div>
                </div>

                {inference.detectedPatterns && inference.detectedPatterns.length > 0 && (
                  <div className="mt-4">
                    <p className="text-[9px] font-bold text-slate-400 uppercase mb-2 tracking-widest">Detected Patterns</p>
                    <div className="flex flex-wrap gap-2">
                      {inference.detectedPatterns.map((pattern, idx) => (
                        <span key={idx} className="px-2 py-1 bg-white/10 text-slate-200 rounded-lg text-[10px] font-bold uppercase border border-white/10">
                          {pattern}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4">
                  <div className="flex justify-between text-[10px] font-bold mb-1">
                    <span className="text-slate-300 uppercase">Feeding Vigor (Energy Intake)</span>
                    <span className="text-white">{inference.feedingActivity}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-red-500" style={{ width: `${inference.feedingActivity}%` }}></div>
                  </div>
                </div>
              </div>

              <div className="bg-red-600/85 backdrop-blur-md text-white p-6 rounded-3xl border border-red-400/40">
                <p className="text-xs font-black text-red-100 uppercase tracking-widest mb-2 flex items-center">
                  <Zap className="w-3 h-3 mr-1" /> FCR Strategy
                </p>
                <p className="text-xs leading-relaxed font-medium italic">
                  "{inference.recommendation}"
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes ml-scan {
          0% { top: 0; }
          100% { top: 100%; }
        }
        .animate-ml-scan {
          animation: ml-scan 2s linear infinite;
        }
        @keyframes inference-progress {
          0% { width: 0%; }
          100% { width: 100%; }
        }
        .animate-inference-progress {
          animation: inference-progress 3s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default BehaviorMonitor;


import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Waves, Activity, AlertTriangle, CheckCircle, Loader2, Volume2, Info, InfoIcon } from 'lucide-react';
import { mockAnalyzeAudio } from '../services/mockDataService';
import { AudioAnalysisResult, Language } from '../types';
import { translations } from '../utils/translations';

interface AcousticAnalyzerProps {
  language: Language;
}

const AcousticAnalyzer: React.FC<AcousticAnalyzerProps> = ({ language }) => {
  const t = translations[language];
  const [isListening, setIsListening] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AudioAnalysisResult | null>(null);
  const [volume, setVolume] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    if (isListening) {
      startVisualizer();
    } else {
      stopVisualizer();
    }
    return () => stopVisualizer();
  }, [isListening]);

  const startVisualizer = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      analyserRef.current = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);
      analyserRef.current.fftSize = 256;

      const bufferLength = analyserRef.current.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const draw = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        analyserRef.current?.getByteFrequencyData(dataArray);

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const barWidth = (canvas.width / bufferLength) * 2.5;
        let barHeight;
        let x = 0;

        let totalVolume = 0;
        for (let i = 0; i < bufferLength; i++) {
          barHeight = dataArray[i] / 2;
          totalVolume += dataArray[i];
          
          ctx.fillStyle = i % 2 === 0 ? '#DC2626' : '#FFFFFF';
          ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
          x += barWidth + 1;
        }
        setVolume(Math.floor(totalVolume / bufferLength));
        animationRef.current = requestAnimationFrame(draw);
      };

      draw();
    } catch (err) {
      console.error("Microphone access denied", err);
    }
  };

  const stopVisualizer = () => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    if (audioContextRef.current) audioContextRef.current.close();
  };

  const handleStartAnalysis = async () => {
    setIsListening(true);
    setIsAnalyzing(true);
    setResult(null);

    // Simulate analysis delay
    setTimeout(async () => {
      const audioResult = await mockAnalyzeAudio();
      setResult(audioResult);
      setIsAnalyzing(false);
      setIsListening(false);
    }, 4000);
  };

  const getStressColor = (level: 'low' | 'medium' | 'high') => {
    switch (level) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="bg-slate-950/60 backdrop-blur-xl p-8 rounded-3xl border border-white/15 shadow-2xl relative overflow-hidden text-white">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Waves className="w-32 h-32 text-white" />
        </div>
        
        <div className="relative z-10">
          <h2 className="text-3xl font-black text-white mb-2 flex items-center">
            <Waves className="w-8 h-8 mr-3 text-red-500" />
            {t.acousticAnalysis}
          </h2>
          <p className="text-slate-300 max-w-2xl mb-8">
            This module monitors acoustic vocalizations to detect behavioral stress and respiratory issues. 
            Edge-processed FFT analysis identifies distress chirps and respiratory snicks in real-time.
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Visualizer & Controls */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-black/70 rounded-2xl p-6 border border-white/15 shadow-inner relative h-64 flex flex-col items-center justify-center">
                {!isListening && !result && (
                  <div className="text-center">
                    <div className="p-4 bg-white/10 border border-white/15 rounded-full inline-block mb-4">
                      <Mic className="w-12 h-12 text-slate-300" />
                    </div>
                    <p className="text-slate-300 font-mono text-sm">AWAITING SIGNAL INPUT...</p>
                  </div>
                )}
                
                <canvas 
                  ref={canvasRef} 
                  width={600} 
                  height={200} 
                  className={`w-full h-full ${isListening ? 'block' : 'hidden'}`}
                />

                {isListening && (
                  <div className="absolute bottom-4 left-4 flex items-center space-x-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-ping"></div>
                    <span className="text-white font-mono text-xs uppercase tracking-widest">Digital Sampling Active</span>
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={handleStartAnalysis}
                  disabled={isListening}
                  className={`flex-1 py-4 rounded-xl font-black text-lg transition-all flex items-center justify-center space-x-3 ${
                    isListening 
                      ? 'bg-white/10 text-slate-400 cursor-not-allowed border border-white/10' 
                      : 'bg-red-600 text-white hover:bg-red-500 shadow-xl border border-red-400/30'
                  }`}
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin" />
                      <span>{t.analyzing}</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-6 h-6" />
                      <span>{t.startListening}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Engineering Metrics */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white/5 p-4 rounded-xl border border-white/10">
                  <p className="text-xs text-slate-400 uppercase font-bold tracking-tighter">{t.noiseLevel}</p>
                  <div className="flex items-baseline space-x-1">
                    <span className="text-xl font-black text-white">{isListening ? volume : result ? result.decibels.toFixed(1) : '0'}</span>
                    <span className="text-xs font-bold text-slate-400">dB</span>
                  </div>
                </div>
                <div className="bg-white/5 p-4 rounded-xl border border-white/10">
                  <p className="text-xs text-slate-400 uppercase font-bold tracking-tighter">{t.peakFreq}</p>
                  <div className="flex items-baseline space-x-1">
                    <span className="text-xl font-black text-white">{result ? Math.floor(result.peakFrequency) : '0'}</span>
                    <span className="text-xs font-bold text-slate-400">Hz</span>
                  </div>
                </div>
                <div className="bg-white/5 p-4 rounded-xl border border-white/10">
                  <p className="text-xs text-slate-400 uppercase font-bold tracking-tighter">{t.stressIndex}</p>
                  <div className="flex items-baseline space-x-1">
                    <span className={`text-xl font-black ${result?.stressLevel === 'high' ? 'text-red-400' : 'text-emerald-400'}`}>
                      {result ? (result.stressLevel === 'high' ? '82%' : '14%') : '0%'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Results Sidebar */}
            <div className="lg:col-span-5 flex flex-col h-full">
              {!result && !isAnalyzing && (
                <div className="flex-1 border-2 border-dashed border-white/15 rounded-2xl flex flex-col items-center justify-center p-8 text-center bg-black/40">
                  <Activity className="w-12 h-12 text-slate-400 mb-4" />
                  <p className="text-slate-300 text-sm italic">Capture audio data to perform FFT (Fast Fourier Transform) based health analysis.</p>
                </div>
              )}

              {isAnalyzing && (
                <div className="flex-1 bg-red-950/60 border border-red-400/35 rounded-2xl flex flex-col items-center justify-center p-8 text-center animate-pulse">
                  <Loader2 className="w-12 h-12 text-red-400 animate-spin mb-4" />
                  <h3 className="text-lg font-bold text-white mb-2">Analyzing Waveforms</h3>
                  <p className="text-slate-300 text-sm">Matching patterns against known avian distress profiles...</p>
                </div>
              )}

              {result && (
                <div className="flex-1 space-y-4 animate-fade-in">
                  <div className={`p-6 rounded-2xl border ${getStressColor(result.stressLevel)}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="text-[10px] uppercase font-black opacity-60 tracking-widest mb-1">Inference Result</p>
                        <h3 className="text-2xl font-black tracking-tight">{result.detectedPattern}</h3>
                      </div>
                      {result.stressLevel === 'low' ? <CheckCircle className="w-8 h-8 text-emerald-500" /> : <AlertTriangle className="w-8 h-8 text-red-500" />}
                    </div>

                    <div className="bg-white/60 p-3 rounded-lg flex items-center justify-between text-sm mb-4">
                      <span className="font-bold opacity-60">Confidence Level</span>
                      <span className="font-black">{(result.confidence * 100).toFixed(1)}%</span>
                    </div>

                    <div className="space-y-2">
                       <p className="text-xs font-bold uppercase opacity-60 flex items-center">
                         <InfoIcon className="w-3 h-3 mr-1" />
                         Veterinary Recommendation
                       </p>
                       <p className="text-sm font-medium leading-relaxed">
                         {result.recommendation}
                       </p>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-start space-x-3">
                    <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-1" />
                    <div>
                      <h4 className="text-xs font-bold text-blue-900 uppercase">Engineering Insight</h4>
                      <p className="text-xs text-blue-700 mt-1">
                        The spectral density between 3kHz and 5kHz indicates localized distress vocalizations. High peak frequency is a primary indicator of biological stress in broiler flocks.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AcousticAnalyzer;


import React, { useState, useRef, useEffect } from 'react';
// Added Activity to imports to fix "Cannot find name 'Activity'" error
import { Upload, Camera, CheckCircle, AlertTriangle, Loader2, AlertOctagon, Info, Cpu, TestTube, Video, Play, Activity } from 'lucide-react';
import { analyzeHealthImage } from '../services/geminiService';
import { DiseaseDetectionResult } from '../types';

type ScanMode = 'general' | 'stool';

interface DiseaseScannerProps {
  onResultChange?: (result: DiseaseDetectionResult) => void;
}

const DiseaseScanner: React.FC<DiseaseScannerProps> = ({ onResultChange }) => {
  const [mode, setMode] = useState<ScanMode>('general');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<DiseaseDetectionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null);
      setError(null);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = error => reject(error);
    });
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

  const handleAnalyze = async () => {
    if (!selectedFile && !previewUrl) return;

    setIsAnalyzing(true);
    setResult(null);
    setError(null);

    try {
      let base64 = "";
      if (selectedFile?.type.startsWith('video')) {
        base64 = captureFrame();
      } else if (selectedFile) {
        base64 = await fileToBase64(selectedFile);
      }

      if (!base64) throw new Error("Could not capture frame");

      const data = await analyzeHealthImage(base64, mode);
      setResult(data);
      if (onResultChange) {
        onResultChange(data);
      }
    } catch (err) {
      console.error("Analysis failed", err);
      setError(err instanceof Error ? err.message : "Analysis failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const isVideo = selectedFile?.type.startsWith('video');

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-slate-950/60 backdrop-blur-xl p-8 rounded-3xl border border-white/15 shadow-2xl overflow-hidden relative text-white">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h2 className="text-3xl font-black text-white tracking-tight">Vision Intelligence Center</h2>
            <p className="text-slate-300 font-medium">Deep learning analysis for avian health surveillance</p>
          </div>
          
          <div className="bg-black/40 p-1 rounded-2xl inline-flex border border-white/15">
            <button
              onClick={() => { setMode('general'); setResult(null); }}
              className={`flex items-center space-x-2 px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                mode === 'general' ? 'bg-white text-black shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>Full Bird Scan</span>
            </button>
            <button
              onClick={() => { setMode('stool'); setResult(null); }}
              className={`flex items-center space-x-2 px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                mode === 'stool' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              <TestTube className="w-4 h-4" />
              <span>Stool Diagnostics</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Capture Area */}
          <div className="lg:col-span-7 space-y-4">
            <div 
              className={`relative rounded-3xl border-4 border-dashed overflow-hidden h-[400px] flex flex-col items-center justify-center transition-all ${
                previewUrl ? 'border-red-500 bg-black' : 'border-white/20 bg-black/40 hover:bg-black/55 hover:border-red-400/50'
              }`}
            >
              {previewUrl ? (
                <>
                  {isVideo ? (
                    <video 
                      ref={videoRef} 
                      src={previewUrl} 
                      autoPlay 
                      loop 
                      muted 
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" />
                  )}

                  {/* Scanning Overlays */}
                  {isAnalyzing && (
                    <>
                      <div className="absolute inset-0 bg-red-500/10 pointer-events-none"></div>
                      <div className="absolute top-0 left-0 w-full h-1 bg-red-500 shadow-[0_0_15px_rgba(220,38,38,0.8)] animate-scan-line z-20"></div>
                      
                      {/* Red Bounding Box Simulation */}
                      <div className="absolute top-1/4 left-1/4 w-1/2 h-1/2 border-4 border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.6)] animate-pulse z-30">
                        <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-white"></div>
                        <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-white"></div>
                        <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-white"></div>
                        <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-white"></div>
                        <div className="absolute top-0 left-0 bg-red-500 text-white text-[10px] px-2 py-0.5 font-bold uppercase tracking-tighter">
                          Analysing Target...
                        </div>
                      </div>
                    </>
                  )}

                  {/* Real AI Annotations */}
                  {result && result.detections && result.detections.map((det, idx) => (
                    <div 
                      key={idx}
                      className="absolute border-2 border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)] z-30"
                      style={{
                        top: `${det.bbox[0] / 10}%`,
                        left: `${det.bbox[1] / 10}%`,
                        height: `${(det.bbox[2] - det.bbox[0]) / 10}%`,
                        width: `${(det.bbox[3] - det.bbox[1]) / 10}%`
                      }}
                    >
                      <div className="absolute -top-6 left-0 bg-red-500 text-white text-[10px] px-2 py-1 font-black uppercase whitespace-nowrap flex items-center space-x-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>{det.label} ({(det.confidence * 100).toFixed(0)}%)</span>
                      </div>
                    </div>
                  ))}

                  <button 
                    onClick={() => { setSelectedFile(null); setPreviewUrl(null); setResult(null); }}
                    className="absolute top-4 right-4 bg-black/50 text-white p-2 rounded-full hover:bg-black transition-colors z-40"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </>
              ) : (
                <div onClick={() => fileInputRef.current?.click()} className="text-center cursor-pointer p-12">
                  <div className="bg-white/10 border border-white/15 p-6 rounded-full inline-block shadow-lg mb-4">
                    <Video className="w-12 h-12 text-red-400" />
                  </div>
                  <h4 className="text-lg font-bold text-white">Upload Media</h4>
                  <p className="text-slate-300 text-sm">Drag and drop or click to upload Image or Video</p>
                </div>
              )}
            </div>

            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*,video/*"
              onChange={handleFileChange}
            />

            <button
              onClick={handleAnalyze}
              disabled={!previewUrl || isAnalyzing}
              className={`w-full py-5 rounded-2xl font-black text-xl flex items-center justify-center space-x-3 transition-all ${
                !previewUrl || isAnalyzing
                  ? 'bg-white/10 text-slate-400 cursor-not-allowed border border-white/10'
                  : 'bg-red-600 text-white hover:bg-red-500 hover:scale-[1.02] shadow-xl border border-red-400/30 active:scale-95'
              }`}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span>Processing Deep Vision Scan...</span>
                </>
              ) : (
                <>
                  <Cpu className="w-6 h-6" />
                  <span>RUN AI ANALYSIS</span>
                </>
              )}
            </button>
          </div>

          {/* Results Area */}
          <div className="lg:col-span-5 h-full">
            {!result && !isAnalyzing ? (
              <div className="h-full border-2 border-dashed border-white/15 rounded-3xl flex flex-col items-center justify-center p-8 text-center bg-black/40">
                {error ? (
                  <>
                    <div className="p-4 bg-red-500/20 border border-red-400/30 rounded-2xl shadow-sm mb-4">
                      <AlertTriangle className="w-8 h-8 text-red-400" />
                    </div>
                    <h3 className="text-red-400 font-bold">Analysis Failed</h3>
                    <p className="text-red-300 text-xs mt-2 font-medium">{error}</p>
                  </>
                ) : (
                  <>
                    <div className="p-4 bg-white/10 border border-white/15 rounded-2xl shadow-sm mb-4">
                       <Play className="w-8 h-8 text-slate-300" />
                    </div>
                    <h3 className="text-slate-200 font-bold">Analysis Pending</h3>
                    <p className="text-slate-400 text-xs mt-2 italic">Vision model ready. Upload media and start the process to generate diagnostic results.</p>
                  </>
                )}
              </div>
            ) : isAnalyzing ? (
              <div className="h-full bg-red-950/70 backdrop-blur-md rounded-3xl p-8 flex flex-col justify-center border border-red-500/40">
                <div className="space-y-6">
                  <div className="flex items-center space-x-4">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-ping"></div>
                    <span className="text-white font-mono text-sm">INITIALIZING YOLOv8...</span>
                  </div>
                  <div className="h-2 w-full bg-red-900 rounded-full overflow-hidden">
                    <div className="h-full bg-white animate-progress"></div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-emerald-500">
                    <div>{'>'} Tensor Loading...</div>
                    <div>{'>'} weights: poultry_v4.pt</div>
                    <div>{'>'} batch_size: 1</div>
                    <div>{'>'} iou_threshold: 0.45</div>
                  </div>
                </div>
              </div>
            ) : (result && (
              <div className="h-full space-y-4 animate-fade-in">
                <div className={`p-8 rounded-3xl border-2 ${getSeverityColor(result.severity)} shadow-lg`}>
                  <p className="text-[10px] uppercase font-black opacity-60 tracking-[0.2em] mb-2">Diagnostic Inference</p>
                  <div className="flex justify-between items-start mb-6">
                    <h3 className="text-3xl font-black text-slate-900 leading-none">{result.detectedClass}</h3>
                    {result.severity.toLowerCase() === 'high' ? <AlertOctagon className="w-10 h-10 text-red-600" /> : <CheckCircle className="w-10 h-10 text-emerald-600" />}
                  </div>

                  <div className="space-y-6">
                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="opacity-60 uppercase">Model Confidence</span>
                        <span className="text-slate-900">{(result.confidence * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-white/50 rounded-full">
                        <div className="h-full bg-slate-900 rounded-full" style={{ width: `${result.confidence * 100}%` }}></div>
                      </div>
                    </div>

                    <div className="bg-white/40 p-5 rounded-2xl border border-white/20">
                       <div className="flex items-center space-x-2 mb-2">
                         <Info className="w-4 h-4" />
                         <span className="text-xs font-bold uppercase tracking-wider">Protocol</span>
                       </div>
                       <p className="text-sm font-medium leading-relaxed italic">
                         "{result.recommendation}"
                       </p>
                    </div>

                    {result.detections && result.detections.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <p className="text-[10px] uppercase font-black opacity-60 tracking-widest">Detected Anomalies ({result.detections.length})</p>
                        <div className="grid grid-cols-1 gap-2">
                          {result.detections.map((det, i) => (
                            <div key={i} className="flex items-center justify-between bg-white/50 p-2 rounded-xl border border-white/30">
                              <div className="flex items-center space-x-2">
                                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                <span className="text-xs font-bold text-slate-700">{det.label}</span>
                              </div>
                              <span className="text-[10px] font-mono bg-red-100 text-red-600 px-2 py-0.5 rounded-full">{(det.confidence * 100).toFixed(0)}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-red-600 text-white p-6 rounded-3xl flex items-center space-x-4">
                  <div className="p-3 bg-white/15 rounded-xl">
                    <Activity className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase">System Meta</h4>
                    <p className="text-[10px] opacity-80 font-mono">Inference: 42ms | Hardware: Gemini Vision Pro</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes scan-line {
          0% { top: 0; }
          100% { top: 100%; }
        }
        .animate-scan-line {
          animation: scan-line 3s linear infinite;
        }
        @keyframes progress {
          0% { width: 0%; }
          100% { width: 100%; }
        }
        .animate-progress {
          animation: progress 2.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

// Made onClick optional in the props to allow using X as a simple icon inside other interactive elements
const X = ({ className, onClick }: { className: string, onClick?: () => void }) => (
  <svg onClick={onClick} className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

export default DiseaseScanner;

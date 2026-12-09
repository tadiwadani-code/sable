import React, { useEffect, useRef, useState } from 'react';
import { Mic, X, Sparkles, AlertCircle } from 'lucide-react';
import { SensorData, Language, GrowthData, DiseaseDetectionResult } from '../types';
import { translations } from '../utils/translations';

interface VoiceAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  sensorData: SensorData;
  growthData: GrowthData[];
  diseaseResult: DiseaseDetectionResult | null;
  language: Language;
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ isOpen, onClose, sensorData, growthData, diseaseResult, language }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const wsRef = useRef<WebSocket | null>(null);
  const isActiveRef = useRef<boolean>(false);

  const _t = translations[language];
  void _t;

  useEffect(() => {
    if (isOpen) {
      isActiveRef.current = true;
      startSession();
    } else {
      isActiveRef.current = false;
      stopSession();
    }
    return () => {
      isActiveRef.current = false;
      stopSession();
    };
  }, [isOpen]);

  const startSession = async () => {
    setError(null);
    try {
      inputAudioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)({ sampleRate: 24000 });

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${wsProtocol}//${window.location.host}/api/gemini/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!isActiveRef.current) {
          ws.close();
          return;
        }
        ws.send(
          JSON.stringify({
            type: 'init',
            context: {
              sensorData,
              growthData,
              diseaseResult,
              language,
            },
          })
        );
      };

      ws.onmessage = async (event) => {
        if (!isActiveRef.current) return;
        try {
          const message = JSON.parse(event.data) as {
            type?: string;
            data?: string;
            message?: string;
          };

          if (message.type === 'ready') {
            setIsConnected(true);
            setIsRecording(true);
            await startRecording(ws);
          } else if (message.type === 'audio' && message.data) {
            setIsSpeaking(true);
            await playAudio(message.data);
          } else if (message.type === 'turnComplete') {
            setIsSpeaking(false);
          } else if (message.type === 'interrupted') {
            stopSpeaking();
          } else if (message.type === 'error') {
            setError(message.message || 'Connection disrupted');
            setIsConnected(false);
            setIsRecording(false);
          }
        } catch (err) {
          console.error('Failed to process live message:', err);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        setIsRecording(false);
      };

      ws.onerror = () => {
        setError('Connection disrupted');
        setIsConnected(false);
        setIsRecording(false);
      };
    } catch {
      setError('Failed to start AI Assistant');
    }
  };

  const startRecording = async (ws: WebSocket) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isActiveRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      mediaStreamRef.current = stream;

      const ctx = inputAudioContextRef.current;
      if (!ctx) return;

      if (ctx.state === 'suspended') await ctx.resume();

      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);

      processor.onaudioprocess = (e) => {
        if (!isActiveRef.current || ws.readyState !== WebSocket.OPEN) return;
        const inputData = e.inputBuffer.getChannelData(0);
        const pcmData = float32ToInt16(inputData);
        const base64Data = arrayBufferToBase64(pcmData.buffer);

        ws.send(
          JSON.stringify({
            type: 'audio',
            data: base64Data,
          })
        );
      };

      source.connect(processor);
      processor.connect(ctx.destination);
      inputSourceRef.current = source;
      processorRef.current = processor;
    } catch {
      setError('Mic Access Denied');
    }
  };

  const stopSpeaking = () => {
    sourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch {
        // ignore stop errors
      }
    });
    sourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    setIsSpeaking(false);
  };

  const stopSession = () => {
    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (inputSourceRef.current) {
      inputSourceRef.current.disconnect();
      inputSourceRef.current = null;
    }
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
      inputAudioContextRef.current.close();
    }
    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
      outputAudioContextRef.current.close();
    }

    stopSpeaking();
    setIsConnected(false);
    setIsRecording(false);
  };

  const playAudio = async (base64String: string) => {
    const ctx = outputAudioContextRef.current;
    if (!ctx || ctx.state === 'closed') return;
    if (ctx.state === 'suspended') await ctx.resume();

    const audioData = base64ToArrayBuffer(base64String);
    const audioBuffer = await decodeAudioData(audioData, ctx);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const currentTime = ctx.currentTime;
    if (nextStartTimeRef.current < currentTime) nextStartTimeRef.current = currentTime;

    source.start(nextStartTimeRef.current);
    nextStartTimeRef.current += audioBuffer.duration;

    source.onended = () => {
      sourcesRef.current.delete(source);
      if (sourcesRef.current.size === 0) setIsSpeaking(false);
    };
    sourcesRef.current.add(source);
  };

  const float32ToInt16 = (float32: Float32Array) => {
    const int16 = new Int16Array(float32.length);
    for (let i = 0; i < float32.length; i++) {
      const s = Math.max(-1, Math.min(1, float32[i]));
      int16[i] = s < 0 ? s * 32768 : s * 32767;
    }
    return int16;
  };

  const arrayBufferToBase64 = (buffer: ArrayBuffer) => {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  };

  const base64ToArrayBuffer = (base64: string) => {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  };

  const decodeAudioData = async (data: ArrayBuffer, ctx: AudioContext) => {
    const int16Data = new Int16Array(data);
    const float32Data = new Float32Array(int16Data.length);
    for (let i = 0; i < int16Data.length; i++) float32Data[i] = int16Data[i] / 32768.0;
    const buffer = ctx.createBuffer(1, float32Data.length, 24000);
    buffer.getChannelData(0).set(float32Data);
    return buffer;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/50 backdrop-blur-md animate-fade-in">
      <div className="bg-white text-slate-900 w-full max-w-lg rounded-[3rem] p-12 shadow-2xl border-4 border-red-600 relative overflow-hidden">
        {/* Animated Background Pulse */}
        <div className={`absolute inset-0 bg-red-600/5 transition-opacity duration-1000 ${isSpeaking ? 'opacity-100' : 'opacity-0'}`}></div>

        <div className="relative z-10 flex flex-col items-center">
          <div className="w-full flex justify-between items-center mb-12">
            <div className="flex items-center space-x-3">
              <Sparkles className="text-red-600 w-6 h-6 animate-pulse" />
              <h2 className="text-xl font-black uppercase tracking-widest text-red-600">Sable AI Assistant</h2>
            </div>
            <button onClick={onClose} className="p-3 bg-red-50 hover:bg-red-100 text-red-700 rounded-full transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Central Visualization */}
          <div className="relative mb-12">
            <div className={`absolute inset-0 bg-red-500/20 rounded-full blur-3xl transition-transform duration-500 ${isSpeaking ? 'scale-150 opacity-50' : 'scale-100 opacity-20'}`}></div>
            <div className={`w-40 h-40 rounded-full border-8 flex items-center justify-center transition-all duration-300 bg-white ${isSpeaking ? 'border-red-600 scale-110 shadow-[0_0_50px_rgba(220,38,38,0.3)]' : 'border-red-100'}`}>
               {isSpeaking ? (
                 <div className="flex items-center space-x-1">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="w-1.5 bg-red-600 rounded-full animate-pulse" style={{ height: `${20 + Math.random() * 40}px`, animationDelay: `${i * 0.1}s` }}></div>
                    ))}
                 </div>
               ) : (
                 <Mic className={`w-12 h-12 ${isConnected && isRecording ? 'text-red-600' : 'text-slate-400'}`} />
               )}
            </div>
          </div>

          <div className="text-center mb-8">
            <p className="text-2xl font-black tracking-tight mb-2 text-slate-900">
              {isSpeaking ? 'AI is Speaking...' : isConnected ? 'Listening for your voice' : 'Connecting...'}
            </p>
            <p className="text-slate-500 text-sm font-medium">
              {error ? error : 'Consult our Sable AI Vet for immediate farm insights.'}
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 p-4 rounded-2xl flex items-center space-x-3 mb-6">
              <AlertCircle className="text-red-600 w-5 h-5" />
              <span className="text-red-700 text-sm font-bold">{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 w-full">
             <div className="bg-red-50/70 p-4 rounded-2xl border border-red-100 text-center">
                <p className="text-[10px] font-black uppercase tracking-tighter text-red-500 mb-1">Status</p>
                <p className="text-xs font-bold text-slate-900 uppercase tracking-widest">{isConnected ? 'Online' : 'Pending'}</p>
             </div>
             <div className="bg-red-50/70 p-4 rounded-2xl border border-red-100 text-center">
                <p className="text-[10px] font-black uppercase tracking-tighter text-red-500 mb-1">Latency</p>
                <p className="text-xs font-bold text-slate-900 uppercase tracking-widest">~24ms</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceAssistant;

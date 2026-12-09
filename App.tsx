
import React, { useState, useEffect } from 'react';
import { ViewState, SensorData, GrowthData, Alert, Language, DiseaseDetectionResult, DoorEvent, NodeStatus } from './types';
import Sidebar from './components/Sidebar';
import SensorCard from './components/SensorCard';
import AnalysisView from './components/AnalysisView';
import DiseaseScanner from './components/DiseaseScanner';
import AcousticAnalyzer from './components/AcousticAnalyzer';
import VoiceAssistant from './components/VoiceAssistant';
import DoorHistory from './components/DoorHistory';
import NetworkHub from './components/NetworkHub';
import TemperatureCalibrationCard from './components/TemperatureCalibrationCard';
import LightingTimerModal from './components/LightingTimerModal';
import SettingsView from './components/SettingsView';
import ProfitCalculator from './components/ProfitCalculator';
import InventoryView from './components/InventoryView';
import BackgroundSlideshow from './components/BackgroundSlideshow';
import { translations } from './utils/translations';
import { getHistoricalSensorData, getGrowthData, getActiveAlerts, getHistoricalDiseaseData } from './services/mockDataService';
import { listenToSensors, toggleActuator } from './services/firebase';
import { analyzeFarmStatus } from './services/geminiService';
import { generateWeeklyReport } from './services/reportService';
import { sendToWhatsAppAPI } from './services/whatsappService';
import { Thermometer, Droplets, Wind, AlertCircle, Sparkles, FileText, Sun, Lightbulb, DoorOpen, X, Mic, Cylinder, Utensils, Wifi, WifiOff, Loader2, ShieldCheck, Monitor, MessageSquare, Phone, Send, Info, Headset, FileCheck, RefreshCw, Share2, Timer, Clock, Plus } from 'lucide-react';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.DASHBOARD);
  const [currentLang, setCurrentLang] = useState<Language>('en');
  const [currentSensorData, setCurrentSensorData] = useState<SensorData | null>(null);
  const [isRealTime, setIsRealTime] = useState(false);
  const [history, setHistory] = useState<SensorData[]>([]);
  const [growthData, setGrowthData] = useState<GrowthData[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [diseaseHistory, setDiseaseHistory] = useState<DiseaseDetectionResult[]>([]);
  const [doorLogs, setDoorLogs] = useState<DoorEvent[]>([]);
  const [loadingAi, setLoadingAi] = useState(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);
  const [isDoorOpen, setIsDoorOpen] = useState(false);
  const [areLightsOn, setAreLightsOn] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Temperature Calibration & Setpoint States
  const [targetTemperature, setTargetTemperature] = useState<number>(26.0);
  const [tempCalibrationOffset, setTempCalibrationOffset] = useState<number>(0.0);

  // Lighting Automation & Timer States
  const [isLightingModalOpen, setIsLightingModalOpen] = useState(false);
  const [lightingRemainingSeconds, setLightingRemainingSeconds] = useState<number | null>(null);
  const [isLightingTimerRunning, setIsLightingTimerRunning] = useState(false);
  const [lightingTotalSeconds, setLightingTotalSeconds] = useState<number>(3600);

  // ESP-NOW Multi-Node States
  const [nodes, setNodes] = useState<NodeStatus[]>([
    { id: 'gw-1', name: 'Gateway', mac: 'BC:24:11:09:A4:12', status: 'ONLINE', lastSeen: Date.now(), rssi: -35, type: 'GATEWAY' },
    { id: 'node-1', name: 'Sensor A', mac: '48:3F:DA:11:5C:98', status: 'ONLINE', lastSeen: Date.now(), rssi: -48, type: 'SENSOR_NODE' }
  ]);

  // WhatsApp States
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [isSendingWhatsapp, setIsSendingWhatsapp] = useState(false);
  const [whatsappSuccess, setWhatsappSuccess] = useState(false);

  const t = translations[currentLang];

  useEffect(() => {
    const historicalData = getHistoricalSensorData();
    setHistory(historicalData);
    setGrowthData(getGrowthData());
    setAlerts(getActiveAlerts());
    setDiseaseHistory(getHistoricalDiseaseData());

    const unsubscribe = listenToSensors((realData) => {
      setIsRealTime(true);
      setCurrentSensorData(realData);
      setHistory(prev => [...prev, realData].slice(-24));
    });

    const timeout = setTimeout(() => {
      if (!isRealTime) {
        const initialMock = historicalData[historicalData.length - 1];
        setCurrentSensorData(initialMock);
        const mockInterval = setInterval(() => {
          setCurrentSensorData(prev => {
            if (!prev) return initialMock;
            return {
              ...prev,
              timestamp: Date.now(),
              temperature: parseFloat((prev.temperature + (Math.random() * 0.4 - 0.2)).toFixed(1)),
              humidity: parseFloat((prev.humidity + (Math.random() * 0.6 - 0.3)).toFixed(1)),
              co2: Math.floor(prev.co2 + (Math.random() * 10 - 5)),
              foodLevel: Math.max(0, prev.foodLevel - 0.05),
              waterLevel: Math.max(0, prev.waterLevel - 0.08)
            };
          });
        }, 3000);
        return () => clearInterval(mockInterval);
      }
    }, 3000);

    return () => {
      unsubscribe();
      clearTimeout(timeout);
    };
  }, [isRealTime, refreshKey]);

  // Lighting Timer Countdown Effect
  useEffect(() => {
    let interval: any = null;
    if (isLightingTimerRunning && lightingRemainingSeconds !== null && lightingRemainingSeconds > 0) {
      interval = setInterval(() => {
        setLightingRemainingSeconds((prev) => {
          if (prev === null || prev <= 1) {
            setAreLightsOn(false);
            toggleActuator('lights', false);
            setIsLightingTimerRunning(false);
            setAlerts((currAlerts) => [
              {
                id: Math.random().toString(36).substring(7),
                type: 'info',
                message: 'Lighting timer completed. Brooder and coop lights turned off automatically.',
                timestamp: Date.now(),
              },
              ...currAlerts,
            ]);
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isLightingTimerRunning, lightingRemainingSeconds]);

  const handleStartLightingTimer = (durationMinutes: number) => {
    const totalSecs = durationMinutes * 60;
    setLightingTotalSeconds(totalSecs);
    setLightingRemainingSeconds(totalSecs);
    setIsLightingTimerRunning(true);
    setAreLightsOn(true);
    toggleActuator('lights', true);
    setAlerts((prev) => [
      {
        id: Math.random().toString(36).substring(7),
        type: 'info',
        message: `Lighting timer engaged for ${durationMinutes >= 60 ? `${(durationMinutes / 60).toFixed(1)} hrs` : `${durationMinutes} mins`}. Lights turned on.`,
        timestamp: Date.now(),
      },
      ...prev,
    ]);
  };

  const handleCancelLightingTimer = () => {
    setIsLightingTimerRunning(false);
    setLightingRemainingSeconds(null);
  };

  const handleExtendLightingTimer = (extraMinutes: number) => {
    const addSecs = extraMinutes * 60;
    setLightingRemainingSeconds((prev) => (prev !== null ? prev + addSecs : addSecs));
    setLightingTotalSeconds((prev) => prev + addSecs);
  };

  const formatTimerDisplay = (seconds: number | null) => {
    if (seconds === null) return '';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) {
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleBatchProfitStatus = React.useCallback((summary: {
    batchName: string;
    netProfit: number;
    currency: 'USD' | 'GBP' | 'KES' | 'EUR';
    isLoss: boolean;
  }) => {
    setAlerts((prev) => {
      const filtered = prev.filter((a) => !a.id.startsWith('profit-alert-'));
      if (!summary.isLoss) {
        return filtered;
      }
      const symbolMap = { USD: '$', GBP: '£', KES: 'KSh ', EUR: '€' };
      const symbol = symbolMap[summary.currency];
      return [
        {
          id: 'profit-alert-loss',
          type: 'critical',
          message: `Profit Alert: ${summary.batchName} is currently making a loss of -${symbol}${Math.abs(summary.netProfit).toFixed(2)}. Review feed & medication costs in Profit Calculator.`,
          timestamp: Date.now(),
        },
        ...filtered,
      ];
    });
  }, []);

  const handleRefresh = () => {
    setCurrentSensorData(null);
    setRefreshKey(prev => prev + 1);
  };

  const handleSendWhatsApp = async () => {
    if (!whatsappPhone || !currentSensorData) return;
    setIsSendingWhatsapp(true);
    
    try {
      const success = await sendToWhatsAppAPI(whatsappPhone, currentSensorData, growthData, diseaseHistory);
      if (success) {
        setWhatsappSuccess(true);
        setTimeout(() => {
          setIsWhatsAppModalOpen(false);
          setWhatsappSuccess(false);
        }, 2500);
      }
    } catch (err) {
      alert("Sharing process interrupted.");
    } finally {
      setIsSendingWhatsapp(false);
    }
  };

  const renderContent = () => {
    if (!currentSensorData) {
      return (
        <div className="flex flex-col items-center justify-center h-[70vh] space-y-6">
          <div className="relative p-6 rounded-3xl bg-black/50 backdrop-blur-xl border border-white/15 shadow-2xl">
            <Loader2 className="animate-spin text-red-500 w-16 h-16" />
          </div>
          <div className="text-center bg-black/50 backdrop-blur-xl px-8 py-5 rounded-3xl border border-white/15 shadow-2xl">
            <h2 className="text-2xl font-black text-white tracking-tighter uppercase">Initializing Multi-Node Bridge</h2>
            <p className="text-slate-300 font-mono text-xs mt-2 uppercase tracking-widest">Searching for ESP-NOW mesh nodes...</p>
          </div>
        </div>
      );
    }

    switch (currentView) {
      case ViewState.DASHBOARD:
        return (
          <div className="space-y-6 animate-fade-in relative">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 bg-black/50 backdrop-blur-xl px-6 py-5 rounded-3xl border border-white/15 shadow-2xl">
              <div>
                <h2 className="text-3xl md:text-4xl font-black text-white tracking-tighter uppercase leading-none">
                  <span className="text-red-500">Sable</span> Poultry Farm Management System
                </h2>
                <div className="flex items-center space-x-2 mt-3">
                  <span className={`flex items-center space-x-1 text-[10px] font-black px-3 py-1 rounded-full border tracking-widest ${isRealTime ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30' : 'bg-white/10 text-slate-200 border-white/15'}`}>
                    {isRealTime ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                    <span>{isRealTime ? 'LIVE HARDWARE SIGNAL' : 'SIMULATION MODE ACTIVE'}</span>
                  </span>
                  <button 
                    onClick={() => setCurrentView(ViewState.NETWORK)}
                    className="flex items-center space-x-1 text-[10px] font-black px-3 py-1 rounded-full border tracking-widest bg-red-500/20 text-red-200 border-red-400/30 hover:bg-red-500/30 transition-colors">
                    <Share2 className="w-3 h-3" />
                    <span>ESP-NOW LINK: 100%</span>
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                 <button 
                  onClick={handleRefresh}
                  className="bg-white/10 backdrop-blur-md text-white px-4 py-3 rounded-2xl font-black flex items-center justify-center shadow-lg hover:bg-white/20 transition-all border border-white/15"
                  title="Reload System"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setIsVoiceAssistantOpen(true)}
                  className="bg-red-600/90 hover:bg-red-600 text-white px-6 py-3 rounded-2xl font-black flex items-center space-x-2 shadow-lg shadow-red-600/30 border border-red-400/30 hover:scale-105 active:scale-95 transition-all">
                  <Headset className="w-4 h-4" /><span>Talk to AI</span>
                </button>
                <button 
                  onClick={() => setIsWhatsAppModalOpen(true)}
                  className="bg-[#25D366]/90 hover:bg-[#25D366] text-white px-6 py-3 rounded-2xl font-black flex items-center space-x-2 shadow-xl border border-emerald-300/30 hover:scale-105 active:scale-95 transition-all">
                  <MessageSquare className="w-4 h-4" /><span>{t.sendToWhatsapp}</span>
                </button>
              </div>
            </div>

            {/* Calibrated Sensor Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <SensorCard 
                title={t.temperature} 
                value={`${(currentSensorData.temperature + tempCalibrationOffset).toFixed(1)}°C`} 
                unit="DHT11 Calibrated" 
                icon={Thermometer} 
                status={Math.abs((currentSensorData.temperature + tempCalibrationOffset) - targetTemperature) > 3.0 ? 'warning' : 'normal'} 
                subtext={`Target: ${targetTemperature.toFixed(1)}°C (${tempCalibrationOffset >= 0 ? '+' : ''}${tempCalibrationOffset.toFixed(1)}°C offset)`} 
              />
              <SensorCard title={t.humidity} value={`${currentSensorData.humidity.toFixed(1)}%`} unit="DHT11" icon={Droplets} status={currentSensorData.humidity > 75 ? 'warning' : 'normal'} subtext={`${t.optimalRange}: 50-70%`} />
              <SensorCard title={t.co2Level} value={`${currentSensorData.co2}`} unit="ppm" icon={Wind} status={currentSensorData.co2 > 800 ? 'warning' : 'normal'} subtext="MQ2 Node" />
              <SensorCard title={t.lightIntensity} value={`${currentSensorData.lightIntensity}`} unit="Lux" icon={Sun} status={'normal'} subtext="LDR Sensor" />
              <SensorCard title={t.foodLevel} value={`${currentSensorData.foodLevel.toFixed(0)}%`} unit="" icon={Utensils} status={currentSensorData.foodLevel < 20 ? 'critical' : 'normal'} subtext={t.ultrasonicSensor} />
              <SensorCard title={t.waterLevel} value={`${currentSensorData.waterLevel.toFixed(0)}%`} unit="" icon={Cylinder} status={currentSensorData.waterLevel < 20 ? 'critical' : 'normal'} subtext={t.ultrasonicSensor} />
            </div>

            {/* Actuators & Alerts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-slate-950/60 backdrop-blur-xl rounded-3xl border border-white/15 shadow-2xl p-8 text-white">
                 <div className="flex justify-between items-center mb-6">
                   <h3 className="text-xl font-black text-white flex items-center tracking-tight">
                     <Monitor className="w-5 h-5 mr-2 text-red-500" />
                     {t.actuatorStatus}
                   </h3>
                   <span className="text-[10px] font-black uppercase tracking-wider text-red-200 bg-red-500/20 px-3 py-1 rounded-full border border-red-400/30">
                     Relay Controller Active
                   </span>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Lighting Control & Timer Card */}
                    <div className={`p-6 rounded-2xl border transition-all flex flex-col justify-between ${areLightsOn ? 'bg-red-950/50 border-red-500/40 shadow-lg shadow-red-900/20' : 'bg-white/5 border-white/10'}`}>
                       <div>
                         <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-3">
                              <button
                                onClick={() => {
                                  const nextState = !areLightsOn;
                                  setAreLightsOn(nextState);
                                  toggleActuator('lights', nextState);
                                  if (!nextState && isLightingTimerRunning) {
                                    handleCancelLightingTimer();
                                  }
                                }}
                                className={`p-3 rounded-2xl transition-all ${areLightsOn ? 'bg-red-600 text-white shadow-md shadow-red-600/30' : 'bg-white/10 border border-white/15 text-slate-300 hover:bg-red-500/20 hover:text-white'}`}
                                title="Toggle Lighting Power"
                              >
                                <Lightbulb className="w-6 h-6" />
                              </button>
                              <div>
                                <p className="font-black text-white uppercase text-xs tracking-wider">{t.lightingSystem}</p>
                                <span className={`text-[10px] font-bold uppercase tracking-wider ${areLightsOn ? 'text-red-300' : 'text-slate-400'}`}>
                                  {areLightsOn ? 'Active (ON)' : 'Standby (OFF)'}
                                </span>
                              </div>
                            </div>

                            <button
                              onClick={() => setIsLightingModalOpen(true)}
                              className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center space-x-1.5 transition-all shadow-sm"
                            >
                              <Timer className="w-3.5 h-3.5" />
                              <span>{isLightingTimerRunning ? 'Edit Timer' : 'Set Timer'}</span>
                            </button>
                         </div>
                       </div>

                       {/* Timer Countdown or Quick Button */}
                       <div className="mt-4 pt-3 border-t border-white/10">
                         {isLightingTimerRunning && lightingRemainingSeconds !== null ? (
                           <div className="space-y-2">
                             <div className="flex items-center justify-between text-xs">
                               <span className="font-black text-red-200 flex items-center">
                                 <Clock className="w-3.5 h-3.5 mr-1 text-red-400 animate-spin" />
                                 Auto Shutoff In:
                               </span>
                               <span className="font-mono font-black text-sm text-white bg-black/50 px-2 py-0.5 rounded-lg border border-red-400/30 shadow-sm">
                                 {formatTimerDisplay(lightingRemainingSeconds)}
                               </span>
                             </div>

                             {/* Progress bar */}
                             <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                               <div
                                 className="bg-red-500 h-full transition-all duration-1000"
                                 style={{
                                   width: `${Math.max(0, Math.min(100, ((lightingTotalSeconds - lightingRemainingSeconds) / lightingTotalSeconds) * 100))}%`,
                                 }}
                               />
                             </div>

                             <div className="flex items-center justify-between pt-1">
                               <div className="flex items-center space-x-1">
                                 <button
                                   onClick={() => handleExtendLightingTimer(15)}
                                   className="text-[10px] font-black text-red-200 hover:text-white uppercase tracking-wider bg-red-500/20 hover:bg-red-500/40 px-2.5 py-1 rounded-lg transition-colors flex items-center space-x-0.5"
                                 >
                                   <Plus className="w-3 h-3" />
                                   <span>15m</span>
                                 </button>
                                 <button
                                   onClick={() => handleExtendLightingTimer(30)}
                                   className="text-[10px] font-black text-red-200 hover:text-white uppercase tracking-wider bg-red-500/20 hover:bg-red-500/40 px-2.5 py-1 rounded-lg transition-colors flex items-center space-x-0.5"
                                 >
                                   <Plus className="w-3 h-3" />
                                   <span>30m</span>
                                 </button>
                               </div>
                               <button
                                 onClick={handleCancelLightingTimer}
                                 className="text-[10px] font-black text-red-300 hover:text-white uppercase tracking-wider px-2 py-1 rounded-lg hover:bg-white/10 transition-colors"
                               >
                                 Cancel
                               </button>
                             </div>
                           </div>
                         ) : (
                           <div className="flex items-center justify-between">
                             <span className="text-[11px] text-slate-400 font-medium">No timer active</span>
                             <button
                               onClick={() => handleStartLightingTimer(60)}
                               className="text-[10px] font-black text-red-200 hover:text-white uppercase tracking-wider bg-white/10 hover:bg-red-500/30 px-2.5 py-1 rounded-lg border border-white/15 transition-colors"
                             >
                               Quick 1h Timer
                             </button>
                           </div>
                         )}
                       </div>
                    </div>

                    {/* Door Control Card */}
                    <button 
                      onClick={() => { const newState = !isDoorOpen; setIsDoorOpen(newState); toggleActuator('door', newState); }}
                      className={`p-6 rounded-2xl border transition-all flex items-center justify-between ${isDoorOpen ? 'bg-red-950/55 border-red-500/40' : 'bg-emerald-950/45 border-emerald-500/30'}`}>
                       <div className="flex items-center space-x-4">
                          <DoorOpen className={`w-6 h-6 ${isDoorOpen ? 'text-red-400' : 'text-emerald-400'}`} />
                          <div className="text-left">
                            <p className="font-black uppercase text-xs tracking-widest text-white">{t.mainDoor}</p>
                            <span className="text-[10px] font-bold text-slate-300 uppercase">{isDoorOpen ? 'Door Unlatched' : 'Secured Locked'}</span>
                          </div>
                       </div>
                       <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider ${isDoorOpen ? 'bg-red-500/30 text-red-200 border border-red-400/30' : 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/30'}`}>
                         {isDoorOpen ? t.open : t.closed}
                       </span>
                    </button>
                 </div>
              </div>

              {/* Active Alerts */}
              <div className="bg-slate-950/60 backdrop-blur-xl rounded-3xl border border-white/15 shadow-2xl p-8 text-white">
                <h3 className="text-xl font-black text-white mb-6 flex items-center tracking-tight">
                  <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
                  {t.activeAlerts}
                </h3>
                <div className="space-y-3 max-h-[220px] overflow-y-auto">
                  {alerts.map(alert => (
                    <div key={alert.id} className="p-4 bg-red-950/50 border border-red-500/30 rounded-2xl">
                      <p className="font-bold text-red-100 text-sm">{alert.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Temperature Calibration & Target Climate Slider Card */}
            <TemperatureCalibrationCard
              currentRawTemp={currentSensorData.temperature}
              targetTemp={targetTemperature}
              onTargetTempChange={setTargetTemperature}
              calibrationOffset={tempCalibrationOffset}
              onCalibrationOffsetChange={setTempCalibrationOffset}
              language={currentLang}
            />
          </div>
        );

      case ViewState.ANALYTICS: return <AnalysisView sensorHistory={history} growthHistory={growthData} />;
      case ViewState.HEALTH_SCAN: return <DiseaseScanner onResultChange={(res) => setDiseaseHistory([res, ...diseaseHistory])} />;
      case ViewState.ACOUSTIC: return <AcousticAnalyzer language={currentLang} />;
      case ViewState.GROWTH:
         return (
           <div className="space-y-6">
             <div className="flex justify-between items-center mb-6 bg-black/50 backdrop-blur-xl px-6 py-4 rounded-3xl border border-white/15 shadow-2xl">
               <div>
                 <h2 className="text-3xl md:text-4xl font-black text-white tracking-tighter uppercase">{t.growthMonitor}</h2>
               </div>
               <button onClick={() => generateWeeklyReport(growthData, diseaseHistory)} className="bg-red-600 hover:bg-red-500 text-white px-6 py-3 rounded-2xl font-black flex items-center space-x-2 shadow-lg shadow-red-600/30 border border-red-400/30 transition-colors">
                 <FileText className="w-4 h-4" /><span>{t.exportReport}</span>
               </button>
             </div>
             <AnalysisView sensorHistory={history} growthHistory={growthData} />
           </div>
         );
      case ViewState.PROFIT_CALCULATOR:
        return (
          <ProfitCalculator
            language={currentLang}
            onBatchProfitStatus={handleBatchProfitStatus}
          />
        );
      case ViewState.INVENTORY:
        return <InventoryView language={currentLang} />;
      case ViewState.NETWORK: return <NetworkHub nodes={nodes} />;
      case ViewState.DOOR_LOG: return <DoorHistory events={doorLogs} language={currentLang} />;
      case ViewState.SETTINGS:
        return (
          <SettingsView
            language={currentLang}
            currentRawTemp={currentSensorData.temperature}
            targetTemp={targetTemperature}
            onTargetTempChange={setTargetTemperature}
            calibrationOffset={tempCalibrationOffset}
            onCalibrationOffsetChange={setTempCalibrationOffset}
            onOpenLightingTimer={() => setIsLightingModalOpen(true)}
            areLightsOn={areLightsOn}
            lightingRemainingSeconds={lightingRemainingSeconds}
          />
        );
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-black font-sans relative" dir={currentLang === 'ar' ? 'rtl' : 'ltr'}>
      <BackgroundSlideshow />
      <Sidebar currentView={currentView} onChangeView={setCurrentView} language={currentLang} onLanguageChange={setCurrentLang} />
      <main className={`relative z-10 p-8 md:p-10 min-h-screen transition-all duration-500 bg-black/30 backdrop-blur-md ${currentLang === 'ar' ? 'mr-64' : 'ml-64'}`}>
        {renderContent()}
      </main>

      {/* WhatsApp Modal */}
      {isWhatsAppModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-md p-10 shadow-2xl border-4 border-red-100">
            <div className="flex justify-between items-start mb-8">
              <div className="bg-[#25D366]/10 p-4 rounded-3xl">
                <MessageSquare className="w-10 h-10 text-[#25D366]" />
              </div>
              <button onClick={() => setIsWhatsAppModalOpen(false)} className="p-2 hover:bg-red-50 rounded-full">
                <X className="w-6 h-6 text-slate-400" />
              </button>
            </div>
            <h3 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Share PDF Report</h3>
            <div className="space-y-6">
              <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex items-start space-x-3">
                 <FileCheck className="w-5 h-5 text-[#25D366] flex-shrink-0 mt-0.5" />
                 <p className="text-[11px] text-slate-500">
                   This will attach the <b>PDF Document</b> directly to your WhatsApp message. On desktop, it will pre-fill the chat and download the file for you.
                 </p>
              </div>
              <div className="space-y-1">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Recipient Number</label>
                 <input 
                  type="tel" 
                  placeholder="+44 7000 000000"
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                  className="w-full px-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-[#25D366] outline-none font-bold text-slate-800"
                />
              </div>
              <button 
                onClick={handleSendWhatsApp}
                disabled={isSendingWhatsapp || !whatsappPhone || whatsappSuccess}
                className={`w-full py-5 rounded-2xl font-black text-xl flex items-center justify-center space-x-3 transition-all ${
                  whatsappSuccess ? 'bg-emerald-500 text-white' : 'bg-red-600 text-white hover:bg-red-700'
                }`}
              >
                {isSendingWhatsapp ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    <span>Preparing Document...</span>
                  </>
                ) : whatsappSuccess ? (
                  <>
                    <ShieldCheck className="w-6 h-6" />
                    <span>Report Shared</span>
                  </>
                ) : (
                  <>
                    <Send className="w-6 h-6" />
                    <span>Send PDF Report</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lighting Automation Timer Modal */}
      <LightingTimerModal
        isOpen={isLightingModalOpen}
        onClose={() => setIsLightingModalOpen(false)}
        onStartTimer={handleStartLightingTimer}
        currentRemainingSeconds={lightingRemainingSeconds}
        isTimerRunning={isLightingTimerRunning}
        onCancelTimer={handleCancelLightingTimer}
      />

      {currentSensorData && (
        <VoiceAssistant 
          isOpen={isVoiceAssistantOpen} 
          onClose={() => setIsVoiceAssistantOpen(false)} 
          sensorData={currentSensorData} 
          growthData={growthData} 
          diseaseResult={diseaseHistory[0] || null} 
          language={currentLang} 
        />
      )}
      
      {!isVoiceAssistantOpen && currentSensorData && (
        <button 
          onClick={() => setIsVoiceAssistantOpen(true)}
          className="fixed bottom-6 right-6 bg-red-600 hover:bg-red-700 text-white p-5 rounded-full shadow-2xl hover:scale-110 active:scale-95 transition-all z-[60] group border-4 border-white">
          <Mic className="w-6 h-6 group-hover:scale-125 transition-transform" />
        </button>
      )}
    </div>
  );
};

export default App;

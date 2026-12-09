
import React from 'react';
import { Share2, Wifi, Cpu, ArrowLeftRight, Signal, ShieldCheck, Zap, Info } from 'lucide-react';
import { NodeStatus } from '../types';

interface NetworkHubProps {
  nodes: NodeStatus[];
}

const NetworkHub: React.FC<NetworkHubProps> = ({ nodes }) => {
  const sensorNode = nodes.find(n => n.type === 'SENSOR_NODE');
  const gatewayNode = nodes.find(n => n.type === 'GATEWAY');

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
      <div className="bg-slate-950/60 backdrop-blur-xl rounded-[2.5rem] p-10 border border-white/15 shadow-2xl text-white">
        <div className="flex justify-between items-start mb-12">
          <div>
            <h2 className="text-4xl font-black text-white tracking-tighter uppercase flex items-center">
              <Share2 className="w-10 h-10 mr-4 text-red-500" />
              ESP-NOW Bridge Hub
            </h2>
            <p className="text-slate-300 font-medium mt-1">Multi-Node Hardware Synchronization Surveillance</p>
          </div>
          <div className="flex space-x-2">
            <span className="px-4 py-2 bg-emerald-500/20 text-emerald-300 text-xs font-black rounded-xl border border-emerald-400/30 flex items-center">
              <Signal className="w-3 h-3 mr-2" />
              MESH ACTIVE
            </span>
          </div>
        </div>

        {/* Bridge Visualization */}
        <div className="relative py-20 flex items-center justify-between px-20">
          {/* Signal Pulse Background */}
          <div className="absolute inset-x-40 top-1/2 -translate-y-1/2 h-1 bg-white/10 overflow-hidden">
            <div className="h-full bg-red-500 w-1/4 absolute animate-mesh-pulse"></div>
          </div>

          {/* Sensor Node (Slave) */}
          <div className="relative z-10 flex flex-col items-center group">
            <div className={`w-32 h-32 rounded-3xl border-4 flex flex-col items-center justify-center transition-all ${sensorNode?.status === 'ONLINE' ? 'bg-black/60 border-red-500 shadow-2xl shadow-red-600/30' : 'bg-white/5 border-white/15'}`}>
              <Cpu className={`w-12 h-12 mb-2 ${sensorNode?.status === 'ONLINE' ? 'text-red-500' : 'text-slate-400'}`} />
              <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">ESP32-S3</span>
            </div>
            <div className="mt-4 text-center">
              <h3 className="font-black text-white">Sensor Node A</h3>
              <p className="text-[10px] font-mono text-slate-400">{sensorNode?.mac}</p>
              <div className="mt-2 flex items-center justify-center space-x-1">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                <span className="text-[9px] font-black text-emerald-400 uppercase">TX Active</span>
              </div>
            </div>
          </div>

          {/* Gateway Node (Master) */}
          <div className="relative z-10 flex flex-col items-center">
            <div className={`w-32 h-32 rounded-3xl border-4 flex flex-col items-center justify-center transition-all ${gatewayNode?.status === 'ONLINE' ? 'bg-red-600/85 border-red-400/50 shadow-2xl shadow-red-600/30' : 'bg-white/5 border-white/15'}`}>
              <Wifi className={`w-12 h-12 mb-2 ${gatewayNode?.status === 'ONLINE' ? 'text-white' : 'text-slate-400'}`} />
              <span className={`text-[10px] font-black uppercase tracking-widest ${gatewayNode?.status === 'ONLINE' ? 'text-red-100' : 'text-slate-400'}`}>ESP32 Gateway</span>
            </div>
            <div className="mt-4 text-center">
              <h3 className="font-black text-white">Firebase Gateway</h3>
              <p className="text-[10px] font-mono text-slate-400">{gatewayNode?.mac}</p>
              <div className="mt-2 flex items-center justify-center space-x-1">
                <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                <span className="text-[9px] font-black text-blue-400 uppercase">Cloud Uplink</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Signal Strength (RSSI)</p>
            <div className="flex items-end space-x-2">
              <span className="text-3xl font-black text-white">-42</span>
              <span className="text-sm font-bold text-slate-400 pb-1">dBm</span>
            </div>
            <div className="mt-3 h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
               <div className="h-full bg-emerald-400 w-[85%]"></div>
            </div>
          </div>
          <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Packet Loss Rate</p>
            <div className="flex items-end space-x-2">
              <span className="text-3xl font-black text-white">0.02</span>
              <span className="text-sm font-bold text-slate-400 pb-1">%</span>
            </div>
            <div className="mt-3 flex items-center text-[10px] font-bold text-emerald-400">
              <ShieldCheck className="w-3 h-3 mr-1" />
              INTEGRITY VERIFIED
            </div>
          </div>
          <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Last Sync (Heartbeat)</p>
            <div className="flex items-end space-x-2">
              <span className="text-3xl font-black text-white">0.4</span>
              <span className="text-sm font-bold text-slate-400 pb-1">sec ago</span>
            </div>
            <div className="mt-3 h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
               <div className="h-full bg-blue-400 w-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-red-950/70 backdrop-blur-xl text-white p-10 rounded-[2.5rem] border border-red-500/30 shadow-2xl">
        <div className="flex items-start space-x-6">
          <div className="p-5 bg-white/10 rounded-2xl border border-white/15">
            <Zap className="w-10 h-10 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-black text-white uppercase tracking-tight mb-2">Technical Implementation Guide</h3>
            <p className="text-red-100/80 text-sm leading-relaxed mb-6">
              To connect your two ESP32 nodes, use the <b>ESP-NOW</b> protocol. Node A (Slave) should be configured to broadcast sensor packets to the <b>MAC Address</b> of Node B (Master).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-black/40 rounded-xl border border-white/10">
                <p className="text-[10px] font-black text-red-300 uppercase mb-2">Node A (Sensor)</p>
                <code className="text-[10px] font-mono text-red-50">
                  esp_now_add_peer(&peerInfo);<br/>
                  esp_now_send(target_mac, (uint8_t *) &data, sizeof(data));
                </code>
              </div>
              <div className="p-4 bg-black/40 rounded-xl border border-white/10">
                <p className="text-[10px] font-black text-blue-400 uppercase mb-2">Node B (Gateway)</p>
                <code className="text-[10px] font-mono text-slate-200">
                  esp_now_register_recv_cb(OnDataRecv);<br/>
                  Firebase.RTDB.setJSON(&fbdo, "farm/sensors", json);
                </code>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes mesh-pulse {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(400%); }
        }
        .animate-mesh-pulse {
          animation: mesh-pulse 2s infinite linear;
        }
      `}</style>
    </div>
  );
};

export default NetworkHub;

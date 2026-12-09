import React from 'react';
import { LayoutDashboard, Activity, ScanLine, Sprout, Settings, Globe, Waves, ShieldCheck, Share2, Calculator, Package } from 'lucide-react';
import { ViewState, Language } from '../types';
import { translations } from '../utils/translations';

interface SidebarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
}

const SableLogo = () => (
  <div className="flex flex-col items-center">
    <div className="w-full bg-white rounded-2xl p-2.5 shadow-sm flex items-center justify-center">
      <img
        src="/assets/aistudio/images_32827136.jpg"
        alt="Sable — The Tastiest Chicken"
        className="w-full max-h-28 object-contain"
        referrerPolicy="no-referrer"
      />
    </div>
    <div className="mt-4 w-full h-px bg-slate-800"></div>
  </div>
);

const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView, language, onLanguageChange }) => {
  const t = translations[language];

  const navItems = [
    { id: ViewState.DASHBOARD, label: t.dashboard, icon: LayoutDashboard },
    { id: ViewState.ANALYTICS, label: t.analytics, icon: Activity },
    { id: ViewState.HEALTH_SCAN, label: t.diseaseDetection, icon: ScanLine },
    { id: ViewState.ACOUSTIC, label: t.acousticMonitoring, icon: Waves },
    { id: ViewState.GROWTH, label: t.growthMonitor, icon: Sprout },
    { id: ViewState.PROFIT_CALCULATOR, label: t.profitCalculator, icon: Calculator },
    { id: ViewState.INVENTORY, label: t.inventory, icon: Package },
    { id: ViewState.NETWORK, label: "Network Hub", icon: Share2 },
    { id: ViewState.DOOR_LOG, label: t.doorLog, icon: ShieldCheck },
    { id: ViewState.SETTINGS, label: t.settings, icon: Settings },
  ];

  return (
    <aside className="w-64 bg-black text-white h-screen fixed left-0 top-0 flex flex-col shadow-2xl z-50 border-r border-slate-800">
      <div className="p-5 pt-6">
        <SableLogo />
      </div>

      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                isActive
                  ? 'bg-red-600 text-white font-bold shadow-md shadow-red-600/30'
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white'
              }`}
            >
              <item.icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'text-white' : 'text-red-500'}`} />
              <span className="text-sm font-semibold">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-3 bg-black">
        <div className="bg-slate-900 rounded-2xl p-3 border border-slate-800">
          <div className="flex items-center space-x-2 text-[10px] font-bold text-slate-400 mb-2.5 px-1 uppercase tracking-widest">
            <Globe className="w-3 h-3 text-red-500" />
            <span>Region / Locale</span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {['en', 'fr', 'sw', 'ar'].map((lang) => (
              <button
                key={lang}
                onClick={() => onLanguageChange(lang as Language)}
                className={`text-[10px] py-1.5 rounded-lg font-bold transition-all ${
                  language === lang
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 rounded-2xl p-3 text-[10px] text-slate-400 border border-slate-800">
          <p className="font-bold text-red-400 mb-0.5 flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-2"></span>
            {t.systemStatus}
          </p>
          <span className="text-slate-300">Sable Poultry Operations</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;

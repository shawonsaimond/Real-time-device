import React, { useState, useEffect } from 'react';
import { 
  Smartphone, 
  Laptop, 
  Tv,
  ShieldCheck, 
  RefreshCw, 
  Plus, 
  Clock, 
  Search, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle, 
  MessageSquare, 
  Phone, 
  Bell, 
  Sliders, 
  ChevronRight, 
  HelpCircle, 
  Wifi, 
  Play, 
  Settings2, 
  Key, 
  Terminal, 
  Code,
  Sparkles,
  PhoneCall,
  Activity,
  LogOut,
  AppWindow,
  Filter,
  TabletSmartphone
} from 'lucide-react';
import { Device, LogEvent, ConsoleStats } from './types';
import DeviceSimulator from './components/DeviceSimulator';
import CompanionSetup from './components/CompanionSetup';
import CallAlertBanner from './components/CallAlertBanner';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [events, setEvents] = useState<LogEvent[]>([]);
  const [stats, setStats] = useState<ConsoleStats>({
    devicesCount: 0,
    activeDevicesCount: 0,
    notificationsCount: 0,
    callsCount: 0,
    smsCount: 0,
    totalEvents: 0
  });

  const [selectedTab, setSelectedTab] = useState<'all' | 'sms' | 'call' | 'notification' | 'system'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Registration inline form
  const [isRegistering, setIsRegistering] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceOs, setNewDeviceOs] = useState<'android' | 'ios' | 'windows' | 'macos' | 'linux'>('android');
  
  const [activeCall, setActiveCall] = useState<LogEvent | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // App domain for configuration guides
  const appUrl = window.location.origin;

  // Poll server for updating state dynamically
  const fetchData = async (showPulseIdx = false) => {
    if (showPulseIdx) setIsRefreshing(true);
    try {
      const [devicesRes, eventsRes, statsRes] = await Promise.all([
        fetch('/api/devices'),
        fetch('/api/events'),
        fetch('/api/status')
      ]);

      if (devicesRes.ok && eventsRes.ok && statsRes.ok) {
        const devicesData: Device[] = await devicesRes.json();
        const eventsData: LogEvent[] = await eventsRes.json();
        const statsData: ConsoleStats = await statsRes.json();

        setDevices(devicesData);
        setEvents(eventsData);
        setStats(statsData);

        // Check if there are any active ringing calls
        const ringingCall = eventsData.find(e => e.type === 'call' && e.metadata?.callState === 'ringing');
        if (ringingCall) {
          setActiveCall(ringingCall);
        } else {
          setActiveCall(null);
        }
      }
    } catch (err) {
      console.error('Failed to poll background data pipeline:', err);
    } finally {
      if (showPulseIdx) setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Refresh every 2 seconds
    const interval = setInterval(() => {
      fetchData();
    }, 2000);

    // Keep clock ticking
    const clockInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => {
      clearInterval(interval);
      clearInterval(clockInterval);
    };
  }, []);

  // Handle manual registration on server
  const handleRegisterDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeviceName.trim()) return;

    try {
      const response = await fetch('/api/devices/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: newDeviceName,
          os: newDeviceOs
        })
      });

      if (response.ok) {
        setNewDeviceName('');
        setIsRegistering(false);
        fetchData(true);
      }
    } catch (err) {
      console.error('Failed to register device:', err);
    }
  };

  // Clear all events log
  const handleClearLogs = async () => {
    if (!window.confirm('আপনি কি সব নোটিফিকেশন লোগ মুছে ফেলতে চান?')) return;
    try {
      const response = await fetch('/api/events/clear', {
        method: 'DELETE'
      });
      if (response.ok) {
        fetchData(true);
      }
    } catch (err) {
      console.error('Failed to clear database logs:', err);
    }
  };

  // Resolve Call states from Floating Alert
  const handleRejectCall = async (callEvent: LogEvent) => {
    // Notify server to reset state
    try {
      await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: devices.find(d => d.id === callEvent.deviceId)?.token || 'TOK-SIMULATE',
          type: 'call',
          app: 'Phone',
          title: callEvent.title,
          text: 'Call rejected / Ended',
          metadata: {
            callState: 'idle',
            number: callEvent.metadata?.number
          }
        })
      });
      setActiveCall(null);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAcceptCall = async (callEvent: LogEvent) => {
    // Set call state to offhook (active call)
    try {
      await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: devices.find(d => d.id === callEvent.deviceId)?.token || 'TOK-SIMULATE',
          type: 'call',
          app: 'Phone',
          title: callEvent.title,
          text: 'In-call session active',
          metadata: {
            callState: 'offhook',
            number: callEvent.metadata?.number
          }
        })
      });
      setActiveCall(null);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  // Filter lists based on type and Search Text matching
  const filteredEvents = events.filter(e => {
    const matchesTab = selectedTab === 'all' || e.type === selectedTab;
    const matchesSearch = 
      (e.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.text || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.app || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.deviceName || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  // OS Icons Selection
  const getOsIcon = (os: string) => {
    switch (os.toLowerCase()) {
      case 'android':
        return <Smartphone className="w-5 h-5 text-emerald-600" />;
      case 'ios':
        return <TabletSmartphone className="w-5 h-5 text-slate-700" />;
      case 'windows':
        return <Laptop className="w-5 h-5 text-blue-600" />;
      case 'macos':
        return <Laptop className="w-5 h-5 text-indigo-600" />;
      default:
        return <Laptop className="w-5 h-5 text-slate-500" />;
    }
  };

  // App logo badges matching
  const getAppBadge = (app: string, type: string) => {
    const name = app.toLowerCase();
    let bg = 'bg-slate-100 text-slate-700 border-slate-200';
    
    if (name.includes('whatsapp')) {
      bg = 'bg-emerald-50 text-emerald-700 border-emerald-100';
    } else if (name.includes('messenger') || name.includes('facebook')) {
      bg = 'bg-blue-50 text-blue-700 border-blue-100';
    } else if (name.includes('gmail') || name.includes('mail')) {
      bg = 'bg-rose-50 text-rose-700 border-rose-100';
    } else if (name.includes('slack')) {
      bg = 'bg-purple-50 text-purple-700 border-purple-100';
    } else if (name.includes('phone') || type === 'call') {
      bg = 'bg-amber-50 text-amber-700 border-amber-100';
    } else if (name.includes('google messages') || type === 'sms') {
      bg = 'bg-indigo-50 text-indigo-700 border-indigo-100';
    } else if (type === 'system') {
      bg = 'bg-red-50 text-red-700 border-red-100';
    }

    return (
      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${bg} tracking-wide uppercase font-sans`}>
        {app}
      </span>
    );
  };

  // Beautiful humanized timer format helper
  const getRelativeTime = (isoString: string) => {
    try {
      const past = new Date(isoString);
      const diffMs = Date.now() - past.getTime();
      const diffSecs = Math.floor(diffMs / 1000);
      const diffMins = Math.floor(diffSecs / 60);
      const diffHrs = Math.floor(diffMins / 60);

      if (diffSecs < 10) return 'এইমাত্র (just now)';
      if (diffSecs < 60) return `${diffSecs} সেকেন্ড আগে`;
      if (diffMins === 1) return '১ মিনিট আগে';
      if (diffMins < 60) return `${diffMins} মিনিট আগে`;
      if (diffHrs === 1) return '১ ঘণ্টা আগে';
      if (diffHrs < 24) return `${diffHrs} ঘণ্টা আগে`;
      
      return past.toLocaleDateString('bn-BD', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans transition-all duration-300">
      
      {/* Real-time Call Signal Overlay */}
      <CallAlertBanner 
        activeCall={activeCall} 
        onRejectCall={handleRejectCall} 
        onAcceptCall={handleAcceptCall} 
      />

      {/* Modern Status Ingress Info Alert */}
      <div className="bg-slate-900 text-slate-300 py-2.5 px-6 text-xs flex justify-between items-center flex-wrap gap-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="font-mono text-slate-400">
            রিয়েল-টাইম পোর্ট ইনগ্রেস: <span className="text-white font-bold select-all">PORT 3000</span> (Express + Vite)
          </span>
        </div>
        
        <div className="flex items-center gap-4 text-2xs md:text-xs">
          <div className="flex items-center gap-1.5 bg-slate-800 tracking-wider px-2.5 py-0.5 rounded text-indigo-300 font-mono">
            <Wifi className="w-3.5 h-3.5" /> IP: {appUrl}
          </div>
          <div className="font-mono text-slate-400">
            {currentTime.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="bg-white border-b border-slate-100 shadow-tiny sticky top-0 z-30 transition-shadow">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
              <TabletSmartphone className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-xl md:text-2xl text-slate-900 tracking-tight">রিয়েল-টাইম ডিভাইস সিঙ্ক হাব</h1>
                <span className="bg-indigo-50 text-indigo-700 text-2xs font-semibold px-2 py-0.5 rounded-md border border-indigo-100 font-sans uppercase">
                  V2.5 Live
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">ডিভাইসের মেসেজ, কল হিস্ট্রি এবং নোটিফিকেশনের সেন্ট্রাল ড্যাশবোর্ড</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <button
              onClick={() => fetchData(true)}
              className="px-3.5 py-2 hover:bg-slate-100 rounded-xl text-slate-600 border border-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors active:scale-95 cursor-pointer ml-auto md:ml-0"
              title="সিঙ্ক ডাটা রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>রিফ্রেশ (Refresh)</span>
            </button>

            <button
              onClick={() => setIsRegistering(!isRegistering)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-sm shadow-indigo-600/20 active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন ডিভাইস রেজিস্টার</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        
        {/* Register Device Inline Form */}
        <AnimatePresence>
          {isRegistering && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <form onSubmit={handleRegisterDevice} className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-sm space-y-4">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <h3 className="font-display font-semibold text-slate-800 text-sm flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-indigo-600" /> নতুন ডিভাইস অথেনটিকেশন সেটআপ
                  </h3>
                  <button 
                    type="button" 
                    onClick={() => setIsRegistering(false)}
                    className="text-slate-400 hover:text-slate-600 text-xs font-medium cursor-pointer"
                  >
                    বন্ধ করুন
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">ডিভাইস এর নাম (Device Label):</label>
                    <input
                      type="text"
                      required
                      placeholder="My Samsung Galaxy S24, Work Laptop etc."
                      value={newDeviceName}
                      onChange={(e) => setNewDeviceName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-display"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">অপারেটিং সিস্টেম (OS Platform):</label>
                    <select
                      value={newDeviceOs}
                      onChange={(e) => setNewDeviceOs(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-display"
                    >
                      <option value="android">Android</option>
                      <option value="ios">iOS (iPhone)</option>
                      <option value="windows">Windows PC</option>
                      <option value="macos">macOS Laptop</option>
                      <option value="linux">Linux Machine</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs font-semibold py-3 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ডিভাইস যুক্ত করুন (Add Device)</span>
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bento Grid Analytics Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-tiny flex items-center gap-4">
            <div className="p-3.5 bg-blue-50 rounded-xl text-blue-600">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <span className="text-2xs text-slate-400 font-bold uppercase tracking-wider block">সংযুক্ত ডিভাইস</span>
              <span className="font-display font-bold text-xl md:text-2xl text-slate-800">
                {stats.activeDevicesCount}/{stats.devicesCount}
              </span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-tiny flex items-center gap-4">
            <div className="p-3.5 bg-emerald-50 rounded-xl text-emerald-600">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <span className="text-2xs text-slate-400 font-bold uppercase tracking-wider block">নোটিফিকেশনস</span>
              <span className="font-display font-bold text-xl md:text-2xl text-slate-800">
                {stats.notificationsCount}
              </span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-tiny flex items-center gap-4">
            <div className="p-3.5 bg-amber-50 rounded-xl text-amber-600">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <span className="text-2xs text-slate-400 font-bold uppercase tracking-wider block">টেলিফোনি কল লোগ</span>
              <span className="font-display font-bold text-xl md:text-2xl text-slate-800">
                {stats.callsCount}
              </span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-tiny flex items-center gap-4">
            <div className="p-3.5 bg-indigo-50 rounded-xl text-indigo-600">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <span className="text-2xs text-slate-400 font-bold uppercase tracking-wider block">মোট বার্তা (SMS/Sms)</span>
              <span className="font-display font-bold text-xl md:text-2xl text-slate-800">
                {stats.smsCount}
              </span>
            </div>
          </div>
        </div>

        {/* Dashboard Panels Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left / Middle: Real-time Streams */}
          <div className="lg:col-span-2 space-y-4">
            
            {/* Filtering tab controls */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-tiny p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              
              <div className="flex gap-1.5 flex-wrap w-full md:w-auto">
                <button
                  onClick={() => setSelectedTab('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    selectedTab === 'all'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>All (সকল)</span>
                </button>
                <button
                  onClick={() => setSelectedTab('notification')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    selectedTab === 'notification'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Notifications</span>
                </button>
                <button
                  onClick={() => setSelectedTab('sms')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    selectedTab === 'sms'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>SMS</span>
                </button>
                <button
                  onClick={() => setSelectedTab('call')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    selectedTab === 'call'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-600 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Calls</span>
                </button>
                <button
                  onClick={() => setSelectedTab('system')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    selectedTab === 'system'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-600 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>System</span>
                </button>
              </div>

              {/* Search text match box */}
              <div className="relative w-full md:w-56">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="সিগন্যাল সার্চ করুন..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                />
              </div>
            </div>

            {/* Events logs stream */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-tiny p-4 md:p-6 space-y-4">
              <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
                <h3 className="font-display font-semibold text-slate-800 text-sm flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-600" /> রিয়েল-টাইম লাইভ ইভেন্ট ফিড (Live Event Feed)
                </h3>
                
                {events.length > 0 && (
                  <button
                    onClick={handleClearLogs}
                    className="p-1 px-2 hover:bg-rose-50 text-rose-600 rounded text-xs font-bold transition-colors flex items-center gap-1.5 border border-transparent hover:border-rose-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ক্লিয়ার লোগস</span>
                  </button>
                )}
              </div>

              {filteredEvents.length === 0 ? (
                <div className="text-center py-16 space-y-4">
                  <div className="w-16 h-16 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-center mx-auto text-slate-400">
                    <AlertTriangle className="w-8 h-8 animate-bounce text-amber-500" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-700">কোনো ইনকামিং সিগন্যাল পাওয়া যায়নি</h4>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      টার্মিনাল থেকে cURL কমান্ড রান করুন অথবা ড্যাশবোর্ডের ফ্লাশ সাইড প্যানেল থেকে একটি ইভেন্ট সিমুলেট করুন।
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 max-h-[600px] overflow-y-auto pr-1">
                  <AnimatePresence initial={false}>
                    {filteredEvents.map((e) => (
                      <motion.div
                        key={e.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className={`p-4 rounded-xl border transition-all hover:bg-slate-50/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 ${
                          e.type === 'call' && e.metadata?.callState === 'ringing'
                            ? 'bg-amber-50/40 border-amber-200 animate-pulse'
                            : e.type === 'system'
                            ? 'bg-rose-50/30 border-rose-100'
                            : 'bg-white border-slate-100'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          {/* Color indicators based on type */}
                          <div className={`p-2.5 rounded-xl shrink-0 ${
                            e.type === 'sms' 
                              ? 'bg-indigo-50 text-indigo-600' 
                              : e.type === 'call' 
                              ? 'bg-amber-50 text-amber-600' 
                              : e.type === 'notification' 
                              ? 'bg-emerald-50 text-emerald-600' 
                              : 'bg-rose-50 text-rose-600'
                          }`}>
                            {e.type === 'sms' && <MessageSquare className="w-4 h-4" />}
                            {e.type === 'call' && <Phone className="w-4 h-4" />}
                            {e.type === 'notification' && <Bell className="w-4 h-4" />}
                            {e.type === 'system' && <Terminal className="w-4 h-4" />}
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-xs font-bold text-slate-800 tracking-tight font-display">
                                {e.title}
                              </h4>
                              {getAppBadge(e.app, e.type)}
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed max-w-lg break-words">
                              {e.text}
                            </p>
                            {/* Device Tag */}
                            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                              <span>হতে প্রাপ্ত:</span>
                              <span className="font-semibold text-slate-500">{e.deviceName}</span>
                              <span className="text-slate-300">|</span>
                              <span className="uppercase">{e.deviceOs}</span>
                              {e.metadata?.callState && (
                                <>
                                  <span className="text-slate-300">|</span>
                                  <span className="text-amber-600 font-bold uppercase text-[10px]">
                                    {e.metadata.callState === 'ringing' ? 'Ringing (বাজছে)' : e.metadata.callState}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Relative Timestamp */}
                        <div className="md:text-right w-full md:w-auto flex md:flex-col justify-between items-center md:items-end border-t border-slate-50 pt-2 md:pt-0 md:border-0 shrink-0">
                          <span className="text-[10px] text-slate-400 font-mono tracking-tighter block flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-300" />
                            {getRelativeTime(e.timestamp)}
                          </span>
                          <span className="text-[9px] text-slate-300 font-mono tracking-widest block uppercase mt-0.5 mt-hidden md:block">
                            {e.id.split('-')[1] || e.id}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Side integrations - Simulator & Guide */}
          <div className="space-y-6">
            
            {/* Active Registered Devices Status widget */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-tiny p-5">
              <h3 className="font-display font-semibold text-slate-800 text-sm mb-3.5 flex items-center gap-2">
                <Wifi className="w-4 h-4 text-emerald-500" /> আপনার রেজিস্টার্ড ডিভাইসসমূহ ({devices.length})
              </h3>
              
              {devices.length === 0 ? (
                <div className="text-center py-4 bg-slate-50 rounded-xl border border-dashed border-slate-100">
                  <p className="text-xs text-slate-400">কোনো ফোন বা ডিভাইস কানেক্ট করা নেই</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {devices.map((d) => (
                    <div key={d.id} className="flex justify-between items-center p-3 rounded-xl bg-slate-50/70 border border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white rounded-lg border border-slate-100 shadow-tiny">
                          {getOsIcon(d.os)}
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-700">{d.name}</h4>
                          <span className="text-[10px] text-slate-400 font-mono">টোকেন: {d.token}</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          d.status === 'active' 
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                            : 'bg-slate-200 text-slate-500'
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${d.status === 'active' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                          {d.status === 'active' ? 'অনলাইন' : 'Inactive'}
                        </span>
                        <p className="text-[9px] text-slate-400 mt-0.5 font-mono">
                          {new Date(d.lastActive).toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Simulated actions device widgets */}
            <DeviceSimulator 
              devices={devices} 
              onEventSimulated={fetchData} 
            />

            {/* Guides and copy code templates */}
            <CompanionSetup 
              devices={devices} 
              appUrl={appUrl} 
            />

          </div>
        </div>
      </main>

      {/* Pristine Modern Footer */}
      <footer className="bg-white border-t border-slate-100 py-6 px-4 text-center mt-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-400 font-mono">
          <p>© {new Date().getFullYear()} Device Sync Console. All Rights Reserved.</p>
          <div className="flex items-center gap-2">
            <span className="p-1 bg-green-500 rounded-full animate-ping h-2 w-2" />
            <span className="font-semibold text-slate-500">স্ট্যাটাস: লাইভ ইনগ্রেস অ্যান্ড মনিটরিং একটিভ</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

import React, { useState } from 'react';
import { Device } from '../types';
import { ShieldCheck, Send, BellRing, Smartphone, MessageSquare, PhoneCall, Sparkles } from 'lucide-react';

interface DeviceSimulatorProps {
  devices: Device[];
  onEventSimulated: () => void;
}

export default function DeviceSimulator({ devices, onEventSimulated }: DeviceSimulatorProps) {
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(devices[0]?.id || '');
  const [type, setType] = useState<'notification' | 'call' | 'sms'>('notification');
  const [app, setApp] = useState<string>('WhatsApp');
  const [title, setTitle] = useState<string>('');
  const [text, setText] = useState<string>('');
  const [callState, setCallState] = useState<'ringing' | 'offhook' | 'idle'>('ringing');
  const [phoneNum, setPhoneNum] = useState<string>('+1 (555) 381-0021');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  // Auto-fill template options based on selection
  const handleTypeChange = (newType: 'notification' | 'call' | 'sms') => {
    setType(newType);
    if (newType === 'sms') {
      setApp('Google Messages');
      setTitle('+1 (555) 728-1090');
      setText('Hey, please check your secure verification code. It is 998-382.');
    } else if (newType === 'call') {
      setApp('Phone');
      setTitle('Imran Hossen');
      setText('Incoming VoIP Call...');
      setPhoneNum('+880 1712-345678');
    } else {
      setApp('WhatsApp');
      setTitle('Tanvir Rahman');
      setText('Are we ready for the team coordination sync at 5:00 PM?');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeviceId) {
      setMessage({ text: 'Please select or register a device first.', error: true });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    const activeApp = type === 'call' ? 'Phone' : type === 'sms' ? 'Google Messages' : app;
    const activeTitle = type === 'sms' ? phoneNum : title;

    const payload = {
      deviceId: selectedDeviceId,
      type,
      app: activeApp,
      title: activeTitle || (type === 'call' ? 'Incoming Voice Call' : 'New Alert'),
      text: text || 'Simulated signal body text',
      metadata: type === 'call' ? {
        callState,
        number: phoneNum,
        duration: callState === 'idle' ? 42 : 0
      } : type === 'sms' ? {
        sender: phoneNum
      } : {}
    };

    try {
      const response = await fetch('/api/events/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        setMessage({ text: 'Event injected successfully! Look at the activity log.', error: false });
        onEventSimulated();
        // Clear inputs depending on state
        if (type === 'notification') {
          setTitle('');
          setText('');
        }
      } else {
        const err = await response.json();
        setMessage({ text: err.error || 'Failed to simulate event.', error: true });
      }
    } catch (err) {
      setMessage({ text: 'Error connecting to simulation api.', error: true });
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setMessage(null), 4000);
    }
  };

  return (
    <div id="device-simulator-panel" className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 p-3 text-slate-100 opacity-60">
        <Sparkles className="w-16 h-16 pointer-events-none" />
      </div>

      <div className="flex items-center gap-2 mb-4">
        <span className="p-2 bg-sky-50 rounded-lg text-sky-600">
          <Smartphone className="w-5 h-5 animate-pulse" />
        </span>
        <div>
          <h3 className="font-display font-semibold text-slate-800 text-lg">ইনস্ট্যান্ট ডিভাইস সিমুলেটর (Simulator)</h3>
          <p className="text-xs text-slate-500">আপনার মোবাইল থেকে আসা রিয়েল-টাইম ডাটা টেস্ট করুন</p>
        </div>
      </div>

      {devices.length === 0 ? (
        <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          <p className="text-sm text-slate-500">সিমুলেট করতে একটি ডিভাইস রেজিস্টার করুন</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Target device */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">কোন ডিভাইস থেকে সিগন্যাল পাঠাবেন:</label>
            <select
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all font-display"
            >
              {devices.map((dev) => (
                <option key={dev.id} value={dev.id}>
                  {dev.name} ({dev.os.toUpperCase()} - {dev.token})
                </option>
              ))}
            </select>
          </div>

          {/* Trigger tabs */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleTypeChange('notification')}
              className={`flex flex-col items-center gap-1.5 py-2 px-1 rounded-xl border text-xs font-medium transition-all ${
                type === 'notification'
                  ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <BellRing className="w-4 h-4" />
              <span>Notification</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('sms')}
              className={`flex flex-col items-center gap-1.5 py-2 px-1 rounded-xl border text-xs font-medium transition-all ${
                type === 'sms'
                  ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>SMS Log</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('call')}
              className={`flex flex-col items-center gap-1.5 py-2 px-1 rounded-xl border text-xs font-medium transition-all ${
                type === 'call'
                  ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <PhoneCall className="w-4 h-4" />
              <span>Phone Call</span>
            </button>
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-3">
            {/* Conditional fields based on type */}
            {type === 'notification' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">প্রেরক অ্যাপ (App Name):</label>
                    <select
                      value={app}
                      onChange={(e) => setApp(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg p-2 focus:outline-none"
                    >
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Messenger">Messenger</option>
                      <option value="Gmail">Gmail</option>
                      <option value="Slack">Slack</option>
                      <option value="Instagram">Instagram</option>
                      <option value="System">System Alert</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">ব্যক্তি/গ্রুপের নাম (Title):</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sujon Sheikh"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg p-2 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">নোটিফিকেশন মেসেজ (Message Text):</label>
                  <textarea
                    required
                    rows={2}
                    placeholder="মেসেজের বডি অংশ..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg p-2 focus:outline-none resize-none"
                  />
                </div>
              </>
            )}

            {type === 'sms' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">মোবাইল নাম্বার (Sender):</label>
                    <input
                      type="text"
                      required
                      value={phoneNum}
                      onChange={(e) => setPhoneNum(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg p-2 focus:outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">মেসেঞ্জার অ্যাপ:</label>
                    <input
                      type="text"
                      disabled
                      value={app}
                      className="w-full bg-slate-100 border border-slate-200 text-slate-400 text-xs rounded-lg p-2 cursor-not-allowed"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">মেসেজ কনটেন্ট (SMS Body):</label>
                  <textarea
                    required
                    rows={2}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg p-2 focus:outline-none resize-none font-sans"
                  />
                </div>
              </>
            )}

            {type === 'call' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">কলারের নাম্বার/নাম:</label>
                    <input
                      type="text"
                      required
                      placeholder="যেমন: মা (Mom)"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg p-2 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">ফোন নাম্বার:</label>
                    <input
                      type="text"
                      required
                      value={phoneNum}
                      onChange={(e) => setPhoneNum(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg p-2 focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">কলিং স্টেট:</label>
                    <div className="flex bg-slate-50 p-1 rounded-lg border border-slate-200">
                      <button
                        type="button"
                        onClick={() => {
                          setCallState('ringing');
                          setText('Ringing...');
                        }}
                        className={`flex-1 text-center py-1 text-2xs font-semibold rounded ${
                          callState === 'ringing'
                            ? 'bg-amber-100 text-amber-800'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        ফ্ল্যাশ রিং
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCallState('idle');
                          setText('Finished - Idle call State');
                        }}
                        className={`flex-1 text-center py-1 text-2xs font-semibold rounded ${
                          callState === 'idle'
                            ? 'bg-slate-200 text-slate-800'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        মিসড/সমাপ্ত
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">ভিজুয়াল ইঙ্গিত:</label>
                    <div className="text-2xs text-amber-600 italic mt-1 bg-amber-50 p-1 rounded border border-amber-100">
                      {callState === 'ringing' 
                        ? '※ স্ক্রিনে লাইভ কলার ফ্ল্যাশ দেখাবে!' 
                        : 'কলটি ড্যাশবোর্ডে লগ আকারে জমা হবে'}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {message && (
            <div className={`p-2.5 rounded-lg text-xs leading-5 ${message.error ? 'bg-rose-50 text-rose-700 border border-rose-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'}`}>
              {message.text}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full font-display font-medium text-sm flex items-center justify-center gap-2 py-2.5 px-4 bg-sky-600 text-white rounded-xl hover:bg-sky-700 active:bg-sky-800 disabled:opacity-40 transition-colors shadow-sm cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{isSubmitting ? 'প্রেরণ করা হচ্ছে...' : 'সিগন্যাল পাঠান (Send Signal)'}</span>
          </button>
        </form>
      )}
    </div>
  );
}

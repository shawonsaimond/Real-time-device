import React, { useState } from 'react';
import { Device } from '../types';
import { Terminal, Copy, Check, Info, FileCode, Cpu, ShieldAlert, Pocket } from 'lucide-react';

interface CompanionSetupProps {
  devices: Device[];
  appUrl: string;
}

export default function CompanionSetup({ devices, appUrl }: CompanionSetupProps) {
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(devices[0] || null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // If devices lists change, update selected device
  React.useEffect(() => {
    if (devices.length > 0 && !selectedDevice) {
      setSelectedDevice(devices[0]);
    }
  }, [devices, selectedDevice]);

  const activeToken = selectedDevice ? selectedDevice.token : "TOK-ANDROID-XXXX";
  const apiEndpoint = `${appUrl || 'http://localhost:3000'}`;

  const pythonScript = `#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import time
import json
import subprocess
import requests

TOKEN = "${activeToken}"
API_URL = "${apiEndpoint}/api/events"

def get_call_state():
    try:
        out = subprocess.check_output(["adb", "shell", "dumpsys", "telephony.registry"], stderr=subprocess.DEVNULL)
        import re
        m = re.search(rb"mCallState=(\\d+)", out)
        if m:
            state_int = int(m.group(1))
            return {0: "idle", 1: "ringing", 2: "offhook"}.get(state_int, "idle")
    except Exception:
        pass
    return "idle"

print("[*] ADB Companion sync started using device token ${activeToken}")
print("[*] Forwarding events to: ${apiEndpoint}")

last_state = "idle"
while True:
    try:
        # Syncing active phone state
        state = get_call_state()
        if state != last_state:
            print(f"[+] Call state changed to {state}")
            requests.post(API_URL, json={
                "token": TOKEN,
                "type": "call",
                "app": "Phone",
                "title": "Call State Changed",
                "text": f"Your mobile device is now {state.upper()}",
                "metadata": {"callState": state}
            }, timeout=5)
            last_state = state
    except Exception as e:
        print(f"Sync error: {e}")
    time.sleep(2)
`;

  const curlCommand = `curl -X POST "${apiEndpoint}/api/events" \\
  -H "Content-Type: application/json" \\
  -d '{
    "token": "${activeToken}",
    "type": "notification",
    "app": "WhatsApp",
    "title": "Abul Kashem",
    "text": "শাওন ভাই, প্রজেক্ট কমপ্লিট! ড্যাশবোর্ডে ডাটা যাচ্ছে।"
  }'`;

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2500);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
      <div className="flex items-center gap-2 mb-4">
        <span className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
          <Terminal className="w-5 h-5" />
        </span>
        <div>
          <h3 className="font-display font-semibold text-slate-800 text-lg">ডিভাইস কানেকশন গাইডলাইন (Connection Assistant)</h3>
          <p className="text-xs text-slate-500">আপনার নিজস্ব রিয়েল ডিভাইস কানেক্ট করার সহজ পদ্ধতি</p>
        </div>
      </div>

      {devices.length === 0 ? (
        <div className="bg-amber-50 border border-amber-100 text-amber-800 text-xs p-4 rounded-xl flex items-start gap-2.5">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">ডিভাইস রেজিস্টার করা নেই</p>
            <p className="mt-1">কাস্টম স্ক্রিপ্ট জেনারেট করার জন্য ড্যাশবোর্ড থেকে প্রথমে আপনার স্মার্টফোন বা পিসি রেজিস্টার করুন। নিচের গাইডলাইনটি ডেমো টোকেন দেখাচ্ছে।</p>
          </div>
        </div>
      ) : (
        <div className="mb-4">
          <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">টোকেন ফিল্টার করুন:</label>
          <div className="flex gap-2 flex-wrap">
            {devices.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedDevice(d)}
                className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-all cursor-pointer ${
                  selectedDevice?.id === d.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {d.name} ({d.os.toUpperCase()})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Guide steps */}
      <div className="space-y-6 mt-4">
        {/* Step 1 */}
        <div className="relative pl-6 border-l-2 border-slate-100 pb-1">
          <span className="absolute -left-[11px] top-0 flex items-center justify-center w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-bold text-2xs">
            1
          </span>
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">কমান্ড লাইন টেস্ট (cURL Test)</h4>
          <p className="text-xs text-slate-500 mb-2">
            আপনার ড্যাশবোর্ড API কাজ করছে কিনা তা দেখতে নিচের cURL স্ক্রিপ্টটি কপি করে টার্মিনালে রান করুন:
          </p>
          <div className="relative bg-slate-900 rounded-xl p-3 text-2xs font-mono text-indigo-200 overflow-x-auto whitespace-pre">
            <button
              onClick={() => handleCopy(curlCommand, 'curl')}
              className="absolute right-2 top-2 p-1.5 bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
              title="Copy cURL"
            >
              {copiedText === 'curl' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            {curlCommand}
          </div>
        </div>

        {/* Step 2 */}
        <div className="relative pl-6 border-l-2 border-slate-100 pb-1">
          <span className="absolute -left-[11px] top-0 flex items-center justify-center w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-bold text-2xs">
            2
          </span>
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">Python ADB স্ক্রিপ্ট সংযোগ (Local Python Client)</h4>
          <p className="text-xs text-slate-500 mb-2">
            আপনার ফোনটিকে USB ক্যাবল দ্বারা পিসিতে যুক্ত করে ADB এর মাধ্যমে রিয়েল-টাইমে নোটিফিকেশন সিঙ্ক করতে Python স্ক্রিপ্টটি ব্যবহার করুন:
          </p>
          <div className="relative bg-slate-900 rounded-xl p-3 text-2xs font-mono text-emerald-400 max-h-56 overflow-y-auto whitespace-pre">
            <button
              onClick={() => handleCopy(pythonScript, 'py')}
              className="absolute right-3 top-3 p-1.5 bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
              title="Copy Python Script"
            >
              {copiedText === 'py' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            {pythonScript}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-2xs text-slate-500">
            <Info className="w-3.5 h-3.5 text-indigo-500" />
            <span>প্রজেক্টের রুট ডিরেক্টরিতে <code>companion_monitor.py</code> ফাইলটি ইতিমধ্যেই তৈরি করা আছে, সেটি সরাসরি রান করতে পারেন।</span>
          </div>
        </div>

        {/* Step 3 */}
        <div className="relative pl-6">
          <span className="absolute -left-[11px] top-0 flex items-center justify-center w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-bold text-2xs">
            3
          </span>
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">Android Companion App তৈরি (Kotlin/Java Guide)</h4>
          <p className="text-xs text-slate-500">
            সম্পূর্ণ ওয়্যারলেস নোটিফিকেশন ব্রডকাস্টার তৈরি করার জন্য একটি এন্ড্রয়েড অ্যাপে <code>NotificationListenerService</code> এবং <code>TelephonyManager</code> ক্লাস ব্যবহার করুন যা ব্যাকগ্রাউন্ডে যেকোনো SMS বা ইনকামিং কল ক্যাপচার করে POST রিকোয়েস্টে ডাটা পাঠাবে।
          </p>
          <div className="mt-2.5 bg-indigo-50 border border-indigo-100 text-indigo-950 p-3 rounded-xl flex gap-2 items-center">
            <Cpu className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="text-xs font-semibold">
              এন্ড্রয়েড ডিভাইস সিকিউরিটি মডেল রিয়েল ডাটা বাইরে পাঠাতে উচ্চ সিকিউরিটি পারমিশন রিকোয়েস্ট করে থাকে।
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

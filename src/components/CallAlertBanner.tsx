import React from 'react';
import { LogEvent } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, PhoneOff, VolumeX, ShieldAlert, Sparkles } from 'lucide-react';

interface CallAlertBannerProps {
  activeCall: LogEvent | null;
  onRejectCall: (event: LogEvent) => void;
  onAcceptCall: (event: LogEvent) => void;
}

export default function CallAlertBanner({ activeCall, onRejectCall, onAcceptCall }: CallAlertBannerProps) {
  if (!activeCall) return null;

  const callerName = activeCall.title || "Unknown Caller";
  const callerNumber = activeCall.metadata?.number || "No number";

  return (
    <AnimatePresence>
      <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4 pointer-events-auto">
        <motion.div
          initial={{ opacity: 0, y: -50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          className="bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-800 p-5 overflow-hidden relative"
        >
          {/* Animated decorative ring ripple */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none w-72 h-72">
            <div className="w-full h-full border border-amber-500/10 rounded-full animate-ping duration-1000" />
          </div>

          <div className="flex items-center gap-4 relative z-10">
            {/* Phone Icon with Pulsing Effect */}
            <div className="relative">
              <span className="absolute inset-0 rounded-full bg-amber-500/20 animate-ping" />
              <div className="w-12 h-12 bg-amber-500 text-slate-900 rounded-full flex items-center justify-center shadow-lg shadow-amber-500/30">
                <Phone className="w-5 h-5 animate-bounce" />
              </div>
            </div>

            {/* Caller metadata */}
            <div className="flex-1">
              <span className="text-2xs font-bold text-amber-500 tracking-widest uppercase flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> লাইভ ইনকামিং কল সিগন্যাল
              </span>
              <h4 className="text-base font-semibold text-slate-100 truncate mt-0.5">
                {callerName}
              </h4>
              <p className="text-xs text-slate-400 font-mono">
                {callerNumber} ({activeCall.deviceName})
              </p>
            </div>
          </div>

          {/* Prompt action buttons */}
          <div className="flex gap-2.5 mt-4 relative z-10">
            <button
              onClick={() => onRejectCall(activeCall)}
              className="flex-1 py-2 px-3 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-rose-50 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" />
              <span>কল রিজেক্ট (Decline)</span>
            </button>
            <button
              onClick={() => onAcceptCall(activeCall)}
              className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-emerald-50 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer"
            >
              <Phone className="w-4 h-4" />
              <span>কল রিসিভ (Answer)</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

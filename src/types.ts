export interface Device {
  id: string;
  name: string;
  os: 'android' | 'ios' | 'windows' | 'macos' | 'linux';
  token: string;
  lastActive: string;
  status: 'active' | 'inactive';
}

export interface LogEvent {
  id: string;
  deviceId: string;
  deviceName: string;
  deviceOs: string;
  type: 'notification' | 'call' | 'sms' | 'system';
  app: string;
  title: string;
  text: string;
  timestamp: string;
  metadata?: {
    package?: string;
    sender?: string;
    duration?: number;
    number?: string;
    callState?: 'ringing' | 'offhook' | 'idle';
  };
}

export interface ConsoleStats {
  devicesCount: number;
  activeDevicesCount: number;
  notificationsCount: number;
  callsCount: number;
  smsCount: number;
  totalEvents: number;
}

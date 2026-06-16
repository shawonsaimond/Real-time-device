import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

interface Device {
  id: string;
  name: string;
  os: 'android' | 'ios' | 'windows' | 'macos' | 'linux';
  token: string;
  lastActive: string;
  status: 'active' | 'inactive';
}

interface LogEvent {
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
    sender?: string;
    duration?: number;
    number?: string;
    callState?: 'ringing' | 'offhook' | 'idle';
  };
}

// Memory databases
let devices: Device[] = [
  {
    id: "dev-pixel-8",
    name: "My Pixel 8 Pro",
    os: "android",
    token: "TOK-PXL8-4923",
    lastActive: new Date().toISOString(),
    status: "active"
  },
  {
    id: "dev-macbook",
    name: "MacBook Pro M3",
    os: "macos",
    token: "TOK-MBP3-8822",
    lastActive: new Date(Date.now() - 3600000).toISOString(),
    status: "inactive"
  }
];

let events: LogEvent[] = [
  {
    id: "evt-1",
    deviceId: "dev-pixel-8",
    deviceName: "My Pixel 8 Pro",
    deviceOs: "android",
    type: "sms",
    app: "Google Messages",
    title: "+1 (555) 019-2834",
    text: "Your verification code is 492-108. It expires in 10 minutes.",
    timestamp: new Date(Date.now() - 120000).toISOString(),
    metadata: {
      sender: "+1 (555) 019-2834"
    }
  },
  {
    id: "evt-2",
    deviceId: "dev-pixel-8",
    deviceName: "My Pixel 8 Pro",
    deviceOs: "android",
    type: "notification",
    app: "WhatsApp",
    title: "Sujon (Group: Coding Geniuses)",
    text: "Guys, I deployed the node server! Please check the dashboard at http://localhost:3000 to see the real-time device feed.",
    timestamp: new Date(Date.now() - 300000).toISOString(),
    metadata: {
      sender: "Sujon"
    }
  },
  {
    id: "evt-3",
    deviceId: "dev-pixel-8",
    deviceName: "My Pixel 8 Pro",
    deviceOs: "android",
    type: "call",
    app: "Phone",
    title: "Unknown Caller",
    text: "Missed Call: +1 (555) 948-2831",
    timestamp: new Date(Date.now() - 900000).toISOString(),
    metadata: {
      number: "+1 (555) 948-2831",
      duration: 0,
      callState: "idle"
    }
  },
  {
    id: "evt-4",
    deviceId: "dev-macbook",
    deviceName: "MacBook Pro M3",
    os: "macos",
    type: "system",
    app: "Terminal",
    title: "Battery Warning",
    text: "Battery capacity is below 15%. Connect to a power source.",
    timestamp: new Date(Date.now() - 1800000).toISOString()
  }
] as any[];

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Simple Request Logging Middleware to debug API requests
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] Receive: ${req.method} ${req.url}`);
    next();
  });

  // API: Health Check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // API: Get status counters
  app.get("/api/status", (req, res) => {
    const activeCount = devices.filter(d => d.status === 'active').length;
    res.json({
      devicesCount: devices.length,
      activeDevicesCount: activeCount,
      notificationsCount: events.filter(e => e.type === 'notification').length,
      callsCount: events.filter(e => e.type === 'call').length,
      smsCount: events.filter(e => e.type === 'sms').length,
      totalEvents: events.length
    });
  });

  // API: List Devices
  app.get("/api/devices", (req, res) => {
    res.json(devices);
  });

  // API: Register Device
  app.post("/api/devices/register", (req, res) => {
    const { name, os } = req.body;
    if (!name || !os) {
      return res.status(400).json({ error: "Missing name or os parameter." });
    }

    const cleanedOs = (os || "").toLowerCase();
    const validOs = ['android', 'ios', 'windows', 'macos', 'linux'].includes(cleanedOs) ? cleanedOs : 'android';

    const token = `TOK-${validOs.toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newDevice: Device = {
      id: `dev-${Math.floor(Math.random() * 1000000)}`,
      name,
      os: validOs as any,
      token,
      lastActive: new Date().toISOString(),
      status: "active"
    };

    devices.push(newDevice);

    // Write a system logs event
    events.unshift({
      id: `evt-sys-${Date.now()}`,
      deviceId: newDevice.id,
      deviceName: newDevice.name,
      deviceOs: newDevice.os,
      type: "system",
      app: "System",
      title: "Device Registered",
      text: `Connected new device '${newDevice.name}' (${newDevice.os.toUpperCase()}) with token: ${token}`,
      timestamp: new Date().toISOString()
    });

    res.status(201).json(newDevice);
  });

  // API: List Events
  app.get("/api/events", (req, res) => {
    const { type, deviceId } = req.query;
    let filtered = [...events];

    if (type) {
      filtered = filtered.filter(e => e.type === type);
    }
    if (deviceId) {
      filtered = filtered.filter(e => e.deviceId === deviceId);
    }

    res.json(filtered);
  });

  // API: Clear Logs
  app.delete("/api/events/clear", (req, res) => {
    events = [];
    res.json({ success: true, message: "Cleared all synchronized events." });
  });

  // API: Post Real Events (from Python client or ADB)
  app.post("/api/events", (req, res) => {
    const { token, type, app, title, text, metadata } = req.body;

    if (!token) {
      return res.status(401).json({ error: "Unauthorized. Missing device token." });
    }

    // Find device
    const deviceIndex = devices.findIndex(d => d.token === token);
    if (deviceIndex === -1) {
      return res.status(404).json({ error: "No companion device matches this token." });
    }

    const device = devices[deviceIndex];
    
    // Update heartbeat
    device.lastActive = new Date().toISOString();
    device.status = "active";

    const validTypes = ['notification', 'call', 'sms', 'system'];
    const eventType = validTypes.includes(type) ? type : 'notification';

    const newEvent: LogEvent = {
      id: `evt-${Date.now()}-${Math.floor(Math.random()*1000)}`,
      deviceId: device.id,
      deviceName: device.name,
      deviceOs: device.os,
      type: eventType as any,
      app: app || "System",
      title: title || "New Notification",
      text: text || "",
      timestamp: new Date().toISOString(),
      metadata: metadata || {}
    };

    events.unshift(newEvent);

    // Keep events array within bounds (max 300) to optimize performance
    if (events.length > 300) {
      events = events.slice(0, 300);
    }

    res.status(201).json({ success: true, event: newEvent });
  });

  // API: Simulate Companion event directly from Web UI
  app.post("/api/events/simulate", (req, res) => {
    const { deviceId, type, app, title, text, metadata } = req.body;
    
    const device = devices.find(d => d.id === deviceId);
    if (!device) {
      return res.status(404).json({ error: "Device not found." });
    }

    device.lastActive = new Date().toISOString();
    device.status = "active";

    const newEvent: LogEvent = {
      id: `evt-${Date.now()}`,
      deviceId: device.id,
      deviceName: device.name,
      deviceOs: device.os,
      type: type || 'notification',
      app: app || 'Simulator',
      title: title || 'Simulated Activity',
      text: text || 'This is a simulated message.',
      timestamp: new Date().toISOString(),
      metadata: metadata || {}
    };

    events.unshift(newEvent);

    if (events.length > 300) {
      events = events.slice(0, 300);
    }

    res.status(211).json({ success: true, event: newEvent });
  });

  // Catch-all API Route: Returning a clean JSON 404 error instead of falling back to SPA HTML
  app.all('/api/*', (req, res) => {
    console.log(`[HTTP 404] API route not found: ${req.method} ${req.url}`);
    res.status(404).json({ error: `API route not found: ${req.method} ${req.url}` });
  });

  const distPath = path.join(process.cwd(), 'dist');
  const hasDist = fs.existsSync(distPath) && fs.existsSync(path.join(distPath, 'index.html'));

  // Use Vite middleware in development or if dist folder is not found/incomplete
  if (process.env.NODE_ENV !== "production" || !hasDist) {
    console.log(`[SERVER_MODE] Starting server in development mode. HMR/Vite middleware enabled (hasDist: ${hasDist})`);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log(`[SERVER_MODE] Starting server in production mode serving static assets from ${distPath}`);
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
Device Monitor Companion Client (ADB + HTTP)
--------------------------------------------------
This script runs on your computer and synchronized notifications, messages, and calls
from your USB-connected Android phone to the 'Device Sync Console' web application.

Prerequisites:
1. Python 3.x with 'requests' package installed:  pip install requests
2. Android SDK Platform Tools (ADB) installed and added to PATH.
3. USB Debugging enabled on your Android phone.

Usage:
  python3 companion_monitor.py --token <YOUR_DEVICE_TOKEN> --url <DASHBOARD_URL>

Example:
  python3 companion_monitor.py --token TOK-ANDROID-1234 --url http://localhost:3000
"""

import os
import re
import sys
import time
import json
import argparse
import subprocess

# Simple colored outputs
class Colors:
    HEADER = '\033[95m'
    BLUE = '\033[94m'
    GREEN = '\033[92m'
    WARNING = '\033[93m'
    FAIL = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'

def log_info(msg):
    print(f"{Colors.BLUE}[INFO]{Colors.ENDC} {msg}")

def log_success(msg):
    print(f"{Colors.GREEN}[SUCCESS]{Colors.ENDC} {msg}")

def log_warn(msg):
    print(f"{Colors.WARNING}[WARN]{Colors.ENDC} {msg}")

def log_error(msg):
    print(f"{Colors.FAIL}[ERROR]{Colors.ENDC} {msg}")

def run_adb(cmd_list):
    """Executes an ADB command and returns decoded stdout string."""
    try:
        result = subprocess.run(
            ["adb"] + cmd_list,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            check=True
        )
        return result.stdout.decode("utf-8", errors="replace")
    except FileNotFoundError:
        log_error("ADB executable not found. Please install Android Platform Tools & add as environment variable 'adb'.")
        sys.exit(1)
    except subprocess.CalledProcessError as e:
        stderr_text = e.stderr.decode("utf-8", errors="replace").strip()
        log_warn(f"ADB command 'adb {' '.join(cmd_list)}' failed: {stderr_text}")
        return None

def check_devices():
    """Verify if any Android device is authorized and connected over USB debugging."""
    output = run_adb(["devices"])
    if not output:
        return False
    
    lines = output.strip().split("\n")[1:]
    devices = []
    for line in lines:
        if not line.strip():
            continue
        parts = line.split()
        if len(parts) >= 2:
            serial, state = parts[0], parts[1]
            devices.append((serial, state))
            
    if not devices:
        log_warn("No connected device found. Please plug in your phone and enable USB Debugging.")
        return False
    
    for serial, state in devices:
        if state == "unauthorized":
            log_warn(f"Device '{serial}' is unauthorized. Look at your phone Screen and click 'Allow USB Debugging'.")
        elif state == "device":
            log_success(f"Connected to Android Device: {serial}")
            return True
    return False

def pull_and_parse_notifications():
    """Reads notification dumpsys and extracts key notifications."""
    raw_dump = run_adb(["shell", "dumpsys", "notification"])
    if not raw_dump:
        return []

    # Regex patterns to parse Android Notification Shade records
    # Package name: e.g. pkg=com.whatsapp
    # Message titles are typically embedded in extra arrays like android.title or android.text
    records = []
    
    # We strip down the notification record patterns. In newer android versions, dumpsys contains blocks:
    # NotificationRecord{... pkg=com.whatsapp user=0 ...}
    #   extras={
    #     android.title=String (Sujon)
    #     android.text=String (How are you?)
    #   }
    
    # Let's write an efficient block parser
    current_pkg = None
    current_title = None
    current_text = None
    in_extras = False
    
    lines = raw_dump.splitlines()
    for line in lines:
        line_str = line.strip()
        
        # Parse package start
        # e.g., "NotificationRecord{43da81a pkg=com.whatsapp id=102 tag=null"
        pkg_match = re.search(r"NotificationRecord\{.*?pkg=(.*?)\s", line_str)
        if pkg_match:
            # If we had a previous completed notification, we store it later.
            # For simplicity, we search for titles inside this block
            current_pkg = pkg_match.group(1)
            current_title = None
            current_text = None
            in_extras = False
            continue
            
        if "extras={" in line_str:
            in_extras = True
            continue
            
        if in_extras:
            if line_str == "}":
                # End of extras, save what we captured
                if current_pkg and (current_title or current_text):
                    records.append({
                        "package": current_pkg,
                        "title": current_title or "App Notification",
                        "text": current_text or "No message content"
                    })
                in_extras = False
                continue
                
            # Extract fields inside extras
            title_match = re.search(r"android\.title=String\s*\((.*?)\)", line_str)
            text_match = re.search(r"android\.text=String\s*\((.*?)\)", line_str)
            
            if title_match:
                current_title = title_match.group(1)
            if text_match:
                current_text = text_match.group(1)
                
    return records

def check_call_state():
    """Detects if there is an active telephony call state using dumpsys telephony."""
    # Often, voice call states can be parsed out of dumpsys telephony.registry
    # Look for mCallState (0=idle, 1=ringing, 2=offhook/active)
    output = run_adb(["shell", "dumpsys", "telephony.registry"])
    if not output:
        return None
        
    m = re.search(r"mCallState=(\d+)", output)
    if m:
        state_int = int(m.group(1))
        states = {0: "idle", 1: "ringing", 2: "offhook"}
        return states.get(state_int, "idle")
    return None

def main():
    parser = argparse.ArgumentParser(description="Synchronize notifications from your Android device to the Web Console.")
    parser.add_argument("--token", required=True, help="Security authorization Token from your web applet dashboard.")
    parser.add_argument("--url", default="http://localhost:3000", help="Root URL where the Device Sync Console is hosted.")
    parser.add_argument("--poll", type=float, default=2.0, help="Poll interval in seconds (default: 2.0).")
    
    args = parser.parse_args()
    
    # Check if requests library is installed locally
    try:
        import requests
    except ImportError:
        log_error("The 'requests' module is missing. Please run: pip install requests")
        sys.exit(1)

    print(f"\n{Colors.BOLD}{Colors.HEADER}=== Device Companion Sync Client ==={Colors.ENDC}")
    log_info(f"Connecting to Panel at: {args.url}")
    log_info(f"Using Token: {args.token}")
    
    # Warm up device
    if not check_devices():
        log_warn("Waiting for dynamic devices... Ensure USB debugging is enabled.")
    
    seen_notifications = set()
    last_call_state = "idle"
    
    log_success("Sync client active. Listening to device broadcasts...")
    
    while True:
        try:
            # 1. Check current call state
            call_state = check_call_state()
            if call_state and call_state != last_call_state:
                log_info(f"Telephony Call State updated: {call_state.upper()}")
                
                # Report event to web app
                payload = {
                    "token": args.token,
                    "type": "call",
                    "app": "Phone",
                    "title": "Call State Changed",
                    "text": f"Your device is now: {call_state.upper()}",
                    "metadata": {
                        "callState": call_state
                    }
                }
                
                try:
                    r = requests.post(f"{args.url}/api/events", json=payload, timeout=5)
                    if r.status_code == 201:
                        log_success(f"Synchronized call state event of state: {call_state}")
                except Exception as ex:
                    log_error(f"Failed to post call state: {ex}")
                    
                last_call_state = call_state

            # 2. Check for notifications
            notifs = pull_and_parse_notifications()
            for n in notifs:
                # Hash simple composite to ignore duplicates
                notif_hash = f"{n['package']}|{n['title']}|{n['text']}"
                if notif_hash not in seen_notifications:
                    seen_notifications.add(notif_hash)
                    
                    appName = n['package'].split('.')[-1].capitalize()
                    log_success(f"New Notification in Phone: [{appName}] {n['title']}: {n['text']}")
                    
                    # Relay to Dashboard API
                    payload = {
                        "token": args.token,
                        "type": "notification",
                        "app": appName,
                        "title": n['title'],
                        "text": n['text'],
                        "metadata": {
                            "package": n['package']
                        }
                    }
                    
                    try:
                        requests.post(f"{args.url}/api/events", json=payload, timeout=5)
                    except Exception as ex:
                        log_error(f"Cannot dispatch message: {ex}")

            time.sleep(args.poll)
            
        except KeyboardInterrupt:
            print("\n")
            log_info("Synchronization terminated by user. Exiting Client safely.")
            break
        except Exception as e:
            log_error(f"Runtime iteration exception: {e}")
            time.sleep(5)

if __name__ == "__main__":
    main()

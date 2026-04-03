import time
import signal
import sys
import threading
from gpiozero import Button
from spatial_tracker import RoverAI

# Configuration
TOGGLE_SWITCH_PIN = 26  # Default GPIO pin for "AI Pilot" switch
AI_PILOT_MODE = False

def signal_handler(sig, frame):
    print("\n🛑 Shutting down AI Rover...")
    sys.exit(0)

def toggle_ai_pilot():
    global AI_PILOT_MODE
    AI_PILOT_MODE = not AI_PILOT_MODE
    status = "ENGAGED" if AI_PILOT_MODE else "DISENGAGED"
    print(f"🤖 AI Pilot: {status}")

def main():
    signal.signal(signal.SIGINT, signal_handler)
    
    print("🚀 AI Rover Core System Initializing...")
    
    # Setup hardware switch
    try:
        ai_switch = Button(TOGGLE_SWITCH_PIN)
        ai_switch.when_pressed = toggle_ai_pilot
        ai_switch.when_released = toggle_ai_pilot
    except Exception as e:
        print(f"⚠️ Warning: Could not initialize GPIO {TOGGLE_SWITCH_PIN}. (Wait for Pi 5!)")

    # Initialize AI Pipeline
    rover_ai = RoverAI()
    
    print("📡 Monitoring Sensors...")
    
    while True:
        if AI_PILOT_MODE:
            # Run AI Tracking & Obstacle Avoidance logic
            rover_ai.process_frame()
        else:
            # Standby mode
            time.sleep(0.5)

if __name__ == "__main__":
    main()

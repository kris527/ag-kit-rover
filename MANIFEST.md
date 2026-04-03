# Project Manifest: Simplified AI Rover

This manifest documents the "Simplified Version" of the AI Rover project as of March 2026. This setup is optimized for high-performance AI tracking and obstacle avoidance while maintaining a minimal, rugged hardware footprint.

## 🏰 Core Hardware (The "Ag-Kit" Build)

- **Main Computer**: Raspberry Pi 5 (8GB RAM) - *CanaKit Essentials Case*
- **Vision Processor**: Luxonis OAK-D Lite (Auto-Focus)
- **Power System**: 4S 5000mAh LiPo (14.8V) ➔ 5V/5A USB-C Buck Converter
- **Engage System**: Industrial Toggle Switch (GPIO 26 "AI Pilot" signal)
- **Chassis Hardware**: 1/4"-20 Threaded Inserts (for Monopods), M6x100mm Pillar Standoffs, and 100mm Omni Wheels (14041) with 5mm Aluminum Hubs

## 🧠 Software Stack

- **OS**: Raspberry Pi OS (Bookworm/Debian 12)
- **AI Framework**: Luxonis DepthAI (Spatial MobileNetSSD)
- **Core Logic**: Python 3.11+ via Virtual Environment
- **Dashboard**: Vite-powered Mission Control (React/TS with Glassmorphism)

## 📁 Repository Structure

- `main.py`: Top-level GPIO and state controller.
- `spatial_tracker.py`: DepthAI pipeline and 3-zone spatial logic.
- `setup_pi.sh`: Automatic system-wide configuration script.
- `dashboard/`: Premium monitoring interface.

---

> [!NOTE]
> This configuration has been "Saved for Future" as the reference simplified build. 
> To replicate this build, use the `HARDWARE.md` links and the `setup_pi.sh` script.

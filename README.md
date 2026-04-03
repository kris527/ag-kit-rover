# AI_ROVER // MISSION_CONTROL

A high-performance, spatial AI-driven robotics platform built with Raspberry Pi 5 and Luxonis OAK-D Lite. This project focus on **Simplified Hardware** and **Advanced AI Autonomy**.

```mermaid
graph TD
    A[Raspberry Pi 5] <--> B[OAK-D Lite Vision]
    A <--> C[Mission Control Dashboard]
    A <--> D[Industrial Toggle Switch]
    E[4S 5000mAh Battery] --> F[5V 5A Buck Converter]
    F --> A
    B -- "Stereo Depth & Neural Inference" --> A
    D -- "AI Pilot Engage/Disengage" --> A
```

---

## 🚀 Quick Start

1.  **Hardware Procurement**: Refer to [HARDWARE.md](./HARDWARE.md) for the full Amazon shopping list.
2.  **System Setup**:
    ```bash
    bash setup_pi.sh
    ```
3.  **Run Mission**:
    ```bash
    source venv/bin/activate
    python3 main.py
    ```

## 🧠 Core Software Suite
- **[main.py](./main.py)**: The central controller that handles the physical "AI Pilot" master switch.
- **[spatial_tracker.py](./spatial_tracker.py)**: DepthAI spatial detection and 3-zone obstacle avoidance logic.
- **[Dashboard](./dashboard/)**: A premium Vite-powered Mission Control interface for real-time telemetry.

---

## 🛠️ Project Goals

The "Simplified Version" prioritized a low-overhead, rugged hardware footprint while maximizing the spatial awareness capabilities of the OAK-D Lite. Our focus is on:
1.  **3D Spatial Tracking**: Avoiding objects in real-time using depth data.
2.  **Mission Control**: High-fidelity telemetry and monitoring for human oversight.
3.  **AI Pilot Override**: An industrial physical toggle for immediate manual control.

---

> [!NOTE]
> This project is designed for use within **Cursor IDE**. Make sure to open this directory as your active workspace for full AI integration and telemetry indexing.

# AI Rover Hardware Components

This document lists the essential hardware components for the AI Pilot / Obstacle Avoidance Rover.

### **🛒 Amazon Shopping List**

| Item | Component | Link | Price (Est.) | Included |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Raspberry Pi 5 (8GB) Kit** | [CanaKit Starter Essentials](https://www.amazon.com/CanaKit-Raspberry-Essentials-Starter-Kit/dp/B0CVQT445P) | ~$189.97 | Pi 5 8GB, Protective Case + Fan, 45W PSU, 32GB SD Card |
| **2** | **AI Camera** | [Luxonis OAK-D Lite (AF)](https://www.amazon.com/Luxonis-Oak-D-Lite-Auto-Focus-Robotics-Camera/dp/B09T5FY68V) | ~$244.99 | Depth camera with Auto-Focus |
| **3** | **Big Battery** | [HRB 4S 5000mAh LiPo](https://www.amazon.com/HRB-5000mAh-Connector-Airplane-Helicopter/dp/B06XK8WWX1) | ~$38.99 | 14.8V battery (XT60 Connector) |
| **4** | **Power Converter** | [5V 5A USB-C Buck Converter](https://www.amazon.com/Klnuoxj-Converter-Interface-Waterproof-Compatible/dp/B0CRVW7N2J) | ~$17.99 | Safely powers the Pi 5 from the LiPo |
| **5** | **Mounting Hardware** | [1/4"-20 Threaded Inserts](https://www.amazon.com/Twidec-80PCS-Threaded-Furniture-Screw-Assortment/dp/B0CN2VDHDB) | ~$10.99 | To bolt cameras/monopods to wood |
| **6** | **"AI Pilot" Switch** | [Industrial Toggle Switch](https://www.amazon.com/Joinfworld-Marine-Toggle-Waterproof-Weatherproof/dp/B09SCXKKY2) | ~$9.99 | Heavy duty physical toggle (30A) |
| **7** | **Pillar Standoffs** | [PATIKIL M6x100mm Standoffs (10-Pack)](https://www.amazon.com/PATIKIL-Stainless-Extension-Quadcopter-Assortment/dp/B0DX785YH4) | ~$24.79 | M6 Thread, 100mm Pillar (6 needed) |
| **8** | **Omni Wheels (100mm)** | [100mm Double Plastic Omni Wheel (14041)](https://www.amazon.com/Double-Wheels-Turning-Faster-Racing/dp/B0CMBGKNXS/) | ~$45.99 | 100mm model (Need 4 for full omni drive) |
| **9** | **Mounting Hubs (5mm)** | [Universal Aluminum 5mm Mounting Hub](https://www.amazon.com/Befenybay-Coupling-Universal-Aluminum-MOUNTING/dp/B0B27VW8MJ/) | ~$12.99 | Connects 14041 wheel to 5mm motor shaft |

---

### **Physical Build Notes**

- **Chassis**: The 1/4"-20 inserts allow for high-strength mounting on a wooden frame. Use the included drill bit in the insert kit.
- **Power**: The buck converter must be wired correctly: 
    - Input: 14.8V from the LiPo (use an XT60 to bare wire connector).
    - Output: 5V USB-C directly to the Pi 5.
- **Switch Wiring**: Connect the toggle switch inline between the LiPo and the buck converter (Main Power Cutoff) OR connect it to GPIO 26 + Ground to use as a "Software Engage" signal.
- **Standoffs**: These 100mm pillars are used as structural supports or to elevate your camera mount. Since they are M6, ensure your threaded inserts or mounting holes are sized correctly (M6) or use the M5 version if preferred.

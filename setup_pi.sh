#!/bin/bash
# AI Rover Setup Script for Raspberry Pi 5

echo "🚀 Starting AI Rover Setup..."

# 1. Update and install system dependencies
sudo apt update
sudo apt install -y python3-pip python3-venv libopencv-dev python3-opencv

# 2. Add udev rules for OAK-D Lite
echo "🔧 Configuring udev rules for OAK-D..."
echo 'SUBSYSTEM=="usb", ATTRS{idVendor}=="03e7", MODE="0666"' | sudo tee /etc/udev/rules.d/80-movidius.rules
sudo udevadm control --reload-rules
sudo udevadm trigger

# 3. Create Virtual Environment
echo "📦 Creating Python virtual environment..."
python3 -m venv venv
source venv/bin/activate

# 4. Install Python dependencies
echo "🐍 Installing Python dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

echo "✅ Setup Complete! To start the rover, run: source venv/bin/activate && python3 main.py"

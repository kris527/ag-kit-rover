/**
 * ALIGNED ROVER - COMPLETE CONTROL SYSTEM
 * Motor Math, Command Throttler, Safety Heartbeat
 * 
 * For: 17HM19-2004S (0.9° high-torque motors)
 * Controller: MKS DLC32 MAX (S3)
 * Protocol: G-Code via WebSocket
 * 
 * Usage:
 *   const rover = new AlignedRoverController('rover.local', 81);
 *   rover.updateJoystick(x, y, z);
 */

class AlignedRoverController {
    // ========================================================================
    // MOTOR MATH - Calculated for 17HM19-2004S
    // ========================================================================
    
    static MOTOR_MATH = {
        // Motor: 0.9° per full step (400 full steps/rev)
        stepAngle: 0.9,
        stepsPerRevolution: 400,
        /** 1/16 or 1/32 on the driver DIP/MS pins; 32 reduces stutter at slow cinematic F. */
        microstepping: 32,
        
        // Pulley: GT2 20-tooth
        pulleyTeeth: 20,
        beltPitch: 2,
        pulleyCircumference: 40,  // 20 teeth × 2mm
        
        // Calculation
        get stepsPerMM() {
            const microstepsPerRev = this.stepsPerRevolution * this.microstepping;
            return microstepsPerRev / this.pulleyCircumference;
        },
        
        // For FluidNC: match $100–$102 to this value after setting hardware microsteps (32→320, 16→160).
        get fluidncSettings() {
            const steps = this.stepsPerMM.toFixed(3);
            return { $100: steps, $101: steps, $102: steps };
        }
    };
    
    // ========================================================================
    // CONSTRUCTOR
    // ========================================================================
    
    constructor(host = 'rover.local', port = 81, options = {}) {
        // Connection
        this.host = host;
        this.port = port;
        this.ws = null;
        this.isConnected = false;
        
        // Command Throttler
        this.throttler = {
            sendInterval: options.sendInterval || 50,
            movementThreshold: options.movementThreshold || 0.1,
            lastX: 0,
            lastY: 0,
            lastZ: 0,
            lastSendTime: 0,
            commandsSent: 0,
            commandsThrottled: 0
        };
        
        // Heartbeat Safety
        this.heartbeat = {
            timeout: options.timeout || 400,
            checkInterval: options.checkInterval || 100,
            lastBeat: Date.now(),
            isMonitoring: false,
            emergencyTriggered: false,
            monitoringLoop: null
        };
        
        // UI Callbacks
        this.callbacks = {
            onConnect: options.onConnect || (() => {}),
            onDisconnect: options.onDisconnect || (() => {}),
            onHeartbeat: options.onHeartbeat || (() => {}),
            onTimeout: options.onTimeout || (() => {}),
            onReconnect: options.onReconnect || (() => {}),
            onStatusUpdate: options.onStatusUpdate || (() => {})
        };
        
        // Logging
        this.verbose = options.verbose !== false;

        /** Parsed from FluidNC / GRBL status lines and [MSG:…] telemetry (Lubbock dashboard). */
        this.telemetry = {
            batteryVolts: null,
            motorTempC: null
        };

        this._statusPollInterval = null;
        
        // ====================================================================
        // LERP SMOOTHING
        // ====================================================================
        // Applies a simple exponential smoothing to the commanded position
        // so G-Code feels like a heavy cinema dolly.
        this.smoothingAlpha = typeof options.smoothingAlpha === 'number'
            ? options.smoothingAlpha
            : 0.07;
        this._smoothed = {
            x: null,
            y: null,
            z: null
        };

        // Print motor math on init
        this.printMotorMath();
    }
    
    // ========================================================================
    // CONNECTION MANAGEMENT
    // ========================================================================
    
    connect() {
        if (this.isConnected) return;
        
        try {
            const url = `ws://${this.host}:${this.port}`;
            this.log(`🔗 Connecting to ${url}...`);
            
            this.ws = new WebSocket(url);
            
            this.ws.addEventListener('open', () => this.handleOpen());
            this.ws.addEventListener('message', (ev) => this.handleMessage(ev));
            this.ws.addEventListener('close', () => this.handleClose());
            this.ws.addEventListener('error', (e) => this.handleError(e));
        } catch (error) {
            this.error('Connection failed:', error);
        }
    }
    
    disconnect() {
        this.stopStatusPoll();
        if (this.ws) {
            this.ws.close();
        }
        this.stopHeartbeat();
    }
    
    handleOpen() {
        this.isConnected = true;
        this.log('✅ WebSocket connected');
        this.startHeartbeat();
        this.startStatusPoll();
        this.callbacks.onConnect();
    }

    /**
     * Poll GRBL / FluidNC real-time status so the controller may report MPos, etc.
     * Lubbock dashboard reads battery / motor temp from the same text stream when present.
     */
    startStatusPoll() {
        this.stopStatusPoll();
        this._statusPollInterval = setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                try {
                    this.ws.send('?');
                } catch (e) {
                    /* ignore */
                }
            }
        }, 400);
    }

    stopStatusPoll() {
        if (this._statusPollInterval) {
            clearInterval(this._statusPollInterval);
            this._statusPollInterval = null;
        }
    }

    /**
     * Best-effort parse: extend FluidNC status or macros with e.g.
     *   |VBAT:12.4|  |MTEMP:38|
     * or [MSG:VBAT 12.4]  [MSG:MTEMP 38]
     * or [TELEM] vbat=12.4 motor=38
     */
    parseTelemetryPayload(text) {
        if (!text || typeof text !== 'string') return;
        const chunk = text.trim();
        if (!chunk) return;

        const tryVbat = (s) => {
            const patterns = [
                /\bVBAT[:=]\s*([\d.]+)/i,
                /\bVbat[:=]\s*([\d.]+)/i,
                /\bBatt(?:ery)?[:=]\s*([\d.]+)/i,
                /\bBATTERY[:=]\s*([\d.]+)/i,
                /\[MSG:\s*VBAT\s+([\d.]+)\]/i,
                /\[MSG:\s*BATT(?:ERY)?\s+([\d.]+)\]/i,
                /\bvbat\s*=\s*([\d.]+)/i
            ];
            for (const re of patterns) {
                const m = s.match(re);
                if (m) {
                    const v = parseFloat(m[1]);
                    if (Number.isFinite(v)) this.telemetry.batteryVolts = v;
                    return;
                }
            }
        };

        const tryMotorTemp = (s) => {
            const patterns = [
                /\bMTEMP[:=]\s*([\d.]+)/i,
                /\bMOT(?:OR)?_?TEMP[:=]\s*([\d.]+)/i,
                /\bMotorT(?:emp)?:[:=]\s*([\d.]+)/i,
                /\[MSG:\s*MTEMP\s+([\d.]+)\]/i,
                /\[MSG:\s*MOTOR\s+TEMP\s+([\d.]+)\]/i,
                /\bmotor\s*=\s*([\d.]+)/i,
                /\bT(?:mc)?[Mm]ot(?:or)?:\s*([\d.]+)\s*°?C/i
            ];
            for (const re of patterns) {
                const m = s.match(re);
                if (m) {
                    const v = parseFloat(m[1]);
                    if (Number.isFinite(v)) this.telemetry.motorTempC = v;
                    return;
                }
            }
        };

        const lines = chunk.split(/\r?\n/);
        for (const line of lines) {
            tryVbat(line);
            tryMotorTemp(line);
            const telem = line.match(/\[TELEM\]\s*vbat\s*=\s*([\d.]+)\s*,\s*motor\s*=\s*([\d.]+)/i);
            if (telem) {
                const v = parseFloat(telem[1]);
                const t = parseFloat(telem[2]);
                if (Number.isFinite(v)) this.telemetry.batteryVolts = v;
                if (Number.isFinite(t)) this.telemetry.motorTempC = t;
            }
        }
    }
    
    handleMessage(event) {
        this.heartbeat.lastBeat = Date.now();
        this.heartbeat.emergencyTriggered = false;

        const data = event && typeof event.data === 'string' ? event.data : '';
        if (data) this.parseTelemetryPayload(data);

        this.callbacks.onHeartbeat();
    }
    
    handleClose() {
        this.isConnected = false;
        this.log('❌ WebSocket disconnected');
        this.stopStatusPoll();
        this.stopHeartbeat();
        this.callbacks.onDisconnect();
    }
    
    handleError(error) {
        this.error('WebSocket error:', error);
    }
    
    // ========================================================================
    // COMMAND THROTTLER
    // ========================================================================
    
    /**
     * Queue a movement command with automatic throttling
     * Only sends if:
     *   1. sendInterval ms have passed since last send AND
     *   2. Rover moved more than movementThreshold mm
     */
    updateJoystick(x, y, z = 0, feedRate = 300) {
        const now = Date.now();
        const timeSinceLastSend = now - this.throttler.lastSendTime;
        
        // Smooth the commanded position BEFORE throttling/sending.
        // This ensures the actual G-Code uses the smoothing factor.
        if (this._smoothed.x === null) {
            this._smoothed.x = x;
            this._smoothed.y = y;
            this._smoothed.z = z;
        } else {
            const a = this.smoothingAlpha;
            this._smoothed.x = this._smoothed.x + (x - this._smoothed.x) * a;
            this._smoothed.y = this._smoothed.y + (y - this._smoothed.y) * a;
            this._smoothed.z = this._smoothed.z + (z - this._smoothed.z) * a;
        }

        const sx = this._smoothed.x;
        const sy = this._smoothed.y;
        const sz = this._smoothed.z;

        // Calculate distance moved
        const dx = sx - this.throttler.lastX;
        const dy = sy - this.throttler.lastY;
        const dz = sz - this.throttler.lastZ;
        const distMoved = Math.sqrt(dx * dx + dy * dy + dz * dz);
        
        // Check throttle conditions
        const intervalOk = timeSinceLastSend >= this.throttler.sendInterval;
        const movementOk = distMoved >= this.throttler.movementThreshold;
        
        if (intervalOk && movementOk) {
            const ok = this.sendCommand(`G1 X${sx.toFixed(2)} Y${sy.toFixed(2)} Z${sz.toFixed(2)} F${feedRate}`);
            if (ok) {
                this.throttler.commandsSent++;
                this.throttler.lastX = sx;
                this.throttler.lastY = sy;
                this.throttler.lastZ = sz;
                this.throttler.lastSendTime = now;
                return true;
            }
            return false;
        } else {
            this.throttler.commandsThrottled++;
            return false;
        }
    }

    /**
     * Immediate G1 + snap internal smoother to (x,y,z) — bypasses LERP for this step
     * (used for obstacle repulsion overriding the default alpha).
     */
    applyRepulsionOverride(x, y, z = 0, feedRate = 300) {
        this._smoothed.x = x;
        this._smoothed.y = y;
        this._smoothed.z = z;
        const now = Date.now();
        const ok = this.sendCommand(`G1 X${x.toFixed(2)} Y${y.toFixed(2)} Z${z.toFixed(2)} F${feedRate}`);
        if (ok) {
            this.throttler.commandsSent++;
            this.throttler.lastX = x;
            this.throttler.lastY = y;
            this.throttler.lastZ = z;
            this.throttler.lastSendTime = now;
        }
        return ok;
    }

    /** Best-effort commanded pose (smoothed target, else last sent). */
    getCommandedPosition() {
        const sx = this._smoothed.x != null ? this._smoothed.x : this.throttler.lastX;
        const sy = this._smoothed.y != null ? this._smoothed.y : this.throttler.lastY;
        const sz = this._smoothed.z != null ? this._smoothed.z : this.throttler.lastZ;
        return { x: sx, y: sy, z: sz };
    }

    /** FluidNC / GRBL feed hold (single !). */
    sendFeedHold() {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
            this.error('Cannot send feed hold: not connected');
            return false;
        }
        try {
            this.ws.send('!');
            this.log('📤 Feed hold (!)');
            return true;
        } catch (error) {
            this.error('Feed hold send failed:', error);
            return false;
        }
    }
    
    /**
     * Send G-Code command directly (no throttling)
     */
    sendCommand(gcode) {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
            this.error('WebSocket not connected');
            return false;
        }
        
        try {
            this.ws.send(gcode);
            this.log(`📤 ${gcode}`);
            return true;
        } catch (error) {
            this.error('Send failed:', error);
            return false;
        }
    }
    
    /**
     * Get throttler statistics
     */
    getThrottlerStats() {
        const total = this.throttler.commandsSent + this.throttler.commandsThrottled;
        const throttleRate = total > 0 ? (this.throttler.commandsThrottled / total * 100).toFixed(1) : '0';
        
        return {
            sent: this.throttler.commandsSent,
            throttled: this.throttler.commandsThrottled,
            throttleRate: throttleRate + '%',
            lastPosition: {
                x: this.throttler.lastX,
                y: this.throttler.lastY,
                z: this.throttler.lastZ
            }
        };
    }
    
    // ========================================================================
    // HEARTBEAT SAFETY MONITOR
    // ========================================================================
    
    startHeartbeat() {
        if (this.heartbeat.isMonitoring) return;
        
        this.heartbeat.isMonitoring = true;
        this.heartbeat.lastBeat = Date.now();
        this.heartbeat.emergencyTriggered = false;
        
        this.log('🏥 Heartbeat monitoring started');
        
        this.heartbeat.monitoringLoop = setInterval(() => {
            const timeSinceBeat = Date.now() - this.heartbeat.lastBeat;
            
            if (timeSinceBeat > this.heartbeat.timeout && !this.heartbeat.emergencyTriggered) {
                this.triggerEmergencyStop();
            }
        }, this.heartbeat.checkInterval);
    }
    
    stopHeartbeat() {
        if (this.heartbeat.monitoringLoop) {
            clearInterval(this.heartbeat.monitoringLoop);
            this.heartbeat.monitoringLoop = null;
        }
        this.heartbeat.isMonitoring = false;
        this.log('🏥 Heartbeat monitoring stopped');
    }
    
    /**
     * Emergency stop - sends to ESP32 immediately
     */
    triggerEmergencyStop() {
        this.heartbeat.emergencyTriggered = true;
        
        this.error('🚨 EMERGENCY STOP - Connection lost');
        
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            // Send Feed Hold
            try {
                this.ws.send('!');
                this.log('📤 Sent: ! (Feed Hold)');
            } catch (e) {
                this.error('Failed to send Feed Hold:', e);
            }
            
            // Send Program Stop after 50ms
            setTimeout(() => {
                if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                    try {
                        this.ws.send('M0');
                        this.log('📤 Sent: M0 (Program Stop)');
                    } catch (e) {
                        this.error('Failed to send Program Stop:', e);
                    }
                }
            }, 50);
        }
        
        this.callbacks.onTimeout();
    }
    
    /**
     * Manual emergency stop
     */
    emergencyStop() {
        this.triggerEmergencyStop();
    }
    
    /**
     * Get heartbeat status
     */
    getHeartbeatStatus() {
        const timeSinceBeat = Date.now() - this.heartbeat.lastBeat;
        const isHealthy = timeSinceBeat < this.heartbeat.timeout && this.isConnected;
        
        return {
            connected: this.isConnected,
            monitoring: this.heartbeat.isMonitoring,
            emergencyTriggered: this.heartbeat.emergencyTriggered,
            timeSinceBeat: timeSinceBeat,
            lastBeat: new Date(this.heartbeat.lastBeat).toLocaleTimeString(),
            healthy: isHealthy
        };
    }
    
    // ========================================================================
    // STATUS & MONITORING
    // ========================================================================
    
    /**
     * Get complete system status
     */
    getStatus() {
        return {
            connection: {
                connected: this.isConnected,
                host: this.host,
                port: this.port
            },
            throttler: this.getThrottlerStats(),
            heartbeat: this.getHeartbeatStatus(),
            motorMath: {
                stepsPerMM: AlignedRoverController.MOTOR_MATH.stepsPerMM.toFixed(3),
                settings: AlignedRoverController.MOTOR_MATH.fluidncSettings
            },
            telemetry: {
                batteryVolts: this.telemetry.batteryVolts,
                motorTempC: this.telemetry.motorTempC
            }
        };
    }
    
    /**
     * Update UI with current status
     */
    updateUI() {
        const status = this.getStatus();
        this.callbacks.onStatusUpdate(status);
    }
    
    /**
     * Start auto-updating UI
     */
    startStatusUpdates(interval = 1000) {
        this._statusInterval = setInterval(() => {
            this.updateUI();
        }, interval);
    }
    
    /**
     * Stop auto-updating UI
     */
    stopStatusUpdates() {
        if (this._statusInterval) {
            clearInterval(this._statusInterval);
            this._statusInterval = null;
        }
    }
    
    // ========================================================================
    // LOGGING
    // ========================================================================
    
    log(msg) {
        if (this.verbose) {
            console.log(`[Rover] ${msg}`);
        }
    }
    
    error(msg, err) {
        console.error(`[Rover] ${msg}`, err || '');
    }
    
    printMotorMath() {
        const math = AlignedRoverController.MOTOR_MATH;
        const settings = math.fluidncSettings;
        
        console.log('═══════════════════════════════════════════');
        console.log('ALIGNED ROVER - MOTOR MATH');
        console.log('═══════════════════════════════════════════');
        console.log(`Motor: 17HM19-2004S (${math.stepAngle}° per step)`);
        console.log(`Steps/Revolution: ${math.stepsPerRevolution}`);
        console.log(`Microstepping: ${math.microstepping}x`);
        console.log(`Pulley: GT2 ${math.pulleyTeeth}-tooth (${math.pulleyCircumference}mm circumference)`);
        console.log('');
        console.log(`Steps per mm: ${math.stepsPerMM.toFixed(3)}`);
        console.log('');
        console.log('FluidNC Settings:');
        console.log(`  $100 (X): ${settings.$100}`);
        console.log(`  $101 (Y): ${settings.$101}`);
        console.log(`  $102 (Z): ${settings.$102}`);
        console.log('');
        console.log('Hardware (rigid build / quiet motion):');
        console.log('  • Driver chop or PWM frequency ≥20 kHz where your stack allows (FluidNC / TMC / board).');
        console.log('  • Set physical microstepping to match MOTOR_MATH.microstepping, then flash $100–$102.');
        console.log('═══════════════════════════════════════════');
    }
    
    printStats() {
        const stats = this.getStatus();
        
        console.log('═══════════════════════════════════════════');
        console.log('ROVER STATUS');
        console.log('═══════════════════════════════════════════');
        console.log(`Connected: ${stats.connection.connected ? '✅' : '❌'}`);
        console.log(`Commands Sent: ${stats.throttler.sent}`);
        console.log(`Commands Throttled: ${stats.throttler.throttled}`);
        console.log(`Throttle Rate: ${stats.throttler.throttleRate}`);
        console.log(`Heartbeat: ${stats.heartbeat.healthy ? '🟢' : '🔴'} (${stats.heartbeat.timeSinceBeat}ms ago)`);
        console.log(`Emergency: ${stats.heartbeat.emergencyTriggered ? '🚨 ACTIVE' : '✅ Standby'}`);
        console.log('═══════════════════════════════════════════');
    }
}

// ============================================================================
// EXAMPLE USAGE
// ============================================================================

/*
// Initialize rover controller
const rover = new AlignedRoverController('rover.local', 81, {
    sendInterval: 50,           // 50ms between throttled sends
    movementThreshold: 0.1,     // 0.1mm minimum movement
    timeout: 400,               // 400ms emergency stop timeout
    
    onConnect: () => {
        console.log('✅ Connected to rover');
        document.getElementById('status').textContent = '🟢 Connected';
    },
    
    onDisconnect: () => {
        console.log('❌ Disconnected');
        document.getElementById('status').textContent = '🔴 Disconnected';
    },
    
    onTimeout: () => {
        console.log('🚨 Emergency stop triggered');
        document.getElementById('status').textContent = '🚨 EMERGENCY STOP';
    },
    
    onReconnect: () => {
        console.log('🔄 Reconnected');
        document.getElementById('status').textContent = '🟢 Connected';
    },
    
    onStatusUpdate: (status) => {
        // Update UI with status
        document.getElementById('throttleStats').textContent = 
            `Sent: ${status.throttler.sent}, Throttled: ${status.throttler.throttled}`;
    }
});

// Connect to ESP32
rover.connect();

// Start auto-updating UI
rover.startStatusUpdates(1000);

// In your joystick input handler (60 FPS)
function handleJoystickInput(x, y, z) {
    rover.updateJoystick(x, y, z, 300);
}

// Emergency stop button
document.getElementById('emergencyBtn').addEventListener('click', () => {
    rover.emergencyStop();
});

// View status
document.getElementById('statsBtn').addEventListener('click', () => {
    rover.printStats();
});
*/

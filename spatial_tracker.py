import depthai as dai
import cv2
import numpy as np

class RoverAI:
    def __init__(self):
        # Create pipeline
        self.pipeline = dai.Pipeline()

        # Define sources and outputs
        self.monoLeft = self.pipeline.create(dai.node.MonoCamera)
        self.monoRight = self.pipeline.create(dai.node.MonoCamera)
        self.stereo = self.pipeline.create(dai.node.StereoDepth)
        self.spatialDetectionNetwork = self.pipeline.create(dai.node.MobileNetSpatialDetectionNetwork)
        self.xoutDepth = self.pipeline.create(dai.node.XLinkOut)
        self.xoutNN = self.pipeline.create(dai.node.XLinkOut)

        self.xoutDepth.setStreamName("depth")
        self.xoutNN.setStreamName("detections")

        # Properties
        self.monoLeft.setResolution(dai.MonoCameraProperties.SensorResolution.THE_400_P)
        self.monoLeft.setBoardSocket(dai.CameraBoardSocket.LEFT)
        self.monoRight.setResolution(dai.MonoCameraProperties.SensorResolution.THE_400_P)
        self.monoRight.setBoardSocket(dai.CameraBoardSocket.RIGHT)

        # StereoDepth
        self.stereo.setDefaultProfilePreset(dai.node.StereoDepth.PresetMode.HIGH_DENSITY)
        self.stereo.setLeftRightCheck(True)
        self.stereo.setExtendedDisparity(False)
        self.stereo.setSubpixel(True)

        # Spatial Detection Configuration (MobileNetSSD for Person/Object tracking)
        self.spatialDetectionNetwork.setBlobPath("path/to/mobilenet_ssd_openvino_2021.4_6shave.blob")
        self.spatialDetectionNetwork.setConfidenceThreshold(0.5)
        self.spatialDetectionNetwork.inputDepth.setBlocking(False)
        self.spatialDetectionNetwork.setBoundingBoxScaleFactor(0.5)
        self.spatialDetectionNetwork.setDepthLowerThreshold(100)
        self.spatialDetectionNetwork.setDepthUpperThreshold(5000)

        # Linking
        self.monoLeft.out.link(self.stereo.left)
        self.monoRight.out.link(self.stereo.right)
        self.stereo.depth.link(self.spatialDetectionNetwork.inputDepth)
        self.spatialDetectionNetwork.out.link(self.xoutNN.input)
        self.spatialDetectionNetwork.passthroughDepth.link(self.xoutDepth.input)

        # Start pipeline
        self.device = dai.Device(self.pipeline)
        self.depthQueue = self.device.getOutputQueue(name="depth", maxSize=4, blocking=False)
        self.detQueue = self.device.getOutputQueue(name="detections", maxSize=4, blocking=False)

    def process_frame(self):
        inDepth = self.depthQueue.get()
        inDet = self.detQueue.get()

        if inDet is not None:
            detections = inDet.detections
            for detection in detections:
                label = detection.label
                x = detection.spatialCoordinates.x
                y = detection.spatialCoordinates.y
                z = detection.spatialCoordinates.z
                
                print(f"📦 Detected [{label}] at {z/1000:.2f}m")
                
                # Simple Obstacle Avoidance Logic
                if z < 1000: # Less than 1 meter
                    print("⚠️ OBSTACLE DETECTED! Stopping.")
                    # TODO: Trigger Rover Stop Logic here
        
        return True

if __name__ == "__main__":
    ai = RoverAI()
    while True:
        ai.process_frame()

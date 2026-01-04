/**
 * Get list of available video input devices (webcams)
 * @returns {Promise<MediaDeviceInfo[]>}
 */
export async function getVideoDevices() {
	try {
		// First try to enumerate
		let devices = await navigator.mediaDevices.enumerateDevices();
		let videoDevices = devices.filter(device => device.kind === 'videoinput');

		// If we got devices but no labels, request permission
		if (videoDevices.length > 0 && !videoDevices[0].label) {
			try {
				const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
				stream.getTracks().forEach(track => track.stop());

				devices = await navigator.mediaDevices.enumerateDevices();
				videoDevices = devices.filter(device => device.kind === 'videoinput');
			} catch (permErr) {
				console.warn('Could not get camera permission');
			}
		}

		// If no devices found, try getUserMedia first
		if (videoDevices.length === 0) {
			try {
				const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
				stream.getTracks().forEach(track => track.stop());

				devices = await navigator.mediaDevices.enumerateDevices();
				videoDevices = devices.filter(device => device.kind === 'videoinput');
			} catch (mediaErr) {
				console.error('Camera access denied:', mediaErr.message);
			}
		}

		return videoDevices;
	} catch (error) {
		console.error('Error getting video devices:', error);
		return [];
	}
}

/**
 * Get media stream from a specific device with maximum quality
 * @param {string} deviceId - Device ID (optional, uses default if not provided)
 * @returns {Promise<MediaStream>}
 */
export async function getVideoStream(deviceId = null) {
	// Hardcoded 1080p resolution
	const videoConstraints = {
		width: { exact: 1920 },
		height: { exact: 1080 }
	};

	// Add device ID if specified
	if (deviceId) {
		videoConstraints.deviceId = { exact: deviceId };
	}

	const constraints = {
		video: videoConstraints,
		audio: false
	};

	try {
		const stream = await navigator.mediaDevices.getUserMedia(constraints);

		// Log the actual resolution we got
		const videoTrack = stream.getVideoTracks()[0];
		if (videoTrack) {
			const settings = videoTrack.getSettings();
			console.log('=== Video Stream Settings ===');
			console.log('Resolution:', settings.width, 'x', settings.height);
			console.log('Frame rate:', settings.frameRate);
		}

		return stream;
	} catch (error) {
		console.error('Error getting video stream:', error);
		throw error;
	}
}

/**
 * Stop all tracks in a media stream
 * @param {MediaStream} stream
 */
export function stopVideoStream(stream) {
	if (stream) {
		stream.getTracks().forEach(track => track.stop());
	}
}

/**
 * Capture a frame from a video element as base64
 * @param {HTMLVideoElement} videoElement
 * @param {number} quality - JPEG quality (0-1), default 1.0 for maximum quality
 * @returns {string} - Base64 encoded image (without data:image prefix)
 */
export function captureFrame(videoElement, quality = 1.0) {
	if (!videoElement || videoElement.readyState < 2) {
		throw new Error('Video not ready');
	}

	const canvas = document.createElement('canvas');
	// Use full video resolution for maximum quality
	canvas.width = videoElement.videoWidth;
	canvas.height = videoElement.videoHeight;

	const ctx = canvas.getContext('2d', { alpha: false });
	// Use highest quality image rendering
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

	const dataUrl = canvas.toDataURL('image/jpeg', quality);
	// Remove the data:image/jpeg;base64, prefix
	return dataUrl.split(',')[1];
}

/**
 * Get video dimensions
 * @param {HTMLVideoElement} videoElement
 * @returns {{width: number, height: number}}
 */
export function getVideoDimensions(videoElement) {
	return {
		width: videoElement?.videoWidth || 0,
		height: videoElement?.videoHeight || 0
	};
}

/**
 * Check if a specific area of the video has uniform color
 * Used for trigger zone detection - when cursor enters, uniformity breaks
 * @param {HTMLVideoElement} videoElement
 * @param {Object} area - Area to check {x, y, width, height} in percentages
 * @param {number} threshold - Color difference threshold (0-255), default 20
 * @returns {boolean} - True if area is uniform color, false if something is there
 */
export function isAreaUniform(videoElement, area, threshold = 20) {
	if (!videoElement || videoElement.readyState < 2) {
		return true; // Assume uniform if video not ready
	}

	const videoWidth = videoElement.videoWidth;
	const videoHeight = videoElement.videoHeight;

	// Convert percentage coordinates to pixels
	const x = Math.floor((area.x / 100) * videoWidth);
	const y = Math.floor((area.y / 100) * videoHeight);
	const width = Math.floor((area.width / 100) * videoWidth);
	const height = Math.floor((area.height / 100) * videoHeight);

	// Minimum size check
	if (width < 2 || height < 2) return true;

	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;

	const ctx = canvas.getContext('2d', { alpha: false });
	ctx.drawImage(videoElement, x, y, width, height, 0, 0, width, height);

	const imageData = ctx.getImageData(0, 0, width, height);
	const pixels = imageData.data;

	// Get first pixel as reference
	const r0 = pixels[0];
	const g0 = pixels[1];
	const b0 = pixels[2];

	// Sample every 4th pixel for performance (still accurate)
	const step = 16; // Check every 4th pixel (16 = 4 pixels * 4 rgba values)

	for (let i = step; i < pixels.length; i += step) {
		const diff = Math.abs(pixels[i] - r0) +
			Math.abs(pixels[i + 1] - g0) +
			Math.abs(pixels[i + 2] - b0);

		if (diff > threshold * 3) { // threshold * 3 because we sum RGB
			return false; // Not uniform - something is in the area!
		}
	}

	return true; // All pixels are similar - area is uniform
}

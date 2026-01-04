const SETTINGS_KEY = 'exam-passinator-settings';

/**
 * Get all settings from localStorage
 * @returns {Object} Settings object
 */
export function getSettings() {
	try {
		const stored = localStorage.getItem(SETTINGS_KEY);
		if (stored) {
			return JSON.parse(stored);
		}
	} catch (error) {
		console.error('Error loading settings:', error);
	}
	return null;
}

/**
 * Save settings to localStorage
 * @param {Object} settings - Settings object to save
 */
export function saveSettings(settings) {
	try {
		localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
		return true;
	} catch (error) {
		console.error('Error saving settings:', error);
		return false;
	}
}

/**
 * Clear all settings
 */
export function clearSettings() {
	try {
		localStorage.removeItem(SETTINGS_KEY);
		return true;
	} catch (error) {
		console.error('Error clearing settings:', error);
		return false;
	}
}

/**
 * Get a specific setting value
 * @param {string} key - Setting key
 * @param {*} defaultValue - Default value if not found
 * @returns {*} Setting value
 */
export function getSetting(key, defaultValue = null) {
	const settings = getSettings();
	if (settings && key in settings) {
		return settings[key];
	}
	return defaultValue;
}

/**
 * Set a specific setting value
 * @param {string} key - Setting key
 * @param {*} value - Setting value
 */
export function setSetting(key, value) {
	const settings = getSettings() || {};
	settings[key] = value;
	return saveSettings(settings);
}

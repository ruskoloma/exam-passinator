import { openDB } from 'idb';

const DB_NAME = 'exam-passinator-db';
const DB_VERSION = 1;
const STORE_NAME = 'history';

/**
 * Initialize the database
 * @returns {Promise<IDBDatabase>}
 */
async function getDB() {
	return openDB(DB_NAME, DB_VERSION, {
		upgrade(db) {
			if (!db.objectStoreNames.contains(STORE_NAME)) {
				const store = db.createObjectStore(STORE_NAME, {
					keyPath: 'id',
					autoIncrement: true
				});
				store.createIndex('timestamp', 'timestamp');
			}
		}
	});
}

/**
 * Add a new history entry
 * @param {string} screenshot - Base64 encoded screenshot
 * @param {string} prompt - Prompt used
 * @param {string} response - AI response
 * @returns {Promise<number>} - Entry ID
 */
export async function addHistoryEntry(screenshot, prompt, response) {
	const db = await getDB();
	const entry = {
		screenshot,
		prompt,
		response,
		timestamp: Date.now()
	};
	return db.add(STORE_NAME, entry);
}

/**
 * Get all history entries
 * @param {number} limit - Maximum number of entries to return
 * @returns {Promise<Array>} - Array of history entries
 */
export async function getHistoryEntries(limit = 100) {
	const db = await getDB();
	const tx = db.transaction(STORE_NAME, 'readonly');
	const store = tx.objectStore(STORE_NAME);
	const index = store.index('timestamp');

	const entries = [];
	let cursor = await index.openCursor(null, 'prev');

	while (cursor && entries.length < limit) {
		entries.push(cursor.value);
		cursor = await cursor.continue();
	}

	return entries;
}

/**
 * Get a single history entry by ID
 * @param {number} id - Entry ID
 * @returns {Promise<Object|null>} - History entry or null
 */
export async function getHistoryEntry(id) {
	const db = await getDB();
	return db.get(STORE_NAME, id);
}

/**
 * Delete a history entry
 * @param {number} id - Entry ID
 */
export async function deleteHistoryEntry(id) {
	const db = await getDB();
	return db.delete(STORE_NAME, id);
}

/**
 * Clear all history
 */
export async function clearHistory() {
	const db = await getDB();
	const tx = db.transaction(STORE_NAME, 'readwrite');
	await tx.objectStore(STORE_NAME).clear();
	await tx.done;
}

/**
 * Get history count
 * @returns {Promise<number>}
 */
export async function getHistoryCount() {
	const db = await getDB();
	return db.count(STORE_NAME);
}

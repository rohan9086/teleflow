// src/lib/db.js
//
// IndexedDB wrapper for the script library.
// SECURITY: Every value that crosses into storage is sanitized and length-capped
// at the persistence layer — defence in depth even if a future caller forgets.

const DB_NAME    = 'teleflow_db'
const DB_VERSION = 1
const STORE_NAME = 'scripts'

// Hard limits — match Phase 2 input validation so a malicious or malformed
// payload can never blow up storage or break the renderer.
const TITLE_MAX   = 100
const CONTENT_MAX = 10000

// Strip HTML tags, javascript: URLs, and on* handlers before persisting.
function sanitize(raw) {
  if (typeof raw !== 'string') return ''
  return raw
    .replace(/<[^>]*>/g, '')                                  // HTML tags
    .replace(/javascript\s*:/gi, '')                          // javascript: URLs
    .replace(/on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')   // on* handlers
}

function clamp(str, max) {
  if (typeof str !== 'string') return ''
  return str.length > max ? str.slice(0, max) : str
}

export function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported in this browser'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true,
        })
        store.createIndex('updatedAt', 'updatedAt', { unique: false })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror   = () => reject(new Error('IndexedDB failed to open'))
  })
}

export async function getAllScripts() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const index = store.index('updatedAt')
    const request = index.getAll()
    request.onsuccess = () => resolve((request.result || []).reverse())
    request.onerror   = () => reject(new Error('Failed to fetch scripts'))
  })
}

export async function saveScript(script) {
  // SECURITY: sanitize + cap before persisting
  const clean = {
    title:     clamp(sanitize(script.title),   TITLE_MAX),
    content:   clamp(sanitize(script.content), CONTENT_MAX),
    updatedAt: Date.now(),
  }
  // Only carry `id` if it looks like a real IndexedDB key
  if (typeof script.id === 'number') clean.id = script.id

  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = clean.id ? store.put(clean) : store.add(clean)
    request.onsuccess = () => resolve(request.result)
    request.onerror   = () => reject(new Error('Failed to save script'))
  })
}

export async function deleteScript(id) {
  if (typeof id !== 'number') throw new Error('Invalid script id')
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.delete(id)
    request.onsuccess = () => resolve()
    request.onerror   = () => reject(new Error('Failed to delete script'))
  })
}

export async function getScript(id) {
  if (typeof id !== 'number') throw new Error('Invalid script id')
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const request = store.get(id)
    request.onsuccess = () => resolve(request.result || null)
    request.onerror   = () => reject(new Error('Failed to fetch script'))
  })
}

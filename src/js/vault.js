import { normalizePassphrase } from './passphrase.js';

const BASE = `${import.meta.env.BASE_URL}vault/`;
const SESSION_KEY = 'regalo';

let key;

export class WrongPassphrase extends Error {}
export class NotReady extends Error {}

async function readHeader() {
  const response = await fetch(`${BASE}index.json`, { cache: 'no-cache' });
  if (response.status === 404) throw new NotReady();
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  try {
    return JSON.parse(await response.text());
  } catch {
    throw new NotReady();
  }
}

const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function deriveKey(passphrase, { salt, iterations }) {
  const bytes = new TextEncoder().encode(normalizePassphrase(passphrase));
  const material = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    true,
    ['decrypt'],
  );
}

async function decrypt(name, withKey) {
  const response = await fetch(BASE + name);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = new Uint8Array(await response.arrayBuffer());
  try {
    return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, withKey, data.subarray(12));
  } catch {
    throw new WrongPassphrase();
  }
}

const readManifest = async (header, withKey) =>
  JSON.parse(new TextDecoder().decode(await decrypt(header.manifest, withKey)));

export async function unlock(passphrase) {
  const header = await readHeader();
  const candidate = await deriveKey(passphrase, header);
  const content = await readManifest(header, candidate);
  key = candidate;
  try {
    // Solo dura mientras la pestaña esté abierta: permite recargar sin repetir la clave.
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', key));
    sessionStorage.setItem(SESSION_KEY, btoa(String.fromCharCode(...raw)));
  } catch { /* almacenamiento no disponible */ }
  return content;
}

export async function resume() {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (!saved) return null;
    const candidate = await crypto.subtle.importKey('raw', fromBase64(saved), 'AES-GCM', false, ['decrypt']);
    const content = await readManifest(await readHeader(), candidate);
    key = candidate;
    return content;
  } catch {
    return null;
  }
}

const urls = new Map();
export function openFile(name, type) {
  if (!urls.has(name)) {
    const pending = decrypt(name, key).then((data) => URL.createObjectURL(new Blob([data], { type })));
    pending.catch(() => urls.delete(name));
    urls.set(name, pending);
  }
  return urls.get(name);
}

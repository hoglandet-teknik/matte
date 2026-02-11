
// Web Crypto API utilities for secure local password storage

export async function generateSalt(length = 16): Promise<string> {
  const array = new Uint8Array(length);
  window.crypto.getRandomValues(array);
  return bufferToBase64(array);
}

export async function hashPassword(password: string, salt: string, iterations = 100000): Promise<string> {
  const enc = new TextEncoder();
  const saltBuffer = base64ToBuffer(salt);
  
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits", "deriveKey"]
  );

  const derivedKey = await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBuffer,
      iterations: iterations,
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );

  // We export the key as the hash storage
  const exported = await window.crypto.subtle.exportKey("raw", derivedKey);
  return bufferToBase64(new Uint8Array(exported));
}

export async function verifyPassword(password: string, salt: string, hash: string, iterations: number): Promise<boolean> {
  const newHash = await hashPassword(password, salt, iterations);
  return newHash === hash;
}

// Helpers
function bufferToBase64(buffer: Uint8Array): string {
  let binary = '';
  const len = buffer.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(buffer[i]);
  }
  return window.btoa(binary);
}

function base64ToBuffer(base64: string): Uint8Array {
  const binary_string = window.atob(base64);
  const len = binary_string.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary_string.charCodeAt(i);
  }
  return bytes;
}

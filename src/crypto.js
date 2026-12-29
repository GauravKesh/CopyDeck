(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.CopyDeckCrypto = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ITERATIONS = 250000;

  function getSubtle() {
    const c = globalThis.crypto;
    if (!c || !c.subtle || !c.getRandomValues) {
      throw new Error('Web Crypto API is unavailable in this environment.');
    }
    return c;
  }

  function toBase64(bytes) {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function fromBase64(b64) {
    const binary = atob(b64);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  }

  async function deriveKey(passphrase, salt, usage) {
    const c = getSubtle();
    const enc = new TextEncoder();
    const baseKey = await c.subtle.importKey(
      'raw',
      enc.encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return c.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: ITERATIONS,
        hash: 'SHA-256'
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      [usage]
    );
  }

  async function encryptText(plainText, passphrase) {
    if (typeof passphrase !== 'string' || passphrase.length < 4) {
      throw new Error('Passphrase must be at least 4 characters long.');
    }
    const c = getSubtle();
    const salt = c.getRandomValues(new Uint8Array(16));
    const iv = c.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt, 'encrypt');
    const encoded = new TextEncoder().encode(plainText);
    const cipherBuf = await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

    return {
      app: 'CopyDeck',
      encrypted: true,
      kdf: 'PBKDF2-SHA256',
      iterations: ITERATIONS,
      cipher: 'AES-GCM',
      salt: toBase64(salt),
      iv: toBase64(iv),
      data: toBase64(new Uint8Array(cipherBuf))
    };
  }

  async function decryptText(envelope, passphrase) {
    if (!envelope || typeof envelope !== 'object' || !envelope.encrypted) {
      throw new Error('Invalid encrypted backup format.');
    }
    if (typeof passphrase !== 'string' || !passphrase) {
      throw new Error('Passphrase is required to decrypt this backup.');
    }
    const c = getSubtle();
    const salt = fromBase64(String(envelope.salt || ''));
    const iv = fromBase64(String(envelope.iv || ''));
    const data = fromBase64(String(envelope.data || ''));
    const iterations = Number(envelope.iterations) || ITERATIONS;

    const baseKey = await c.subtle.importKey(
      'raw',
      new TextEncoder().encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    const key = await c.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations,
        hash: 'SHA-256'
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );

    try {
      const plainBuf = await c.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
      return new TextDecoder().decode(plainBuf);
    } catch {
      throw new Error('Incorrect passphrase or corrupted encrypted backup.');
    }
  }

  async function deriveVerifierHash(secret, salt, iterations) {
    const c = getSubtle();
    const baseKey = await c.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const bits = await c.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt,
        iterations,
        hash: 'SHA-256'
      },
      baseKey,
      256
    );
    return new Uint8Array(bits);
  }

  async function createSecretVerifier(secret) {
    if (typeof secret !== 'string' || secret.length < 4) {
      throw new Error('Key must be at least 4 characters long.');
    }
    const c = getSubtle();
    const salt = c.getRandomValues(new Uint8Array(16));
    const hash = await deriveVerifierHash(secret, salt, ITERATIONS);
    return {
      kdf: 'PBKDF2-SHA256',
      iterations: ITERATIONS,
      salt: toBase64(salt),
      hash: toBase64(hash)
    };
  }

  async function verifySecretVerifier(verifier, secret) {
    if (!verifier || typeof verifier !== 'object' || typeof secret !== 'string' || !secret) {
      return false;
    }
    const salt = fromBase64(String(verifier.salt || ''));
    const expected = fromBase64(String(verifier.hash || ''));
    if (salt.length === 0 || expected.length === 0) return false;
    const iterations = Number(verifier.iterations) || ITERATIONS;
    const actual = await deriveVerifierHash(secret, salt, iterations);
    if (actual.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < actual.length; i += 1) {
      diff |= actual[i] ^ expected[i];
    }
    return diff === 0;
  }

  return {
    ITERATIONS,
    encryptText,
    decryptText,
    createSecretVerifier,
    verifySecretVerifier
  };
});

// AES-256-GCM encrypted storage pentru wallet (mnemonic + private key).
// password → PBKDF2(100k iter, SHA-256) → AES-256-GCM key.
// Format blob: { salt, iv, ciphertext } toate hex.
// Cross-platform: folosește Web Crypto API (browser, Node ≥18, Deno, Bun).

import { bytesToHex, hexToBytes } from "@noble/hashes/utils";
import type { WalletData } from "./wallet.js";

export const PBKDF2_ITERATIONS = 100_000;

const enc = new TextEncoder();
const dec = new TextDecoder();

export interface EncryptedBlob {
  /** PBKDF2 salt (16 bytes hex) */
  salt: string;
  /** AES-GCM IV (12 bytes hex) */
  iv: string;
  /** AES-GCM ciphertext + auth tag hex */
  ciphertext: string;
  /** Versiunea formatului — pentru migrare viitoare */
  v: 1;
}

function getSubtle(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error(
      "Web Crypto API indisponibilă. Necesită Node ≥18, browser modern, Deno sau Bun."
    );
  }
  return subtle;
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const subtle = getSubtle();
  const passKey = await subtle.importKey(
    "raw",
    enc.encode(password) as BufferSource,
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    passKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/** Criptează un wallet (orice plaintext, JSON-serializabil) cu o parolă. */
export async function encryptWalletBlob(
  wallet: WalletData,
  password: string
): Promise<EncryptedBlob> {
  const subtle = getSubtle();
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const plaintext = JSON.stringify(wallet);
  const ct = await subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    enc.encode(plaintext) as BufferSource
  );
  return {
    salt: bytesToHex(salt),
    iv: bytesToHex(iv),
    ciphertext: bytesToHex(new Uint8Array(ct)),
    v: 1,
  };
}

/** Decriptează un blob cu o parolă. Aruncă eroare dacă parola e greșită (auth tag fail). */
export async function decryptWalletBlob(
  blob: EncryptedBlob,
  password: string
): Promise<WalletData> {
  if (blob.v !== 1) throw new Error(`Versiune blob neuportată: ${blob.v}`);
  const subtle = getSubtle();
  const salt = hexToBytes(blob.salt);
  const iv = hexToBytes(blob.iv);
  const ct = hexToBytes(blob.ciphertext);
  const key = await deriveKey(password, salt);
  let pt: ArrayBuffer;
  try {
    pt = await subtle.decrypt(
      { name: "AES-GCM", iv: iv as BufferSource },
      key,
      ct as BufferSource
    );
  } catch {
    throw new Error("Parolă greșită sau blob corupt");
  }
  return JSON.parse(dec.decode(pt)) as WalletData;
}

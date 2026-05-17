import { ed25519 } from "@noble/curves/ed25519";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, hexToBytes, randomBytes } from "@noble/hashes/utils";
import * as bip39 from "@scure/bip39";
import { HDKey } from "@scure/bip32";
import { wordlist } from "@scure/bip39/wordlists/english";

// OMBRA HD wallet derivation path: m/44'/7777'/0'/0/index
const OMBRA_COIN_TYPE = 7777;
const HD_PATH_BASE = `m/44'/${OMBRA_COIN_TYPE}'/0'/0`;

export interface KeyPair {
  privateKey: string; // hex
  publicKey: string;  // hex
  address: string;    // hex (sha256(pubkey)[0:20])
}

export function generateMnemonic(words: 12 | 24 = 12): string {
  const strength = words === 24 ? 256 : 128;
  return bip39.generateMnemonic(wordlist, strength);
}

export function validateMnemonic(mnemonic: string): boolean {
  return bip39.validateMnemonic(mnemonic.trim(), wordlist);
}

export function mnemonicToKeypair(mnemonic: string, index = 0): KeyPair {
  if (!bip39.validateMnemonic(mnemonic, wordlist)) {
    throw new Error("Mnemonic invalid");
  }
  const seed = bip39.mnemonicToSeedSync(mnemonic);
  const hd = HDKey.fromMasterSeed(seed);
  const child = hd.derive(`${HD_PATH_BASE}/${index}`);

  if (!child.privateKey) throw new Error("HD derivation eșuată");

  const privateKey = child.privateKey;
  const publicKey = ed25519.getPublicKey(privateKey);

  return {
    privateKey: bytesToHex(privateKey),
    publicKey: bytesToHex(publicKey),
    address: deriveAddress(publicKey),
  };
}

export function generateKeypair(): KeyPair {
  const privateKey = randomBytes(32);
  const publicKey = ed25519.getPublicKey(privateKey);
  return {
    privateKey: bytesToHex(privateKey),
    publicKey: bytesToHex(publicKey),
    address: deriveAddress(publicKey),
  };
}

export function deriveAddress(publicKey: Uint8Array | string): string {
  const pubBytes = typeof publicKey === "string" ? hexToBytes(publicKey) : publicKey;
  const hash = sha256(pubBytes);
  return bytesToHex(hash.slice(0, 20));
}

export function sign(message: Uint8Array, privateKeyHex: string): string {
  const sig = ed25519.sign(message, hexToBytes(privateKeyHex));
  return bytesToHex(sig);
}

export function verify(message: Uint8Array, signatureHex: string, publicKeyHex: string): boolean {
  try {
    return ed25519.verify(hexToBytes(signatureHex), message, hexToBytes(publicKeyHex));
  } catch {
    return false;
  }
}

export function hashData(data: string): string {
  return bytesToHex(sha256(new TextEncoder().encode(data)));
}

export { bytesToHex, hexToBytes };

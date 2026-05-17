import { ed25519 } from "@noble/curves/ed25519";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils";
import {
  generateMnemonic,
  validateMnemonic,
  mnemonicToKeypair,
  generateKeypair,
  deriveAddress,
  sign,
  verify,
} from "../_core/crypto/keys.js";

export interface WalletData {
  address: string;
  publicKey: string;
  privateKey: string;
  mnemonic?: string;
  hdIndex?: number;
}

/**
 * Wallet OMBRA — HD wallet BIP39 + Ed25519.
 *
 * Folosire:
 *   const w = Wallet.generate();          // mnemonic nou 12 cuvinte
 *   const w = Wallet.fromMnemonic("...");
 *   const w = Wallet.fromPrivateKey("..."); // import direct (pierdere recovery)
 *   w.sign(message);                       // semnează bytes
 *   w.address                              // 40 hex
 */
export class Wallet {
  readonly address: string;
  readonly publicKey: string;
  /** Cheia privată hex — păstrează cu grijă. */
  readonly privateKey: string;
  /** Mnemonic BIP39 — disponibil DOAR dacă wallet generat/importat din seed. */
  readonly mnemonic: string | undefined;
  readonly hdIndex: number | undefined;

  private constructor(data: WalletData) {
    this.address = data.address;
    this.publicKey = data.publicKey;
    this.privateKey = data.privateKey;
    this.mnemonic = data.mnemonic;
    this.hdIndex = data.hdIndex;
  }

  /** Generează un wallet nou cu mnemonic BIP39 (12 sau 24 cuvinte). */
  static generate(words: 12 | 24 = 12): Wallet {
    const mnemonic = generateMnemonic(words);
    return Wallet.fromMnemonic(mnemonic, 0);
  }

  /** Importă un wallet din mnemonic BIP39. */
  static fromMnemonic(mnemonic: string, hdIndex = 0): Wallet {
    const kp = mnemonicToKeypair(mnemonic.trim(), hdIndex);
    return new Wallet({
      address: kp.address,
      publicKey: kp.publicKey,
      privateKey: kp.privateKey,
      mnemonic: mnemonic.trim(),
      hdIndex,
    });
  }

  /** Importă din private key hex (32 bytes). NU se poate recupera mnemonic. */
  static fromPrivateKey(privateKey: string): Wallet {
    const cleaned = privateKey.replace(/^0x/, "").trim();
    if (cleaned.length !== 64) throw new Error("Private key trebuie să fie 32 bytes (64 hex chars)");
    const pubBytes = ed25519.getPublicKey(hexToBytes(cleaned));
    return new Wallet({
      address: deriveAddress(pubBytes),
      publicKey: bytesToHex(pubBytes),
      privateKey: cleaned,
    });
  }

  /** Generează un wallet random fără mnemonic (ad-hoc, NU recomandat pentru fonduri reale). */
  static random(): Wallet {
    const kp = generateKeypair();
    return new Wallet({
      address: kp.address,
      publicKey: kp.publicKey,
      privateKey: kp.privateKey,
    });
  }

  /** Verifică validitatea unui mnemonic BIP39. */
  static validateMnemonic(mnemonic: string): boolean {
    return validateMnemonic(mnemonic);
  }

  /** Derivă o adresă din public key (utility pure). */
  static deriveAddress(publicKey: Uint8Array | string): string {
    return deriveAddress(publicKey);
  }

  /** Semnează bytes raw — returnează signature hex. */
  sign(message: Uint8Array): string {
    return sign(message, this.privateKey);
  }

  /** Semnează un text UTF-8 — returnează signature hex. */
  signText(text: string): string {
    return sign(new TextEncoder().encode(text), this.privateKey);
  }

  /** Verifică o semnătură peste un mesaj pentru o cheie publică. */
  static verify(message: Uint8Array, signature: string, publicKey: string): boolean {
    return verify(message, signature, publicKey);
  }

  /** Export ca obiect plain (pentru EncryptedStorage). */
  toJSON(): WalletData {
    return {
      address: this.address,
      publicKey: this.publicKey,
      privateKey: this.privateKey,
      ...(this.mnemonic !== undefined ? { mnemonic: this.mnemonic } : {}),
      ...(this.hdIndex !== undefined ? { hdIndex: this.hdIndex } : {}),
    };
  }

  static fromJSON(data: WalletData): Wallet {
    return new Wallet(data);
  }
}

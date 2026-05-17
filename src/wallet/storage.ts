// EncryptedStorage — backend abstract pentru a salva/încărca wallets criptate.
// Suportă: localStorage (browser), filesystem (Node), memory (test).

import { Wallet } from "./wallet.js";
import { encryptWalletBlob, decryptWalletBlob, type EncryptedBlob } from "./crypto.js";

export type StorageBackend =
  | { kind: "localStorage"; key?: string }
  | { kind: "fs"; path: string }
  | { kind: "memory" };

export class EncryptedStorage {
  private backend: StorageBackend;
  private memoryBlob: EncryptedBlob | null = null;

  constructor(backend: StorageBackend = { kind: "memory" }) {
    this.backend = backend;
  }

  /** Salvează wallet-ul criptat cu parola dată. */
  async save(wallet: Wallet, password: string): Promise<void> {
    const blob = await encryptWalletBlob(wallet.toJSON(), password);
    await this.writeBlob(blob);
  }

  /** Încarcă wallet-ul cu parola dată. Throw dacă parola e greșită sau nu există blob. */
  async load(password: string): Promise<Wallet> {
    const blob = await this.readBlob();
    if (!blob) throw new Error("Nu există wallet salvat");
    const data = await decryptWalletBlob(blob, password);
    return Wallet.fromJSON(data);
  }

  /** Verifică dacă există un wallet salvat (fără să-l decripteze). */
  async exists(): Promise<boolean> {
    return (await this.readBlob()) !== null;
  }

  /** Șterge wallet-ul salvat. */
  async clear(): Promise<void> {
    await this.writeBlob(null);
  }

  private async readBlob(): Promise<EncryptedBlob | null> {
    switch (this.backend.kind) {
      case "memory":
        return this.memoryBlob;
      case "localStorage": {
        if (typeof localStorage === "undefined") {
          throw new Error("localStorage indisponibil în acest runtime");
        }
        const key = this.backend.key ?? "ombra:wallet";
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as EncryptedBlob) : null;
      }
      case "fs": {
        const fs = await import("node:fs/promises");
        try {
          const raw = await fs.readFile(this.backend.path, "utf-8");
          return JSON.parse(raw) as EncryptedBlob;
        } catch (err: unknown) {
          if ((err as NodeJS.ErrnoException)?.code === "ENOENT") return null;
          throw err;
        }
      }
    }
  }

  private async writeBlob(blob: EncryptedBlob | null): Promise<void> {
    switch (this.backend.kind) {
      case "memory":
        this.memoryBlob = blob;
        return;
      case "localStorage": {
        if (typeof localStorage === "undefined") {
          throw new Error("localStorage indisponibil în acest runtime");
        }
        const key = this.backend.key ?? "ombra:wallet";
        if (blob === null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(blob));
        return;
      }
      case "fs": {
        const fs = await import("node:fs/promises");
        if (blob === null) {
          try {
            await fs.unlink(this.backend.path);
          } catch (err: unknown) {
            if ((err as NodeJS.ErrnoException)?.code !== "ENOENT") throw err;
          }
          return;
        }
        await fs.writeFile(this.backend.path, JSON.stringify(blob, null, 2), {
          mode: 0o600,
        });
        return;
      }
    }
  }
}

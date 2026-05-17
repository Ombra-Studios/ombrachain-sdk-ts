import { describe, it, expect } from "vitest";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Wallet } from "../src/wallet/wallet.js";
import { EncryptedStorage } from "../src/wallet/storage.js";
import { encryptWalletBlob, decryptWalletBlob } from "../src/wallet/crypto.js";

describe("EncryptedStorage", () => {
  it("encrypt + decrypt roundtrip (raw)", async () => {
    const w = Wallet.generate();
    const blob = await encryptWalletBlob(w.toJSON(), "test-password-123");
    expect(blob.v).toBe(1);
    expect(blob.salt).toMatch(/^[0-9a-f]{32}$/);
    expect(blob.iv).toMatch(/^[0-9a-f]{24}$/);
    expect(blob.ciphertext.length).toBeGreaterThan(0);
    const restored = await decryptWalletBlob(blob, "test-password-123");
    expect(restored.address).toBe(w.address);
    expect(restored.privateKey).toBe(w.privateKey);
    expect(restored.mnemonic).toBe(w.mnemonic);
  });

  it("rejects wrong password", async () => {
    const w = Wallet.generate();
    const blob = await encryptWalletBlob(w.toJSON(), "correct");
    await expect(decryptWalletBlob(blob, "wrong")).rejects.toThrow();
  });

  it("memory backend save + load + exists + clear", async () => {
    const w = Wallet.generate();
    const store = new EncryptedStorage({ kind: "memory" });
    expect(await store.exists()).toBe(false);
    await store.save(w, "pw");
    expect(await store.exists()).toBe(true);
    const loaded = await store.load("pw");
    expect(loaded.address).toBe(w.address);
    await store.clear();
    expect(await store.exists()).toBe(false);
  });

  it("fs backend save + load + clear", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ombra-sdk-test-"));
    const path = join(dir, "wallet.enc");
    try {
      const w = Wallet.generate();
      const store = new EncryptedStorage({ kind: "fs", path });
      await store.save(w, "pw");
      expect(existsSync(path)).toBe(true);
      const loaded = await store.load("pw");
      expect(loaded.address).toBe(w.address);
      await store.clear();
      expect(existsSync(path)).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("load fails if no wallet saved", async () => {
    const store = new EncryptedStorage({ kind: "memory" });
    await expect(store.load("any")).rejects.toThrow(/Nu există wallet/);
  });
});

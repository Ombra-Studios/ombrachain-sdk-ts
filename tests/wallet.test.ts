import { describe, it, expect } from "vitest";
import { Wallet } from "../src/wallet/wallet.js";

describe("Wallet", () => {
  it("generates valid 12-word mnemonic + address", () => {
    const w = Wallet.generate(12);
    expect(w.mnemonic?.split(" ")).toHaveLength(12);
    expect(w.address).toMatch(/^[0-9a-f]{40}$/);
    expect(w.publicKey).toMatch(/^[0-9a-f]{64}$/);
    expect(w.privateKey).toMatch(/^[0-9a-f]{64}$/);
  });

  it("generates 24-word mnemonic", () => {
    const w = Wallet.generate(24);
    expect(w.mnemonic?.split(" ")).toHaveLength(24);
  });

  it("imports from mnemonic deterministically", () => {
    const mnemonic =
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
    const w1 = Wallet.fromMnemonic(mnemonic);
    const w2 = Wallet.fromMnemonic(mnemonic);
    expect(w1.address).toBe(w2.address);
    expect(w1.privateKey).toBe(w2.privateKey);
  });

  it("validates mnemonic", () => {
    expect(Wallet.validateMnemonic("abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about")).toBe(true);
    expect(Wallet.validateMnemonic("invalid words here random")).toBe(false);
  });

  it("imports from private key + matches derived address", () => {
    const original = Wallet.generate();
    const imported = Wallet.fromPrivateKey(original.privateKey);
    expect(imported.address).toBe(original.address);
    expect(imported.publicKey).toBe(original.publicKey);
    expect(imported.mnemonic).toBeUndefined();
  });

  it("signs + verifies messages", () => {
    const w = Wallet.generate();
    const msg = new TextEncoder().encode("hello ombra");
    const sig = w.sign(msg);
    expect(sig).toMatch(/^[0-9a-f]+$/);
    expect(Wallet.verify(msg, sig, w.publicKey)).toBe(true);
    // Wrong message → invalid
    const wrongMsg = new TextEncoder().encode("HELLO ombra");
    expect(Wallet.verify(wrongMsg, sig, w.publicKey)).toBe(false);
  });

  it("toJSON + fromJSON roundtrip", () => {
    const w = Wallet.generate();
    const json = w.toJSON();
    const restored = Wallet.fromJSON(json);
    expect(restored.address).toBe(w.address);
    expect(restored.mnemonic).toBe(w.mnemonic);
  });

  it("derives address from public key", () => {
    const w = Wallet.generate();
    expect(Wallet.deriveAddress(w.publicKey)).toBe(w.address);
  });

  it("rejects invalid private key length", () => {
    expect(() => Wallet.fromPrivateKey("aabb")).toThrow();
  });
});

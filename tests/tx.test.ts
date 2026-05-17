import { describe, it, expect } from "vitest";
import { Wallet } from "../src/wallet/wallet.js";
import {
  buildTransferTx,
  buildTaskSubmitTx,
  buildTaskResponseTx,
  buildTaskProgressTx,
  buildTaskValidateTx,
  buildTaskRewardTx,
  buildMinerRegisterTx,
  buildNftSetNameTx,
  buildNftTransferTx,
  buildBurnTx,
  buildAttestationRewardTx,
  verifyTx,
} from "../src/tx/builder.js";
import { MIN_TASK_FEE } from "../src/types.js";

const w = Wallet.fromMnemonic(
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about"
);
const to = "5bb5c50f185363cf913f93a18c6837c20d720a69";

describe("Tx builders + verify roundtrip", () => {
  it("TRANSFER", () => {
    const tx = buildTransferTx(w.address, to, 1_000_000n, 10_000n, 0, w.privateKey);
    expect(tx.type).toBe("TRANSFER");
    expect(tx.publicKey).toBe(w.publicKey);
    expect(tx.signature).toMatch(/^[0-9a-f]+$/);
    expect(verifyTx(tx)).toEqual({ ok: true });
  });

  it("TASK_SUBMIT", () => {
    const tx = buildTaskSubmitTx(w.address, "task-1", "chat", "Hello AI", MIN_TASK_FEE, 0, w.privateKey);
    expect(tx.type).toBe("TASK_SUBMIT");
    expect(tx.taskType).toBe("chat");
    expect(verifyTx(tx)).toEqual({ ok: true });
  });

  it("TASK_SUBMIT rejects fee below MIN_TASK_FEE", () => {
    expect(() =>
      buildTaskSubmitTx(w.address, "task-1", "chat", "Hi", 100n, 0, w.privateKey)
    ).toThrow(/Fee minim/);
  });

  it("TASK_RESPONSE", () => {
    const tx = buildTaskResponseTx(w.address, "task-1", "miner-1", "ai response", 0, w.privateKey, {
      model: "claude-opus-4-7",
      tokensIn: 100,
      tokensOut: 500,
      thinkingTokens: 200,
    });
    expect(tx.type).toBe("TASK_RESPONSE");
    expect(tx.tokensOut).toBe(500);
    expect(verifyTx(tx)).toEqual({ ok: true });
  });

  it("TASK_PROGRESS", () => {
    const tx = buildTaskProgressTx(w.address, "task-1", "miner-1", "working", 0, w.privateKey);
    expect(verifyTx(tx)).toEqual({ ok: true });
  });

  it("TASK_VALIDATE", () => {
    const tx = buildTaskValidateTx(
      w.address,
      "task-1",
      w.address,
      [{ minerId: "miner-1", score: 9, reasoning: "best" }],
      "miner-1",
      0,
      w.privateKey
    );
    expect(verifyTx(tx)).toEqual({ ok: true });
  });

  it("TASK_REWARD", () => {
    const tx = buildTaskRewardTx(
      w.address,
      "task-1",
      [{ address: to, amount: 700_000n, reason: "miner" }],
      0,
      w.privateKey
    );
    expect(verifyTx(tx)).toEqual({ ok: true });
  });

  it("MINER_REGISTER", () => {
    const tx = buildMinerRegisterTx(
      w.address,
      w.publicKey,
      "my-miner",
      ["chat", "code_simple"],
      "ollama:llama3.3:70b",
      0,
      w.privateKey
    );
    expect(verifyTx(tx)).toEqual({ ok: true });
  });

  it("NFT_SETNAME", () => {
    const tx = buildNftSetNameTx(w.address, "nft-id-1", "renamed", 0, w.privateKey);
    expect(verifyTx(tx)).toEqual({ ok: true });
  });

  it("NFT_TRANSFER", () => {
    const tx = buildNftTransferTx(w.address, "nft-id-1", to, 0, w.privateKey);
    expect(verifyTx(tx)).toEqual({ ok: true });
  });

  it("BURN (v2)", () => {
    const tx = buildBurnTx(w.address, 100n, 9000, 1_000_000, 0, w.privateKey);
    expect(verifyTx(tx)).toEqual({ ok: true });
  });

  it("ATTESTATION_REWARD (v2)", () => {
    const tx = buildAttestationRewardTx(w.address, to, 100n, 9000, "att-hash", 0, w.privateKey);
    expect(verifyTx(tx)).toEqual({ ok: true });
  });

  it("verifyTx rejects tampered tx", () => {
    const tx = buildTransferTx(w.address, to, 1_000_000n, 10_000n, 0, w.privateKey);
    const tampered = { ...tx, amount: 999_999_999n };
    const res = verifyTx(tampered as unknown as typeof tx);
    expect(res.ok).toBe(false);
  });
});

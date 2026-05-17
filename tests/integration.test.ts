// Integration tests against live mainnet.
// Run with: OMBRA_TEST_LIVE=1 pnpm --filter @ombrachain/sdk test

import { describe, it, expect } from "vitest";
import { OmbraClient, Wallet } from "../src/index.js";

const SKIP = process.env.OMBRA_TEST_LIVE !== "1";
const ENDPOINT = process.env.OMBRA_TEST_ENDPOINT ?? "https://api.ombra-net.com";

describe.skipIf(SKIP)("integration (live mainnet)", () => {
  const client = new OmbraClient({ endpoint: ENDPOINT });

  it("fetches chain height", async () => {
    const r = await client.chain.getHeight();
    expect(r.height).toBeGreaterThan(0);
  });

  it("fetches tokenomics supply", async () => {
    const supply = await client.tokenomics.getSupply();
    expect(supply.totalEmitted).toBeDefined();
    expect(BigInt(supply.totalEmitted)).toBeGreaterThanOrEqual(0n);
  });

  it("fetches account (genesis address)", async () => {
    const treasury = "0000000000000000000000000000000000000001";
    const acc = await client.chain.getAccount(treasury);
    expect(acc.address).toBe(treasury);
  });

  it("Wallet generate + sign (no network)", () => {
    const w = Wallet.generate();
    const sig = w.signText("test");
    expect(Wallet.verify(new TextEncoder().encode("test"), sig, w.publicKey)).toBe(true);
  });
});

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { OmbraClient } from "../src/client.js";

describe("OmbraClient (mocked fetch)", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("constructs with valid endpoint", () => {
    const c = new OmbraClient({ endpoint: "https://api.ombra-net.com" });
    expect(c.chain).toBeDefined();
    expect(c.tokenomics).toBeDefined();
    expect(c.events).toBeDefined();
  });

  it("throws if endpoint missing", () => {
    expect(() => new OmbraClient({ endpoint: "" })).toThrow();
  });

  it("chain.getHeight calls correct URL", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ height: 9523, latestBlock: null }),
    });
    const c = new OmbraClient({ endpoint: "https://api.ombra-net.com" });
    const r = await c.chain.getHeight();
    expect(r.height).toBe(9523);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.ombra-net.com/api/chain/height",
      expect.any(Object)
    );
  });

  it("attaches X-API-Key header when apiKey set", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ height: 1, latestBlock: null }),
    });
    const c = new OmbraClient({ endpoint: "https://x", apiKey: "secret-key" });
    await c.chain.getHeight();
    const call = fetchMock.mock.calls[0]!;
    expect(call[1].headers["X-API-Key"]).toBe("secret-key");
  });

  it("retries on 5xx then throws after maxRetries", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      text: async () => "bad gateway",
    });
    const c = new OmbraClient({ endpoint: "https://x", retries: 1 });
    await expect(c.chain.getHeight()).rejects.toThrow(/HTTP 502/);
    expect(fetchMock.mock.calls.length).toBe(2);
  });

  it("does NOT retry on 4xx", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 404,
      text: async () => "not found",
    });
    const c = new OmbraClient({ endpoint: "https://x", retries: 3 });
    await expect(c.chain.getHeight()).rejects.toThrow(/HTTP 404/);
    expect(fetchMock.mock.calls.length).toBe(1);
  });

  it("submitTx serializes BigInt as string", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ ok: true, hash: "abc" }),
    });
    const c = new OmbraClient({ endpoint: "https://x" });
    await c.chain.submitTx({ type: "TRANSFER", amount: 1_000_000n, fee: 10_000n });
    const body = JSON.parse(fetchMock.mock.calls[0]![1].body);
    expect(body.amount).toBe("1000000");
    expect(body.fee).toBe("10000");
  });
});

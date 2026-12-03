import { env, createExecutionContext, waitOnExecutionContext, SELF } from "cloudflare:test";
import { describe, it, expect, vi, beforeEach } from "vitest";
import worker from "./index";

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

function makeEnv(sim?: string): { PRIMARY_URL: string; SIM_FANOUT_TARGET_URL?: string } {
  return {
    PRIMARY_URL: "https://primary.example.com/hooks/payment/xendit",
    ...(sim !== undefined ? { SIM_FANOUT_TARGET_URL: sim } : {}),
  };
}

describe("webhook-fanout-worker", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("body · headers forwarded byte-for-byte to primary", async () => {
    const payload = JSON.stringify({ event: "payment.succeeded", id: "xyz" });
    fetchMock.mockResolvedValueOnce(new Response("ok", { status: 200 }));

    const request = new IncomingRequest("https://worker.example.com/hooks/payment/xendit", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-callback-token": "secret-token-123",
      },
      body: payload,
    });

    const ctx = createExecutionContext();
    const response = await worker.fetch(request, makeEnv(), ctx);
    await waitOnExecutionContext(ctx);

    expect(fetchMock).toHaveBeenCalledOnce();
    const [calledUrl, calledInit] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe("https://primary.example.com/hooks/payment/xendit");
    expect(calledInit.headers.get("x-callback-token")).toBe("secret-token-123");
    expect(calledInit.headers.get("content-type")).toBe("application/json");

    const sentBody = await new Request("x://x", { method: "POST", body: calledInit.body }).arrayBuffer();
    expect(new TextDecoder().decode(sentBody)).toBe(payload);

    expect(response.status).toBe(200);
  });

  it("primary 응답 그대로 Xendit에 반환", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("accepted", { status: 202, headers: { "x-custom": "yes" } })
    );

    const request = new IncomingRequest("https://worker.example.com/hooks/payment/xendit", {
      method: "POST",
      body: "{}",
    });

    const ctx = createExecutionContext();
    const response = await worker.fetch(request, makeEnv(), ctx);
    await waitOnExecutionContext(ctx);

    expect(response.status).toBe(202);
    expect(response.headers.get("x-custom")).toBe("yes");
    expect(await response.text()).toBe("accepted");
  });

  it("sim 실패해도 primary 결과에 영향 없음", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("ok", { status: 200 })) // primary
      .mockRejectedValueOnce(new Error("sim server down"));         // sim

    const env = makeEnv("https://sim.example.com/hooks/payment/xendit");
    const request = new IncomingRequest("https://worker.example.com/hooks/payment/xendit", {
      method: "POST",
      body: "{}",
    });

    const ctx = createExecutionContext();
    const response = await worker.fetch(request, env, ctx);
    await waitOnExecutionContext(ctx);

    expect(response.status).toBe(200);
  });

  it("SIM_FANOUT_TARGET_URL 없으면 fetch 한 번만 (복사 안 함)", async () => {
    fetchMock.mockResolvedValueOnce(new Response("ok", { status: 200 }));

    const request = new IncomingRequest("https://worker.example.com/hooks/payment/xendit", {
      method: "POST",
      body: "{}",
    });

    const ctx = createExecutionContext();
    await worker.fetch(request, makeEnv(), ctx);
    await waitOnExecutionContext(ctx);

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("SIM_FANOUT_TARGET_URL 빈 문자열이면 복사 안 함", async () => {
    fetchMock.mockResolvedValueOnce(new Response("ok", { status: 200 }));

    const request = new IncomingRequest("https://worker.example.com/hooks/payment/xendit", {
      method: "POST",
      body: "{}",
    });

    const ctx = createExecutionContext();
    await worker.fetch(request, makeEnv(""), ctx);
    await waitOnExecutionContext(ctx);

    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

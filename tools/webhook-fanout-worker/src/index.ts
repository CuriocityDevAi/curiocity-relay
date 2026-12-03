export interface Env {
  PRIMARY_URL: string;
  SIM_FANOUT_TARGET_URL?: string;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const body = await request.arrayBuffer();

    const forwardHeaders = new Headers();
    for (const [key, value] of request.headers) {
      forwardHeaders.set(key, value);
    }

    const primaryResp = await fetch(env.PRIMARY_URL, {
      method: request.method,
      headers: forwardHeaders,
      body: body.byteLength > 0 ? body : undefined,
    });

    if (env.SIM_FANOUT_TARGET_URL) {
      ctx.waitUntil(
        fetch(env.SIM_FANOUT_TARGET_URL, {
          method: request.method,
          headers: forwardHeaders,
          body: body.byteLength > 0 ? body : undefined,
        }).catch(() => {})
      );
    }

    const respHeaders = new Headers(primaryResp.headers);
    return new Response(primaryResp.body, {
      status: primaryResp.status,
      statusText: primaryResp.statusText,
      headers: respHeaders,
    });
  },
};

import { NextRequest, NextResponse } from "next/server";

const UPSTREAM = "https://api.hivemind.inc/graph";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const path = searchParams.get("path");

  if (!path) {
    return NextResponse.json({ error: "Missing path param" }, { status: 400 });
  }

  try {
    const upstream = `${UPSTREAM}${path}`;
    const res = await fetch(upstream, {
      headers: {
        Accept: "application/json",
        "User-Agent": "hivemind-f3-demo/1.0",
      },
      // 10 s timeout via AbortController
      signal: AbortSignal.timeout(10_000),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("[proxy] upstream error:", err);
    return NextResponse.json(
      { error: "Upstream request failed" },
      { status: 502 }
    );
  }
}

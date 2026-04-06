import type { NextRequest } from "next/server";
import axios from "axios";
import https from "https";

const insecureLocalhostHttpsAgent = new https.Agent({ rejectUnauthorized: false });

function getApiBaseUrl() {
  const apiBase = process.env.API_BASE_URL;

  if (!apiBase || !/^https?:\/\//.test(apiBase)) {
    throw new Error(
      `API_BASE_URL must start with "http://" or "https://". Current: ${apiBase}`
    );
  }

  return apiBase.replace(/\/$/, "");
}

function buildTarget(req: Request, path: string[]) {
  const url = new URL(req.url);
  const qs = url.search;
  return `${getApiBaseUrl()}/api/${path.join("/")}${qs}`;
}

function isLocalhostHttps(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1");
  } catch {
    return false;
  }
}

async function axiosWithManualRedirects(
  url: string,
  init: {
    method: string;
    headers: Record<string, string>;
    data?: Buffer;
  },
  maxRedirects = 5
): Promise<{
  status: number;
  headers: Record<string, string>;
  data: ArrayBuffer;
}> {
  let currentUrl = url;
  let currentInit = init;

  for (let i = 0; i <= maxRedirects; i++) {
    const res = await axios.request<ArrayBuffer>({
      url: currentUrl,
      method: currentInit.method as any,
      headers: currentInit.headers,
      data: currentInit.data,
      responseType: "arraybuffer",
      maxRedirects: 0,
      validateStatus: () => true,
      httpsAgent:
        process.env.NODE_ENV !== "production" && isLocalhostHttps(currentUrl)
          ? insecureLocalhostHttpsAgent
          : undefined,
    });

    const status = res.status;
    if (![301, 302, 303, 307, 308].includes(status)) {
      return {
        status,
        headers: (res.headers ?? {}) as any,
        data: res.data,
      };
    }

    const location = (res.headers?.location as string | undefined) ?? undefined;
    if (!location) {
      return {
        status,
        headers: (res.headers ?? {}) as any,
        data: res.data,
      };
    }

    currentUrl = new URL(location, currentUrl).toString();

    if (status === 303) {
      currentInit = { method: "GET", headers: currentInit.headers };
    }
  }

  const res = await axios.request<ArrayBuffer>({
    url: currentUrl,
    method: currentInit.method as any,
    headers: currentInit.headers,
    data: currentInit.data,
    responseType: "arraybuffer",
    maxRedirects: 0,
    validateStatus: () => true,
    httpsAgent:
      process.env.NODE_ENV !== "production" && isLocalhostHttps(currentUrl)
        ? insecureLocalhostHttpsAgent
        : undefined,
  });

  return {
    status: res.status,
    headers: (res.headers ?? {}) as any,
    data: res.data,
  };
}

async function forward(method: string, req: Request, path: string[]) {
  const target = buildTarget(req, path);

  const headers: HeadersInit = {
    Accept: req.headers.get("accept") ?? "application/json",
    "content-type": req.headers.get("content-type") ?? "application/json",
  };

  const auth = req.headers.get("authorization");
  if (auth) headers["authorization"] = auth;

  const init: { method: string; headers: Record<string, string>; data?: Buffer } = {
    method,
    headers: headers as Record<string, string>,
  };

  if (method !== "GET" && method !== "HEAD") {
    init.data = Buffer.from(await req.arrayBuffer());
  }

  const r = await axiosWithManualRedirects(target, init);
  const contentType = r.headers["content-type"] ?? "application/json";
  const body = r.data as any;

  return new Response(body, {
    status: r.status,
    headers: { "content-type": contentType },
  });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return forward("GET", req, path);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return forward("POST", req, path);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return forward("PUT", req, path);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return forward("PATCH", req, path);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return forward("DELETE", req, path);
}

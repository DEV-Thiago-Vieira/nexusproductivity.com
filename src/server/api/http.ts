export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const error = (status: number, message: string) => json({ error: message }, status);

type JsonBody = { value: unknown } | { response: Response };

export async function readJson(request: Request, maxBytes: number): Promise<JsonBody> {
  const declared = Number(request.headers.get("content-length"));
  if (declared > maxBytes) return { response: error(413, "payload too large") };
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) return { response: error(413, "payload too large") };
  try {
    return { value: JSON.parse(text) };
  } catch {
    return { response: error(400, "invalid json") };
  }
}

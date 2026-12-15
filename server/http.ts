import type { IncomingMessage, ServerResponse } from "node:http";

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export const sendJson = (res: ServerResponse, status: number, data: unknown) => {
  if (res.writableEnded) return;
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
};

export async function readJsonBody(req: IncomingMessage, maxBytes = 64 * 1024): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.from(chunk);
    size += buffer.length;
    if (size > maxBytes) throw new HttpError(413, "La solicitud excede el tamaño permitido.");
    chunks.push(buffer);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}") as Record<string, unknown>; }
  catch { throw new HttpError(400, "El cuerpo JSON no es válido."); }
}

export const errorResponse = (res: ServerResponse, error: unknown, fallback = "Solicitud inválida.") => {
  if (error instanceof HttpError) return sendJson(res, error.status, { error: error.message });
  console.error("API RentCar:", error instanceof Error ? error.message : error);
  return sendJson(res, 400, { error: fallback });
};

import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { formRequestSchema } from "./form-email";

// Best-effort per-instance throttling; never stores submission content.
const attempts = new Map<string, { count: number; expires: number }>();
export const submitForm = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => formRequestSchema.parse(input))
  .handler(async ({ data }) => {
    const request = getRequest();
    const origin = request.headers.get("origin");
    if (!origin || origin !== new URL(request.url).origin) {
      return { sent: false, error: "Não foi possível validar o envio. Atualize a página." };
    }
    const now = Date.now();
    for (const [key, entry] of attempts) if (entry.expires <= now) attempts.delete(key);
    const key = request.headers.get("cf-connecting-ip") || data.email.toLowerCase();
    const entry = attempts.get(key) || { count: 0, expires: now + 600000 };
    if (entry.count >= 3 || attempts.size > 10000) {
      return { sent: false, error: "Aguarde alguns minutos antes de enviar novamente." };
    }
    entry.count += 1;
    attempts.set(key, entry);
    try {
      const { deliverAndArchiveForm } = await import("./form-delivery.server");
      await deliverAndArchiveForm(data);
      return { sent: true, error: "" };
    } catch {
      // Provider errors can contain credentials or message content; do not log them.
      return {
        sent: false,
        error: "Não foi possível enviar. Seus dados foram mantidos; tente novamente mais tarde.",
      };
    }
  });

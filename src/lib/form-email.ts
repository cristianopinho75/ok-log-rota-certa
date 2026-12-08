import { z } from "zod";
import { CARGO_TYPES, CORPORATE_EMAIL } from "@/data/logistics";

const email = z.string().trim().max(254).email("Informe um e-mail válido para retorno.");
const line = z
  .string()
  .trim()
  .min(2)
  .max(160)
  .refine((value) => !/[\r\n]/.test(value));
const base = { email, website: z.string().max(0).default("") };
export const quoteRequestSchema = z.object({
  ...base,
  kind: z.literal("quote"),
  origin: line,
  destination: line,
  cargoType: z.enum(CARGO_TYPES as [string, ...string[]]),
  weightKg: z.number().finite().positive(),
});
export const contactRequestSchema = z.object({
  ...base,
  kind: z.literal("contact"),
  name: line,
  message: z.string().trim().min(5).max(5000),
});
export const formRequestSchema = z.discriminatedUnion("kind", [
  quoteRequestSchema,
  contactRequestSchema,
]);
export type FormRequest = z.infer<typeof formRequestSchema>;

export function buildFormEmail(data: FormRequest) {
  return {
    to: CORPORATE_EMAIL,
    replyTo: data.email,
    subject:
      data.kind === "quote" ? "Nova solicitação de cotação pelo site" : "Novo contato pelo site",
    text:
      data.kind === "quote"
        ? `Solicitação de cotação — Ok Log Transporte\n\nOrigem: ${data.origin}\nDestino: ${data.destination}\nTipo de carga: ${data.cargoType}\nPeso estimado: ${data.weightKg} kg\nE-mail para retorno: ${data.email}`
        : `Contato — Ok Log Transporte\n\nNome ou empresa: ${data.name}\nE-mail para retorno: ${data.email}\n\nMensagem:\n${data.message}`,
  };
}

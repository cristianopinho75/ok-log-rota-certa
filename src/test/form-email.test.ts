import { describe, expect, it } from "vitest";
import { buildFormEmail, quoteRequestSchema, contactRequestSchema } from "@/lib/form-email";

describe("Corporate form delivery", () => {
  it("sends quote requests to adm without calculated prices, deadlines or vehicles", () => {
    const data = quoteRequestSchema.parse({
      kind: "quote",
      origin: "São Paulo, SP",
      destination: "Campinas, SP",
      cargoType: "Carga Fracionada",
      weightKg: 450,
      email: "cliente@example.com",
    });
    expect(buildFormEmail(data)).toEqual({
      to: "adm@oklogtransporte.com.br",
      replyTo: "cliente@example.com",
      subject: "Nova solicitação de cotação pelo site",
      text: "Solicitação de cotação — Ok Log Transporte\n\nOrigem: São Paulo, SP\nDestino: Campinas, SP\nTipo de carga: Carga Fracionada\nPeso estimado: 450 kg\nE-mail para retorno: cliente@example.com",
    });
  });
  it("sends contact messages to adm with the visitor as reply-to", () => {
    const data = contactRequestSchema.parse({
      kind: "contact",
      name: "Cliente",
      email: "cliente@example.com",
      message: "Preciso de transporte.",
    });
    expect(buildFormEmail(data).to).toBe("adm@oklogtransporte.com.br");
    expect(buildFormEmail(data).replyTo).toBe("cliente@example.com");
  });
  it("rejects header injection and filled bot traps", () => {
    expect(
      contactRequestSchema.safeParse({
        kind: "contact",
        name: "Cliente\r\nBCC: x@example.com",
        email: "cliente@example.com",
        message: "Mensagem válida",
      }).success,
    ).toBe(false);
    expect(
      quoteRequestSchema.safeParse({
        kind: "quote",
        origin: "São Paulo",
        destination: "Campinas",
        cargoType: "Carga Geral",
        weightKg: 450,
        email: "cliente@example.com",
        website: "bot",
      }).success,
    ).toBe(false);
  });
});

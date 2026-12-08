import { beforeEach, describe, expect, it, vi } from "vitest";
import { contactRequestSchema, quoteRequestSchema } from "@/lib/form-email";

const mocks = vi.hoisted(() => ({
  insert: vi.fn(),
  update: vi.fn(),
  single: vi.fn(),
  eq: vi.fn(),
  send: vi.fn(),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      if (table !== "form_submissions") throw new Error("Unexpected archive");
      return { insert: mocks.insert, update: mocks.update };
    },
  },
}));
vi.mock("@/lib/hostinger-mail.server", () => ({ sendFormEmail: mocks.send }));

import { deliverAndArchiveForm } from "@/lib/form-delivery.server";

const quote = quoteRequestSchema.parse({
  kind: "quote", origin: "São Paulo, SP", destination: "Campinas, SP",
  cargoType: "Carga Fracionada", weightKg: 450, email: "cliente@example.com",
});
const contact = contactRequestSchema.parse({
  kind: "contact", name: "Cliente", email: "cliente@example.com",
  message: "Preciso de transporte.",
});

beforeEach(() => {
  vi.resetAllMocks();
  mocks.insert.mockReturnValue({ select: () => ({ single: mocks.single }) });
  mocks.single.mockResolvedValue({ data: { id: "copy-id" }, error: null });
  mocks.update.mockReturnValue({ eq: mocks.eq });
  mocks.eq.mockResolvedValue({ error: null });
  mocks.send.mockResolvedValue(undefined);
});

describe("Private copies and SMTP delivery", () => {
  it("saves the quote details and corporate recipient before sending", async () => {
    await deliverAndArchiveForm(quote);
    expect(mocks.insert).toHaveBeenCalledWith({
      kind: "quote", reply_to: "cliente@example.com", recipient: "adm@oklogtransporte.com.br",
      subject: "Nova solicitação de cotação pelo site", delivery_status: "pending",
      body: "Solicitação de cotação — Ok Log Transporte\n\nOrigem: São Paulo, SP\nDestino: Campinas, SP\nTipo de carga: Carga Fracionada\nPeso estimado: 450 kg\nE-mail para retorno: cliente@example.com",
    });
    expect(mocks.single.mock.invocationCallOrder[0]).toBeLessThan(mocks.send.mock.invocationCallOrder[0] ?? 0);
    expect(mocks.send).toHaveBeenCalledWith(quote);
    expect(mocks.update).toHaveBeenCalledWith({ delivery_status: "accepted", accepted_at: expect.any(String) });
    expect(mocks.eq).toHaveBeenCalledWith("id", "copy-id");
  });
  it("saves a copy of the contact message", async () => {
    await deliverAndArchiveForm(contact);
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({
      kind: "contact", recipient: "adm@oklogtransporte.com.br", reply_to: "cliente@example.com",
      body: "Contato — Ok Log Transporte\n\nNome ou empresa: Cliente\nE-mail para retorno: cliente@example.com\n\nMensagem:\nPreciso de transporte.",
    }));
    expect(mocks.send).toHaveBeenCalledWith(contact);
  });
  it("does not send when the copy cannot be saved", async () => {
    mocks.single.mockResolvedValue({ data: null, error: { message: "unavailable" } });
    await expect(deliverAndArchiveForm(quote)).rejects.toThrow("COPY_NOT_SAVED");
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it("retains the copy and reports failure when SMTP rejects the message", async () => {
    mocks.send.mockRejectedValue(new Error("rejected"));
    await expect(deliverAndArchiveForm(contact)).rejects.toThrow("EMAIL_NOT_ACCEPTED");
    expect(mocks.insert).toHaveBeenCalledOnce();
    expect(mocks.update).toHaveBeenCalledWith({ delivery_status: "failed" });
  });
  it("does not cause a duplicate retry if status recording fails after acceptance", async () => {
    mocks.eq.mockRejectedValue(new Error("unavailable"));
    await expect(deliverAndArchiveForm(contact)).resolves.toBeUndefined();
    expect(mocks.insert).toHaveBeenCalledOnce();
    expect(mocks.send).toHaveBeenCalledOnce();
  });
});
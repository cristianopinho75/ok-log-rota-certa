import { buildFormEmail, type FormRequest } from "./form-email";
import { sendFormEmail } from "./hostinger-mail.server";

// Called only after the public action validates input, origin and throttling.
// No browser read endpoint is provided for the private archive.
export async function deliverAndArchiveForm(data: FormRequest) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const email = buildFormEmail(data);
  const { data: copy, error } = await supabaseAdmin
    .from("form_submissions")
    .insert({
      kind: data.kind,
      reply_to: email.replyTo,
      recipient: email.to,
      subject: email.subject,
      body: email.text,
      delivery_status: "pending",
    })
    .select("id")
    .single();
  if (error || !copy) throw new Error("COPY_NOT_SAVED");
  const copyId = copy.id;

  async function recordStatus(status: "accepted" | "failed") {
    try {
      await supabaseAdmin
        .from("form_submissions")
        .update({
          delivery_status: status,
          ...(status === "accepted" ? { accepted_at: new Date().toISOString() } : {}),
        })
        .eq("id", copyId);
    } catch {
      // The copy is already saved. Never log submission/provider details.
      // An unavailable status update must not cause a duplicate SMTP retry.
    }
  }

  try {
    await sendFormEmail(data);
  } catch {
    await recordStatus("failed");
    throw new Error("EMAIL_NOT_ACCEPTED");
  }
  await recordStatus("accepted");
}
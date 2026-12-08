import nodemailer from "nodemailer";
import { buildFormEmail, type FormRequest } from "./form-email";

export async function sendFormEmail(data: FormRequest) {
  const password = process.env["SMTP_PASSWORD"];
  if (!password) throw new Error("SMTP_NOT_CONFIGURED");
  const transporter = nodemailer.createTransport({
    host: "smtp.hostinger.com",
    port: 465,
    secure: true,
    auth: { user: "contato@oklogtransporte.com.br", pass: password },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
    logger: false,
    debug: false,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  try {
    const result = await transporter.sendMail({
      from: { name: "Ok Log Transporte", address: "contato@oklogtransporte.com.br" },
      ...buildFormEmail(data),
    });
    if (!result.accepted.includes(buildFormEmail(data).to)) throw new Error("SMTP_REJECTED");
  } finally {
    transporter.close();
  }
}

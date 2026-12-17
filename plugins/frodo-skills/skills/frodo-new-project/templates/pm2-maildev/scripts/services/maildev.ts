// A mail catcher for local development, run by pm2 (ecosystem.config.cjs): SMTP on 1025, its web
// interface on http://127.0.0.1:1080. Nothing sent to it leaves the machine.
// pm2 loads this file with require(), so it has no top-level await.
import { MailDev } from "maildev";

async function main() {
  // Both on 127.0.0.1 only: `ip` is the SMTP server's, `webIp` the interface's (all addresses by default).
  const maildev = new MailDev({ web: 1080, smtp: 1025, ip: "127.0.0.1", webIp: "127.0.0.1" });
  const { smtp } = await maildev.start();
  smtp.on("new", (email: { subject?: string }) => {
    console.log("New email:", email.subject);
  });
  console.log("MailDev: SMTP on 127.0.0.1:1025, web interface on http://127.0.0.1:1080");

  const shutdown = async () => {
    await maildev.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  // pm2 asks with a message instead (shutdown_with_message): Windows has no signals to send.
  process.on("message", (message) => {
    if (message === "shutdown") void shutdown();
  });
}

main().catch((error: unknown) => {
  console.error("MailDev failed to start:", error);
  process.exit(1);
});

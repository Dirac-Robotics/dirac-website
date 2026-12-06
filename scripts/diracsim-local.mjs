import { spawn } from "node:child_process";
const build = process.argv.includes("--build");
const env = {
  ...process.env,
  NODE_ENV: build ? "production" : "development",
  WAITLIST_MODE: "preview",
  WAITLIST_WORKER_ENABLED: "false",
  DATABASE_URL: "postgres://preview:preview@127.0.0.1:1/preview?connect_timeout=1",
  AUTH_SECRET: "local-preview-not-a-production-secret",
  AUTH_URL: "http://localhost:3100",
  ACS_CONNECTION_STRING: "endpoint=https://127.0.0.1;accesskey=bG9jYWwtcHJldmlldy1vbmx5",
  EMAIL_FROM: "preview@example.invalid",
  ADMIN_NOTIFY_EMAIL: "preview@example.invalid",
  AZURE_STORAGE_ACCOUNT: "localpreview",
  AZURE_STORAGE_KEY: "bG9jYWwtcHJldmlldy1vbmx5",
  AZURE_STORAGE_CONTAINER: "preview",
  SITE_URL: "http://localhost:3100",
  NEXT_PUBLIC_SITE_MEDIA_URL: "/media",
};
const args = build ? ["build"] : ["dev", "--webpack", "--hostname", "127.0.0.1", "--port", "3100"];
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", ...args], { stdio: "inherit", env });
child.on("exit", code => { process.exitCode = code ?? 1; });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));

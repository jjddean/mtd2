// Vercel build. With CONVEX_DEPLOY_KEY (set for Production only) the Convex functions are deployed to the
// production Convex deployment first and NEXT_PUBLIC_CONVEX_URL is pointed at it, so screens and database code
// always match. Without it (previews) the app builds against the development deployment as before.
import { spawnSync } from "node:child_process";

const run = (cmd) => {
  console.log(`> ${cmd}`);
  const result = spawnSync(cmd, { stdio: "inherit", shell: true });
  process.exit(result.status ?? 1);
};

if (process.env.CONVEX_DEPLOY_KEY) {
  run(`npx convex deploy --cmd "npm run build" --cmd-url-env-var-name NEXT_PUBLIC_CONVEX_URL`);
} else {
  run("npm run build");
}

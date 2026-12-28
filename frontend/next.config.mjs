import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

const backend = "http://localhost:3000";

const shared = {
  turbopack: { root: import.meta.dirname },
  agentRules: false, // otherwise next dev writes an AGENTS.md into this folder
};

export default (phase) =>
  phase === PHASE_DEVELOPMENT_SERVER
    ? {
        ...shared,
        // While developing, two servers run. This one passes on what belongs to the backend.
        rewrites: async () => ["/api/:path*", "/uploads/:path*"].map((source) => ({ source, destination: backend + source })),
      }
    : {
        ...shared,
        // Every page becomes a file in out/, which backend/pages.js serves. The hosting runs one Node.js app, without Next.js.
        output: "export",
      };

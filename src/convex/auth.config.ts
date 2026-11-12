import type { AuthConfig } from "convex/server";

// Convex Auth: the deployment issues its own tokens (iss = CONVEX_SITE_URL)
// and serves the OIDC discovery routes added in convex/http.ts.
// Keep this as the default provider type; "customJwt" rejects tokens
// without a `kid` header and sign-in would never complete.
export default {
  providers: [
    {
      domain: process.env.CONVEX_SITE_URL!,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const msal = require("@azure/msal-node");

const tenantId = "22222222-2222-2222-2222-222222222222";
const clientId = "11111111-1111-1111-1111-111111111111";
const oid = "33333333-3333-3333-3333-333333333333";
const authority = `https://login.microsoftonline.com/${tenantId}`;
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const reply = (body) => ({ headers: {}, status: 200, body });

let idTokenNonce;
const networkClient = {
  sendGetRequestAsync: async (url) =>
    reply(
      url.includes("openid-configuration")
        ? {
            authorization_endpoint: `${authority}/oauth2/v2.0/authorize`,
            token_endpoint: `${authority}/oauth2/v2.0/token`,
            end_session_endpoint: `${authority}/oauth2/v2.0/logout`,
            issuer: `${authority}/v2.0`,
            jwks_uri: `${authority}/discovery/v2.0/keys`,
          }
        : {
            tenant_discovery_endpoint: `${authority}/v2.0/.well-known/openid-configuration`,
            metadata: [],
          }
    ),
  sendPostRequestAsync: async () => {
    const now = Math.floor(Date.now() / 1000);
    const claims = {
      aud: clientId,
      iss: `${authority}/v2.0`,
      iat: now,
      exp: now + 3600,
      nonce: idTokenNonce,
      oid,
      sub: "subject",
      tid: tenantId,
      name: "測試使用者",
      preferred_username: "user@example.com",
      ver: "2.0",
    };
    return reply({
      token_type: "Bearer",
      scope: "openid profile email",
      expires_in: 3600,
      access_token: "access-token",
      id_token: `${encode({ alg: "RS256", typ: "JWT" })}.${encode(claims)}.signature`,
      client_info: encode({ uid: oid, utid: tenantId }),
    });
  },
};

// Only the network is faked, so MSAL's own request and nonce validation still runs.
describe("Entra authorization code flow through MSAL", () => {
  const msalModule = require.cache[require.resolve("@azure/msal-node")];
  const originalExports = msalModule.exports;
  let entra;

  beforeEach(() => {
    vi.stubEnv("AZURE_TENANT_ID", tenantId);
    vi.stubEnv("AZURE_CLIENT_ID", clientId);
    vi.stubEnv("AZURE_CLIENT_SECRET", "secret");
    vi.stubEnv("AUTH_SESSION_SECRET", "s".repeat(32));
    vi.stubEnv("ENTRA_REDIRECT_URI", "https://pixora.example/api/auth/entra/callback");
    msalModule.exports = {
      ...msal,
      ConfidentialClientApplication: class extends msal.ConfidentialClientApplication {
        constructor(config) {
          super({ ...config, system: { networkClient } });
        }
      },
    };
    delete require.cache[require.resolve("../entra")];
    entra = require("../entra");
  });

  afterEach(() => {
    msalModule.exports = originalExports;
    delete require.cache[require.resolve("../entra")];
    vi.unstubAllEnvs();
  });

  const startLogin = async () => {
    const { url, state } = await entra.buildEntraAuthorizationUrl({ returnTo: "/gallery" });
    return { state, nonce: new URL(url).searchParams.get("nonce") };
  };

  it("signs in when the ID token carries the nonce issued at the start of the login", async () => {
    const { state, nonce } = await startLogin();
    idTokenNonce = nonce;

    await expect(
      entra.redeemEntraAuthorizationCode({ code: "code", state, expectedState: state })
    ).resolves.toMatchObject({
      returnTo: "/gallery",
      provider: "entra",
      providerSubject: oid,
      user: { displayName: "測試使用者", email: "user@example.com" },
    });
  });

  it.each(["another-login", undefined])("rejects an ID token with nonce %s", async (nonce) => {
    const { state } = await startLogin();
    idTokenNonce = nonce;

    await expect(
      entra.redeemEntraAuthorizationCode({ code: "code", state, expectedState: state })
    ).rejects.toThrow(/nonce/i);
  });
});

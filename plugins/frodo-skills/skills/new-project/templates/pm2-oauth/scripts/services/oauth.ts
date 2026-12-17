// A mock OAuth 2.1 / OpenID Connect authorization server for local development, run by pm2
// (ecosystem.config.cjs): issuer http://127.0.0.1:9400 (OAUTH_ISSUER in .env.example), signed JWTs,
// its keys at /jwks. `/authorize` signs in at once, with no login page; the authorization code flow
// with PKCE, client credentials and refresh tokens work, as an MCP client's sign-in needs. It also
// answers RFC 8414 metadata (/.well-known/oauth-authorization-server) and dynamic client registration
// (POST /register, RFC 7591), which MCP clients use to sign in to a server they have not seen.
// Development only: anyone can get a token. pm2 loads this file with require(), so it has no
// top-level await.
import { Events, OAuth2Server } from "oauth2-mock-server";

const port = 9400;

async function main() {
  const server = new OAuth2Server();
  await server.issuer.keys.generate("RS256");
  const issuer = `http://127.0.0.1:${port}`;

  let registered = 0;
  server.service.addRoute("POST", "/register", (request, response) => {
    const metadata = typeof request.body === "object" && !Array.isArray(request.body) ? request.body : {};
    registered += 1;
    response.writeHead(201, { "content-type": "application/json" });
    response.end(
      JSON.stringify({
        ...metadata,
        client_id: `dev-client-${registered}`,
        client_id_issued_at: Math.floor(Date.now() / 1000),
        token_endpoint_auth_method: "none",
      }),
    );
  });
  server.service.on(Events.BeforeWellKnownOpenIdConfiguration, (configuration) => {
    if (configuration.body) configuration.body.registration_endpoint = `${issuer}/register`;
  });
  // The same metadata at the OAuth address, which MCP clients look up first.
  server.service.addRoute("GET", "/.well-known/oauth-authorization-server", async (_request, response) => {
    const configuration = await fetch(`${issuer}/.well-known/openid-configuration`);
    response.writeHead(configuration.status, { "content-type": "application/json" });
    response.end(await configuration.text());
  });

  await server.start(port, "127.0.0.1");
  console.log(`Mock OAuth issuer on ${issuer} (metadata at ${issuer}/.well-known/openid-configuration)`);

  const shutdown = async () => {
    await server.stop();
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
  console.error("The mock OAuth server failed to start:", error);
  process.exit(1);
});

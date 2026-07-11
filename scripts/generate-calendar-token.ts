import dotenv from "dotenv";
import path from "path";
import { google } from "googleapis";
import http from "http";
import url from "url";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const clientId = process.env.GMAIL_CLIENT_ID;
const clientSecret = process.env.GMAIL_CLIENT_SECRET;

if (!clientId || clientId === "your-client-id.apps.googleusercontent.com") {
  console.error("Set GMAIL_CLIENT_ID in .env first");
  process.exit(1);
}

if (!clientSecret || clientSecret === "your-client-secret") {
  console.error("Set GMAIL_CLIENT_SECRET in .env first");
  process.exit(1);
}

const SCOPES = ["https://www.googleapis.com/auth/calendar"];
const PORT = 3002;
const REDIRECT_URI = `http://localhost:${PORT}`;

const oauth2Client = new google.auth.OAuth2(
  clientId,
  clientSecret,
  REDIRECT_URI
);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: "offline",
  scope: SCOPES,
  prompt: "consent",
});

const server = http.createServer(async (req, res) => {
  try {
    const query = url.parse(req.url ?? "", true).query;

    if (query.error) {
      res.end(`Error: ${query.error}`);
      console.error("Authorization error:", query.error);
      process.exit(1);
      return;
    }

    if (!query.code) {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(
        `<html><body><p>Authorization completed. You can close this tab.</p><script>window.close()</script></body></html>`
      );
      return;
    }

    const { tokens } = await oauth2Client.getToken(query.code as string);
    res.end(
      `<html><body><p>✅ Token obtained! You can close this tab.</p><script>window.close()</script></body></html>`
    );

    console.log("\n✅ Calendar refresh token obtained!\n");
    console.log("Add this to your .env file:\n");
    console.log(`GOOGLE_CALENDAR_REFRESH_TOKEN=${tokens.refresh_token}\n`);

    server.close();
    process.exit(0);
  } catch (err) {
    console.error("\nFailed to get token:", err);
    res.end("<html><body><p>Failed to get token. Check console.</p></body></html>");
    process.exit(1);
  }
});

server.listen(PORT, () => {
  console.log("\n1. Add this redirect URI in Google Cloud Console:");
  console.log(`   ${REDIRECT_URI}`);
  console.log("\n2. Visit this URL in your browser:\n");
  console.log(authUrl);
  console.log(`\nWaiting for authorization callback on http://localhost:${PORT} ...\n`);
});

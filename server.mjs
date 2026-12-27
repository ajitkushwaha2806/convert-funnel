import http from "node:http";
import crypto from "node:crypto";
import next from "next";
import { Server } from "socket.io";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const SESSION_COOKIE_NAME = "leadio_session";

function getAuthSecret() {
  return (
    process.env.AUTH_SECRET ||
    process.env.CLERK_SECRET_KEY ||
    "leadio-dev-auth-secret-change-in-prod"
  );
}

function parseCookies(cookieHeader = "") {
  const out = {};
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function verifySessionCookie(token) {
  if (!token || !token.includes(".")) return null;
  try {
    const [payloadB64, sigB64] = token.split(".");
    if (!payloadB64 || !sigB64) return null;

    const expectedSig = crypto
      .createHmac("sha256", getAuthSecret())
      .update(payloadB64)
      .digest("base64url");

    const a = Buffer.from(expectedSig, "utf8");
    const b = Buffer.from(sigB64, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    );
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(async () => {
  const httpServer = http.createServer((req, res) => {
    handle(req, res);
  });

  const io = new Server(httpServer, {
    path: "/socket.io",
    cors: {
      origin: true,
      credentials: true,
    },
  });

  io.use((socket, nextMiddleware) => {
    const cookies = parseCookies(socket.handshake.headers.cookie || "");
    const session = verifySessionCookie(cookies[SESSION_COOKIE_NAME]);
    if (!session) {
      return nextMiddleware(new Error("Unauthorized"));
    }
    socket.data.user = session;
    return nextMiddleware();
  });

  io.on("connection", (socket) => {
    socket.on("join:org", (organisationId) => {
      if (typeof organisationId === "string" && organisationId.trim()) {
        for (const room of socket.rooms) {
          if (room.startsWith("org:")) socket.leave(room);
        }
        socket.join(`org:${organisationId.trim()}`);
      }
    });

    socket.on("join:member", (memberId) => {
      if (typeof memberId === "string" && memberId.trim()) {
        for (const room of socket.rooms) {
          if (room.startsWith("member:")) socket.leave(room);
        }
        socket.join(`member:${memberId.trim()}`);
      }
    });
  });

  globalThis.__leadioSocketIO = io;

  httpServer.listen(port, hostname, () => {
    console.log(`> Leadio + Socket.IO ready on http://${hostname}:${port}`);
  });
});

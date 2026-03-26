const http = require("node:http");
const { createReadStream } = require("node:fs");
const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const DEFAULT_PUBLIC_DIR = path.join(__dirname, "..", "public");
const DEFAULT_DATA_FILE = path.join(__dirname, "..", "data", "leads.ndjson");
const MAX_BODY_BYTES = 10 * 1024;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8"
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function sendText(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(payload);
}

function validateSignup(input) {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid request payload." };
  }

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const company = typeof input.company === "string" ? input.company.trim() : "";
  const source = typeof input.source === "string" ? input.source.trim() : "landing-page";

  if (!name) {
    return { valid: false, error: "Name is required." };
  }

  if (!emailRegex.test(email)) {
    return { valid: false, error: "A valid email is required." };
  }

  return {
    valid: true,
    lead: {
      id: randomUUID(),
      name,
      email,
      company,
      source: source || "landing-page",
      createdAt: new Date().toISOString()
    }
  };
}

function normalizeUserName(email) {
  const base = email.split("@")[0] || "";
  const cleaned = base.replace(/[._-]+/g, " ").trim();

  if (!cleaned) {
    return "Team Member";
  }

  return cleaned
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

function validateLogin(input) {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Invalid request payload." };
  }

  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!emailRegex.test(email)) {
    return { valid: false, error: "A valid email is required." };
  }

  if (password.length < 6) {
    return { valid: false, error: "Password must be at least 6 characters." };
  }

  return {
    valid: true,
    user: {
      id: randomUUID(),
      name: normalizeUserName(email),
      email,
      company: "Paperclip"
    }
  };
}

function parseJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let total = 0;
    let data = "";

    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("Request body too large."));
        req.destroy();
        return;
      }

      data += chunk.toString("utf8");
    });

    req.on("end", () => {
      if (!data.trim()) {
        reject(new Error("Request body is required."));
        return;
      }

      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error("Request body must be valid JSON."));
      }
    });

    req.on("error", (error) => reject(error));
  });
}

function resolveStaticPath(publicDir, pathname) {
  const root = path.resolve(publicDir);
  const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const candidate = path.resolve(root, relativePath);

  if (!(candidate === root || candidate.startsWith(root + path.sep))) {
    return null;
  }

  return candidate;
}

async function serveStaticFile(res, publicDir, pathname) {
  const filePath = resolveStaticPath(publicDir, pathname);
  if (!filePath) {
    sendText(res, 403, "Forbidden");
    return;
  }

  try {
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) {
      sendText(res, 404, "Not Found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "application/octet-stream"
    });

    createReadStream(filePath).pipe(res);
  } catch {
    sendText(res, 404, "Not Found");
  }
}

function createServer(options = {}) {
  const publicDir = options.publicDir || DEFAULT_PUBLIC_DIR;
  const dataFile = options.dataFile || DEFAULT_DATA_FILE;

  return http.createServer(async (req, res) => {
    const host = req.headers.host || "localhost";
    const url = new URL(req.url || "/", `http://${host}`);

    if (req.method === "GET" && url.pathname === "/api/health") {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/signup") {
      let payload;
      try {
        payload = await parseJsonBody(req);
      } catch (error) {
        sendJson(res, 400, { ok: false, error: error.message });
        return;
      }

      const result = validateSignup(payload);
      if (!result.valid) {
        sendJson(res, 400, { ok: false, error: result.error });
        return;
      }

      try {
        await fs.mkdir(path.dirname(dataFile), { recursive: true });
        await fs.appendFile(dataFile, `${JSON.stringify(result.lead)}\n`, "utf8");
      } catch {
        sendJson(res, 500, {
          ok: false,
          error: "Could not persist signup. Please retry."
        });
        return;
      }

      sendJson(res, 201, {
        ok: true,
        message: "Signup captured.",
        leadId: result.lead.id
      });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/login") {
      let payload;
      try {
        payload = await parseJsonBody(req);
      } catch (error) {
        sendJson(res, 400, { ok: false, error: error.message });
        return;
      }

      const result = validateLogin(payload);
      if (!result.valid) {
        sendJson(res, 400, { ok: false, error: result.error });
        return;
      }

      sendJson(res, 200, {
        ok: true,
        message: "Login successful.",
        sessionToken: randomUUID(),
        user: result.user
      });
      return;
    }

    if (req.method === "GET") {
      await serveStaticFile(res, publicDir, url.pathname);
      return;
    }

    sendText(res, 405, "Method Not Allowed");
  });
}

module.exports = {
  createServer,
  validateLogin,
  validateSignup,
  parseJsonBody,
  DEFAULT_DATA_FILE,
  DEFAULT_PUBLIC_DIR
};

if (require.main === module) {
  const port = Number(process.env.PORT) || 3333;
  const server = createServer();

  server.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`MVP server running on http://localhost:${port}`);
  });
}

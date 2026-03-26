const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");

const { createServer } = require("../src/server");

async function request({ port, method, route, body }) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;

    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path: route,
        method,
        headers: {
          "Content-Type": "application/json",
          ...(payload ? { "Content-Length": Buffer.byteLength(payload) } : {})
        }
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => {
          raw += chunk.toString("utf8");
        });
        res.on("end", () => {
          let parsed = null;
          try {
            parsed = raw ? JSON.parse(raw) : null;
          } catch {
            parsed = raw;
          }

          resolve({
            statusCode: res.statusCode || 0,
            body: parsed
          });
        });
      }
    );

    req.on("error", reject);

    if (payload) {
      req.write(payload);
    }

    req.end();
  });
}

async function startTestServer() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "mvp-signup-"));
  const dataFile = path.join(tmpDir, "leads.ndjson");
  const publicDir = path.join(__dirname, "..", "public");
  const server = createServer({ dataFile, publicDir });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;

  return {
    port,
    dataFile,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}

test("POST /api/signup persists valid lead", async () => {
  const app = await startTestServer();

  try {
    const response = await request({
      port: app.port,
      method: "POST",
      route: "/api/signup",
      body: {
        name: "Ava Founder",
        email: "ava@example.com",
        company: "Momentum",
        source: "landing-page"
      }
    });

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.ok, true);
    assert.equal(typeof response.body.leadId, "string");

    const fileContents = await fs.readFile(app.dataFile, "utf8");
    const lines = fileContents.trim().split("\n");
    assert.equal(lines.length, 1);

    const savedLead = JSON.parse(lines[0]);
    assert.equal(savedLead.email, "ava@example.com");
    assert.equal(savedLead.name, "Ava Founder");
  } finally {
    await app.close();
  }
});

test("POST /api/signup rejects invalid email", async () => {
  const app = await startTestServer();

  try {
    const response = await request({
      port: app.port,
      method: "POST",
      route: "/api/signup",
      body: {
        name: "Ava Founder",
        email: "ava-at-example.com"
      }
    });

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.ok, false);
    assert.match(response.body.error, /valid email/i);
  } finally {
    await app.close();
  }
});

test("POST /api/signup rejects empty name", async () => {
  const app = await startTestServer();

  try {
    const response = await request({
      port: app.port,
      method: "POST",
      route: "/api/signup",
      body: {
        name: "",
        email: "ava@example.com"
      }
    });

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.ok, false);
    assert.match(response.body.error, /name is required/i);
  } finally {
    await app.close();
  }
});

test("POST /api/login accepts valid credentials", async () => {
  const app = await startTestServer();

  try {
    const response = await request({
      port: app.port,
      method: "POST",
      route: "/api/login",
      body: {
        email: "ava@example.com",
        password: "launch123"
      }
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.ok, true);
    assert.equal(response.body.user.email, "ava@example.com");
    assert.equal(response.body.user.name, "Ava");
    assert.equal(typeof response.body.sessionToken, "string");
  } finally {
    await app.close();
  }
});

test("POST /api/login rejects short password", async () => {
  const app = await startTestServer();

  try {
    const response = await request({
      port: app.port,
      method: "POST",
      route: "/api/login",
      body: {
        email: "ava@example.com",
        password: "123"
      }
    });

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.ok, false);
    assert.match(response.body.error, /at least 6 characters/i);
  } finally {
    await app.close();
  }
});

test("POST /api/login rejects invalid email", async () => {
  const app = await startTestServer();

  try {
    const response = await request({
      port: app.port,
      method: "POST",
      route: "/api/login",
      body: {
        email: "ava-at-example.com",
        password: "launch123"
      }
    });

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.ok, false);
    assert.match(response.body.error, /valid email/i);
  } finally {
    await app.close();
  }
});

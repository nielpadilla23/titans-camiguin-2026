const {
  getAdminConfig,
  timingSafeEqualStr,
  signSessionToken,
  getAdminSession,
  setSessionCookie,
  clearSessionCookie,
} = require("./_auth");

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  if (req.body && typeof req.body === "object") {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) {
        reject(new Error("Request payload too large."));
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

module.exports = async function handler(req, res) {
  const config = getAdminConfig();

  if (req.method === "GET") {
    const session = getAdminSession(req);
    return sendJson(res, 200, {
      authenticated: Boolean(session),
      configured: config.configured,
      username: session ? session.user : null,
    });
  }

  if (req.method === "POST") {
    let body;
    try {
      body = await parseBody(req);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }

    const action = typeof body.action === "string" ? body.action : "login";

    if (action === "logout") {
      clearSessionCookie(req, res);
      return sendJson(res, 200, { authenticated: false, configured: config.configured });
    }

    if (action === "login") {
      if (!config.configured) {
        return sendJson(res, 503, {
          error:
            "ADMIN_PASSWORD is not set yet. Add ADMIN_PASSWORD in Vercel → Settings → Environment Variables and redeploy.",
        });
      }

      const username = typeof body.username === "string" ? body.username.trim() : "";
      const password = typeof body.password === "string" ? body.password : "";

      const userMatch = timingSafeEqualStr(
        username.toLowerCase(),
        config.username.toLowerCase()
      );
      const passMatch = timingSafeEqualStr(password, config.password);

      if (!userMatch || !passMatch) {
        return sendJson(res, 401, { error: "Invalid admin username or password." });
      }

      const token = signSessionToken(config.username);
      setSessionCookie(req, res, token);
      return sendJson(res, 200, {
        authenticated: true,
        configured: true,
        username: config.username,
      });
    }

    return sendJson(res, 400, { error: "Unknown auth action." });
  }

  res.setHeader("Allow", "GET, POST");
  return sendJson(res, 405, { error: "Method not allowed." });
};

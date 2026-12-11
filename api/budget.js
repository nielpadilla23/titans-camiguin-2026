const crypto = require("crypto");
const { getAdminSession, getAdminConfig } = require("./_auth");
const {
  VALID_CATEGORIES,
  DEFAULT_CONTRIBUTORS,
  getPool,
  ensureSchemaAndSeed,
  getMeta,
  bumpVersion,
  readFullState,
} = require("./_db");

const MAX_CONTRIBUTION = 5000;

function makeId(prefix) {
  if (typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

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
      if (raw.length > 1024 * 1024) {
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

function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

module.exports = async function handler(req, res) {
  try {
    await ensureSchemaAndSeed();
  } catch (err) {
    return sendJson(res, 500, {
      error: "Database connection failed.",
      details: err.message,
    });
  }

  const db = getPool();

  if (req.method === "GET") {
    const client = await db.connect();
    try {
      const url = new URL(req.url, "http://localhost");
      const sinceParam = url.searchParams.get("since");
      const since = sinceParam !== null ? Number(sinceParam) : null;

      if (since !== null && Number.isFinite(since)) {
        const meta = await getMeta(client);
        if (meta.version === since) {
          return sendJson(res, 200, {
            unchanged: true,
            version: meta.version,
            updatedAt: meta.updatedAt,
          });
        }
      }

      const fullState = await readFullState(client);
      return sendJson(res, 200, fullState);
    } catch (err) {
      return sendJson(res, 500, { error: "Failed to load budget data.", details: err.message });
    } finally {
      client.release();
    }
  }

  if (req.method === "POST") {
    const adminConfig = getAdminConfig();
    if (!adminConfig.configured) {
      return sendJson(res, 503, {
        error: "ADMIN_PASSWORD is not configured on the server yet.",
      });
    }

    const session = getAdminSession(req);
    if (!session) {
      return sendJson(res, 401, {
        error: "Admin login required to make changes.",
      });
    }

    let body;
    try {
      body = await parseBody(req);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }

    const action = typeof body.action === "string" ? body.action : "";
    const payload = body.payload && typeof body.payload === "object" ? body.payload : {};

    const client = await db.connect();
    try {
      await client.query("BEGIN");

      if (action === "add_contributor") {
        const name = typeof payload.name === "string" ? payload.name.trim().slice(0, 60) : "";
        const paid = roundMoney(payload.paid);

        if (!name) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Please enter the participant's name." });
        }
        if (!Number.isFinite(paid) || paid < 0) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Contribution cannot be negative." });
        }
        if (paid > MAX_CONTRIBUTION) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Maximum contribution is ₱5,000 per head." });
        }

        const id = makeId("c");
        await client.query(
          `INSERT INTO contributors (id, name, paid) VALUES ($1, $2, $3)`,
          [id, name, paid]
        );
      } else if (action === "update_contributor") {
        const id = typeof payload.id === "string" ? payload.id.trim() : "";
        const name = typeof payload.name === "string" ? payload.name.trim().slice(0, 60) : "";
        const paid = roundMoney(payload.paid);

        if (!id || !name) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Valid contributor ID and name are required." });
        }
        if (!Number.isFinite(paid) || paid < 0) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Contribution cannot be negative." });
        }
        if (paid > MAX_CONTRIBUTION) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Maximum contribution is ₱5,000 per head." });
        }

        await client.query(
          `UPDATE contributors SET name = $1, paid = $2 WHERE id = $3`,
          [name, paid, id]
        );
      } else if (action === "delete_contributor") {
        const id = typeof payload.id === "string" ? payload.id.trim() : "";
        if (!id) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Contributor ID is required." });
        }

        await client.query(`DELETE FROM contributors WHERE id = $1`, [id]);
        await client.query(
          `UPDATE expense_items SET participant_ids = array_remove(participant_ids, $1) WHERE $1 = ANY(participant_ids)`,
          [id]
        );
      } else if (action === "add_expense") {
        const categoryId = typeof payload.categoryId === "string" ? payload.categoryId : "";
        const name = typeof payload.name === "string" ? payload.name.trim().slice(0, 100) : "";
        const amount = roundMoney(payload.amount);
        const splitMode = payload.splitMode === "custom" ? "custom" : "all";
        const participantIds =
          splitMode === "custom" && Array.isArray(payload.participantIds)
            ? payload.participantIds.map(String).filter(Boolean)
            : [];

        if (!VALID_CATEGORIES.includes(categoryId)) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Invalid expense category." });
        }
        if (!name) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Please enter an expense name." });
        }
        if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Please enter an amount greater than ₱0." });
        }
        if (splitMode === "custom" && participantIds.length === 0) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Select at least 1 participant." });
        }

        const id = makeId(`e_${categoryId}`);
        await client.query(
          `INSERT INTO expense_items (id, category_id, name, amount, split_mode, participant_ids)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [id, categoryId, name, amount, splitMode, participantIds]
        );
      } else if (action === "update_expense") {
        const id = typeof payload.id === "string" ? payload.id.trim() : "";
        const categoryId = typeof payload.categoryId === "string" ? payload.categoryId : "";
        const name = typeof payload.name === "string" ? payload.name.trim().slice(0, 100) : "";
        const amount = roundMoney(payload.amount);
        const splitMode = payload.splitMode === "custom" ? "custom" : "all";
        const participantIds =
          splitMode === "custom" && Array.isArray(payload.participantIds)
            ? payload.participantIds.map(String).filter(Boolean)
            : [];

        if (!id || !name) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Expense ID and name are required." });
        }
        if (categoryId && !VALID_CATEGORIES.includes(categoryId)) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Invalid expense category." });
        }
        if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Please enter an amount greater than ₱0." });
        }
        if (splitMode === "custom" && participantIds.length === 0) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Select at least 1 participant." });
        }

        if (categoryId) {
          await client.query(
            `UPDATE expense_items
             SET category_id = $1, name = $2, amount = $3, split_mode = $4, participant_ids = $5
             WHERE id = $6`,
            [categoryId, name, amount, splitMode, participantIds, id]
          );
        } else {
          await client.query(
            `UPDATE expense_items
             SET name = $1, amount = $2, split_mode = $3, participant_ids = $4
             WHERE id = $5`,
            [name, amount, splitMode, participantIds, id]
          );
        }
      } else if (action === "delete_expense") {
        const id = typeof payload.id === "string" ? payload.id.trim() : "";
        if (!id) {
          await client.query("ROLLBACK");
          return sendJson(res, 400, { error: "Expense ID is required." });
        }
        await client.query(`DELETE FROM expense_items WHERE id = $1`, [id]);
      } else if (action === "clear_expenses") {
        await client.query(`DELETE FROM expense_items`);
      } else if (action === "reset_defaults") {
        await client.query(`DELETE FROM expense_items`);
        await client.query(`DELETE FROM contributors`);
        for (let i = 0; i < DEFAULT_CONTRIBUTORS.length; i += 1) {
          const person = DEFAULT_CONTRIBUTORS[i];
          await client.query(
            `INSERT INTO contributors (id, name, paid, created_at)
             VALUES ($1, $2, $3, NOW() + ($4 || ' milliseconds')::INTERVAL)`,
            [person.id, person.name, person.paid, i * 10]
          );
        }
      } else {
        await client.query("ROLLBACK");
        return sendJson(res, 400, { error: `Unknown action: ${action}` });
      }

      await bumpVersion(client);
      const freshState = await readFullState(client);
      await client.query("COMMIT");
      return sendJson(res, 200, freshState);
    } catch (err) {
      await client.query("ROLLBACK");
      return sendJson(res, 500, { error: "Database update failed.", details: err.message });
    } finally {
      client.release();
    }
  }

  res.setHeader("Allow", "GET, POST");
  return sendJson(res, 405, { error: "Method not allowed." });
};

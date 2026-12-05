// End-to-end API tests against a real MongoDB (database `moneyflow_test`, dropped afterwards).
// Needs MongoDB running locally, or set TEST_MONGODB_URI.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET ??= "test-secret-test-secret-test-secret-123456";
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017/moneyflow_test";
process.env.CORS_ORIGINS = "http://localhost:8080";

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

const { createApp } = await import("../app.js");
const { connectDB, disconnectDB } = await import("../utils/db.js");
const { userService } = await import("../services/user.service.js");
const { User } = await import("../models/User.js");

let server;
let base;

async function call(method, path, { token, body, headers } = {}) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers };
}

async function login(email, password) {
  const r = await call("POST", "/auth/login", { body: { email, password } });
  assert.equal(r.status, 200);
  return r.body.data.token;
}

before(async () => {
  await connectDB();
  await mongoose.connection.dropDatabase();
  await User.init();
  await userService.create({ name: "Mayank", email: "m@example.com", password: "password123" });
  await userService.create({ name: "Other", email: "o@example.com", password: "password123" });
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((r) => server.close(r));
  await mongoose.connection.dropDatabase();
  await disconnectDB();
});

describe("auth", () => {
  it("registers a user, then they can log in; duplicate email is 409", async () => {
    const body = { name: "  New User ", email: "New@Example.com", password: "longenough1" };
    const r = await call("POST", "/auth/register", { body });
    assert.equal(r.status, 201);
    assert.deepEqual(r.body.data.user, { id: r.body.data.user.id, name: "New User", email: "new@example.com", theme: "dark" });
    assert.equal(r.body.data.token, undefined);
    assert.equal((await call("POST", "/auth/register", { body })).status, 409);
    await login("new@example.com", "longenough1");
  });

  it("validates registration input", async () => {
    const r = await call("POST", "/auth/register", { body: { name: "", email: "x", password: "short" } });
    assert.equal(r.status, 422);
    assert.deepEqual(Object.keys(r.body.errors).sort(), ["email", "name", "password"]);
  });

  it("rejects wrong credentials with 401 and a message", async () => {
    const r = await call("POST", "/auth/login", { body: { email: "m@example.com", password: "nope" } });
    assert.equal(r.status, 401);
    assert.equal(r.body.message, "Invalid email or password");
  });

  it("rejects unknown email the same way", async () => {
    const r = await call("POST", "/auth/login", { body: { email: "x@example.com", password: "nope" } });
    assert.equal(r.status, 401);
  });

  it("validates the login payload (422 + field errors)", async () => {
    const r = await call("POST", "/auth/login", { body: { email: "bad" } });
    assert.equal(r.status, 422);
    assert.ok(r.body.errors.email);
    assert.ok(r.body.errors.password);
  });

  it("logs in, returns user without secrets, and GET /users/me works", async () => {
    const r = await call("POST", "/auth/login", { body: { email: "M@Example.com", password: "password123" } });
    assert.equal(r.status, 200);
    assert.deepEqual(Object.keys(r.body.data.user).sort(), ["email", "id", "name", "theme"]);
    const me = await call("GET", "/users/me", { token: r.body.data.token });
    assert.equal(me.status, 200);
    assert.equal(me.body.data.email, "m@example.com");
  });

  it("requires a valid token on protected routes", async () => {
    assert.equal((await call("GET", "/expenses")).status, 401);
    assert.equal((await call("GET", "/expenses", { token: "garbage" })).status, 401);
  });

  it("logout revokes the token", async () => {
    const token = await login("m@example.com", "password123");
    assert.equal((await call("POST", "/auth/logout", { token })).status, 204);
    assert.equal((await call("GET", "/users/me", { token })).status, 401);
  });
});

describe("profile", () => {
  it("PATCH /users/me updates name and theme, and validates", async () => {
    const token = await login("m@example.com", "password123");
    const ok = await call("PATCH", "/users/me", { token, body: { name: "  Mayank S  ", theme: "light" } });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.name, "Mayank S");
    assert.equal(ok.body.data.theme, "light");
    assert.equal((await call("PATCH", "/users/me", { token, body: { theme: "neon" } })).status, 422);
    assert.equal((await call("PATCH", "/users/me", { token, body: {} })).status, 422);
  });
});

describe("expenses", () => {
  const payload = {
    category: "food",
    amount: 250,
    description: "Coffee",
    date: "2025-01-20T00:00:00.000Z",
    paymentMethod: "UPI",
    recurring: false,
  };

  it("supports full CRUD with the documented shape", async () => {
    const token = await login("m@example.com", "password123");
    const created = await call("POST", "/expenses", { token, body: payload });
    assert.equal(created.status, 201);
    const e = created.body.data;
    assert.match(e.id, /^[0-9a-f]{24}$/);
    assert.equal(e.date, payload.date);
    assert.equal(e._id, undefined);
    assert.equal(e.user, undefined);

    const list = await call("GET", "/expenses", { token });
    assert.equal(list.body.data.length, 1);

    const updated = await call("PUT", `/expenses/${e.id}`, { token, body: { ...payload, amount: 300 } });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.amount, 300);

    assert.equal((await call("DELETE", `/expenses/${e.id}`, { token })).status, 204);
    assert.equal((await call("GET", "/expenses", { token })).body.data.length, 0);
    assert.equal((await call("DELETE", `/expenses/${e.id}`, { token })).status, 404);
  });

  it("validates input", async () => {
    const token = await login("m@example.com", "password123");
    const r = await call("POST", "/expenses", {
      token,
      body: { ...payload, amount: -5, category: "bogus", paymentMethod: "Barter", date: "yesterday" },
    });
    assert.equal(r.status, 422);
    assert.deepEqual(Object.keys(r.body.errors).sort(), ["amount", "category", "date", "paymentMethod"]);
  });

  it("returns expenses grouped by UTC day for a valid month", async () => {
    const token = await login("m@example.com", "password123");
    const first = await call("POST", "/expenses", {
      token,
      body: { ...payload, date: "2025-01-20T09:00:00.000Z" },
    });
    const second = await call("POST", "/expenses", {
      token,
      body: { ...payload, amount: 100, date: "2025-01-20T12:00:00.000Z" },
    });
    const nextMonth = await call("POST", "/expenses", {
      token,
      body: { ...payload, date: "2025-02-01T00:00:00.000Z" },
    });

    const report = await call("GET", "/expenses/daily?month=2025-01", { token });
    assert.equal(report.status, 200);
    assert.equal(report.body.data.length, 1);
    assert.equal(report.body.data[0].date, "2025-01-20");
    assert.equal(report.body.data[0].total, 350);
    assert.equal(report.body.data[0].count, 2);
    assert.deepEqual(
      report.body.data[0].expenses.map(({ description }) => description),
      ["Coffee", "Coffee"],
    );

    const otherUser = await login("o@example.com", "password123");
    assert.deepEqual(
      (await call("GET", "/expenses/daily?month=2025-01", { token: otherUser })).body.data,
      [],
    );
    assert.equal((await call("GET", "/expenses/daily?month=2025-13", { token })).status, 422);
    assert.equal((await call("GET", "/expenses/daily", { token })).status, 422);

    await Promise.all(
      [first, second, nextMonth].map(({ body }) =>
        call("DELETE", `/expenses/${body.data.id}`, { token }),
      ),
    );
  });

  it("returns 404 for malformed ids", async () => {
    const token = await login("m@example.com", "password123");
    assert.equal((await call("PUT", "/expenses/not-an-id", { token, body: payload })).status, 404);
    assert.equal((await call("DELETE", "/expenses/not-an-id", { token })).status, 404);
  });

  it("isolates data between users", async () => {
    const mine = await login("m@example.com", "password123");
    const theirs = await login("o@example.com", "password123");
    const { body } = await call("POST", "/expenses", { token: mine, body: payload });
    assert.equal((await call("GET", "/expenses", { token: theirs })).body.data.length, 0);
    assert.equal((await call("PUT", `/expenses/${body.data.id}`, { token: theirs, body: payload })).status, 404);
    assert.equal((await call("DELETE", `/expenses/${body.data.id}`, { token: theirs })).status, 404);
    assert.equal((await call("GET", "/expenses", { token: mine })).body.data.length, 1);
  });
});

describe("incomes", () => {
  const payload = { source: "Salary", amount: 50000, month: "2025-01", date: "2025-01-01T00:00:00.000Z" };

  it("supports full CRUD and validates month format", async () => {
    const token = await login("m@example.com", "password123");
    const created = await call("POST", "/incomes", { token, body: payload });
    assert.equal(created.status, 201);
    const id = created.body.data.id;
    assert.equal(created.body.data.month, "2025-01");
    const updated = await call("PUT", `/incomes/${id}`, { token, body: { ...payload, amount: 1 } });
    assert.equal(updated.body.data.amount, 1);
    assert.equal((await call("POST", "/incomes", { token, body: { ...payload, month: "2025-13" } })).status, 422);
    assert.equal((await call("DELETE", `/incomes/${id}`, { token })).status, 204);
    assert.equal((await call("GET", "/incomes", { token })).body.data.length, 0);
  });
});

describe("budgets", () => {
  it("creates, updates, rejects duplicate categories, deletes", async () => {
    const token = await login("m@example.com", "password123");
    const a = await call("POST", "/budgets", { token, body: { category: "food", amount: 5000 } });
    assert.equal(a.status, 201);
    const dup = await call("POST", "/budgets", { token, body: { category: "food", amount: 1 } });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.message, "A budget for this category already exists");

    const b = await call("POST", "/budgets", { token, body: { category: "transport", amount: 100 } });
    const clash = await call("PUT", `/budgets/${b.body.data.id}`, { token, body: { category: "food", amount: 9 } });
    assert.equal(clash.status, 409);

    const upd = await call("PUT", `/budgets/${a.body.data.id}`, { token, body: { category: "food", amount: 6000 } });
    assert.equal(upd.body.data.amount, 6000);
    assert.equal((await call("GET", "/budgets", { token })).body.data.length, 2);
    assert.equal((await call("DELETE", `/budgets/${a.body.data.id}`, { token })).status, 204);
  });
});

describe("goals", () => {
  it("creates, contributes (clamped at 0), lists in creation order, deletes", async () => {
    const token = await login("m@example.com", "password123");
    const g1 = await call("POST", "/goals", {
      token,
      body: { title: "Goa Trip", emoji: "🏖️", targetAmount: 25000, savedAmount: 1000 },
    });
    assert.equal(g1.status, 201);
    assert.equal(g1.body.data.savedAmount, 1000);
    await call("POST", "/goals", { token, body: { title: "Laptop", emoji: "💻", targetAmount: 100000, savedAmount: 0 } });

    const id = g1.body.data.id;
    const plus = await call("POST", `/goals/${id}/contributions`, { token, body: { amount: 500 } });
    assert.equal(plus.body.data.savedAmount, 1500);
    const minus = await call("POST", `/goals/${id}/contributions`, { token, body: { amount: -99999 } });
    assert.equal(minus.body.data.savedAmount, 0);
    assert.equal((await call("POST", `/goals/${id}/contributions`, { token, body: { amount: 0 } })).status, 422);
    assert.equal((await call("POST", `/goals/${"0".repeat(24)}/contributions`, { token, body: { amount: 5 } })).status, 404);

    const list = (await call("GET", "/goals", { token })).body.data;
    assert.deepEqual(list.map((g) => g.title), ["Goa Trip", "Laptop"]);
    assert.equal((await call("DELETE", `/goals/${id}`, { token })).status, 204);
  });
});

describe("platform", () => {
  it("handles CORS preflight for the frontend origin and blocks others", async () => {
    const ok = await fetch(`${base}/api/expenses`, {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:8080",
        "Access-Control-Request-Method": "PUT",
        "Access-Control-Request-Headers": "authorization,content-type",
      },
    });
    assert.equal(ok.status, 204);
    assert.equal(ok.headers.get("access-control-allow-origin"), "http://localhost:8080");
    assert.match(ok.headers.get("access-control-allow-methods"), /PUT/);

    const bad = await call("GET", "/health", { headers: { Origin: "http://evil.example" } });
    assert.equal(bad.status, 403);
  });

  it("returns JSON errors for unknown routes and malformed bodies", async () => {
    assert.equal((await call("GET", "/nope")).status, 404);
    const res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad",
    });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).message, "Malformed JSON body");
  });
});

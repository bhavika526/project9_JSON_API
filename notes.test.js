// Automated tests. Run them with: npm test
// They use the test runner that is built into Node.js, and start the app on a free port.

process.env.NODE_ENV = "test";   // keeps the request log quiet during the tests

const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert");
const app = require("../app");
const store = require("../data/store");

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);                                   // port 0 = any free port
  if (!server.listening) await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = "http://127.0.0.1:" + server.address().port;
});

after(() => {
  server.close();
  server.closeAllConnections();
});

beforeEach(() => {
  store.reset();                                            // every test starts with no notes
});

// Send a request and return { status, headers, data }
async function call(method, path, body, rawBody) {
  const options = { method: method };
  if (rawBody !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = rawBody;
  } else if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(baseUrl + path, options);
  const text = await response.text();
  return { status: response.status, headers: response.headers, data: text ? JSON.parse(text) : null };
}

// ---------- The in-memory storage (data/store.js) ----------
describe("store", () => {
  it("creates notes with increasing ids and timestamps", () => {
    const a = store.create({ title: "A", content: "first" });
    const b = store.create({ title: "B", content: "second" });
    assert.strictEqual(a.id, 1);
    assert.strictEqual(b.id, 2);
    assert.ok(a.createdAt && a.updatedAt);
  });

  it("does not reuse the id of a deleted note", () => {
    store.create({ title: "A", content: "" });
    store.remove(1);
    assert.strictEqual(store.create({ title: "B", content: "" }).id, 2);
  });

  it("returns copies, so the stored note cannot be changed from outside", () => {
    store.create({ title: "Original", content: "" });
    const note = store.getById(1);
    note.title = "Changed";
    assert.strictEqual(store.getById(1).title, "Original");
  });

  it("searches the title and the content, ignoring capital letters", () => {
    store.create({ title: "Groceries", content: "milk" });
    store.create({ title: "Work", content: "Send the REPORT" });
    assert.strictEqual(store.getAll("grocer").length, 1);
    assert.strictEqual(store.getAll("report").length, 1);
    assert.strictEqual(store.getAll("nothing").length, 0);
    assert.strictEqual(store.getAll().length, 2);
  });
});

// ---------- The API (CRUD routes) ----------
describe("general routes", () => {
  it("GET / describes the API", async () => {
    const res = await call("GET", "/");
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.name, "Notes API");
  });

  it("GET /health says the server is ok", async () => {
    const res = await call("GET", "/health");
    assert.deepStrictEqual(res.data, { status: "ok" });
  });

  it("an unknown address answers 404 as JSON", async () => {
    const res = await call("GET", "/api/unknown");
    assert.strictEqual(res.status, 404);
    assert.match(res.data.error, /Route not found/);
  });
});

describe("CREATE: POST /api/notes", () => {
  it("creates a note and answers 201 with a Location header", async () => {
    const res = await call("POST", "/api/notes", { title: "  Buy milk  ", content: "2 litres" });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.headers.get("location"), "/api/notes/1");
    assert.strictEqual(res.data.id, 1);
    assert.strictEqual(res.data.title, "Buy milk");           // spaces are trimmed
    assert.strictEqual(res.data.content, "2 litres");
  });

  it("uses an empty content when none is sent", async () => {
    const res = await call("POST", "/api/notes", { title: "Only a title" });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.content, "");
  });

  it("answers 400 when the title is missing, empty, too long or not text", async () => {
    for (const body of [{ content: "no title" }, { title: "   " }, { title: 42 }, { title: "x".repeat(101) }]) {
      const res = await call("POST", "/api/notes", body);
      assert.strictEqual(res.status, 400, JSON.stringify(body));
      assert.ok(res.data.error);
    }
  });

  it("answers 400 when the content is not text", async () => {
    const res = await call("POST", "/api/notes", { title: "Hi", content: 123 });
    assert.strictEqual(res.status, 400);
  });

  it("answers 400 for invalid JSON", async () => {
    const res = await call("POST", "/api/notes", undefined, "{ this is not json");
    assert.strictEqual(res.status, 400);
    assert.match(res.data.error, /not valid JSON/);
  });

  it("answers 400 when there is no body", async () => {
    const res = await call("POST", "/api/notes");
    assert.strictEqual(res.status, 400);
  });
});

describe("READ: GET /api/notes", () => {
  it("returns an empty array at the start", async () => {
    const res = await call("GET", "/api/notes");
    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(res.data, []);
  });

  it("returns all notes, and can search with ?search=", async () => {
    await call("POST", "/api/notes", { title: "Groceries", content: "milk" });
    await call("POST", "/api/notes", { title: "Homework", content: "maths" });
    assert.strictEqual((await call("GET", "/api/notes")).data.length, 2);
    const found = await call("GET", "/api/notes?search=grocer");
    assert.strictEqual(found.data.length, 1);
    assert.strictEqual(found.data[0].title, "Groceries");
  });

  it("returns one note by id", async () => {
    await call("POST", "/api/notes", { title: "Find me", content: "here" });
    const res = await call("GET", "/api/notes/1");
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.title, "Find me");
  });

  it("answers 404 for a note that does not exist", async () => {
    const res = await call("GET", "/api/notes/99");
    assert.strictEqual(res.status, 404);
    assert.match(res.data.error, /Note 99 was not found/);
  });

  it("answers 400 for an id that is not a positive whole number", async () => {
    for (const id of ["abc", "0", "-1", "1.5"]) {
      const res = await call("GET", "/api/notes/" + id);
      assert.strictEqual(res.status, 400, id);
    }
  });
});

describe("UPDATE: PUT and PATCH /api/notes/:id", () => {
  beforeEach(async () => {
    await call("POST", "/api/notes", { title: "Old title", content: "Old content" });
  });

  it("PUT replaces the title and the content", async () => {
    const res = await call("PUT", "/api/notes/1", { title: "New title", content: "New content" });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.title, "New title");
    assert.strictEqual(res.data.content, "New content");
    assert.ok(res.data.updatedAt >= res.data.createdAt);
  });

  it("PUT without a title answers 400", async () => {
    const res = await call("PUT", "/api/notes/1", { content: "Only content" });
    assert.strictEqual(res.status, 400);
  });

  it("PUT on a missing note answers 404", async () => {
    const res = await call("PUT", "/api/notes/50", { title: "x" });
    assert.strictEqual(res.status, 404);
  });

  it("PATCH changes only the fields that are sent", async () => {
    const res = await call("PATCH", "/api/notes/1", { content: "Only the content changed" });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.title, "Old title");
    assert.strictEqual(res.data.content, "Only the content changed");
  });

  it("PATCH with nothing to change answers 400", async () => {
    const res = await call("PATCH", "/api/notes/1", {});
    assert.strictEqual(res.status, 400);
  });

  it("PATCH on a missing note answers 404", async () => {
    const res = await call("PATCH", "/api/notes/50", { title: "x" });
    assert.strictEqual(res.status, 404);
  });
});

describe("DELETE: DELETE /api/notes/:id", () => {
  it("deletes a note and answers 204 with no body", async () => {
    await call("POST", "/api/notes", { title: "Delete me" });
    const res = await call("DELETE", "/api/notes/1");
    assert.strictEqual(res.status, 204);
    assert.strictEqual(res.data, null);
    assert.strictEqual((await call("GET", "/api/notes/1")).status, 404);
  });

  it("answers 404 when the note is already gone", async () => {
    const res = await call("DELETE", "/api/notes/1");
    assert.strictEqual(res.status, 404);
  });
});
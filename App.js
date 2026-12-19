// Creates the Express app. server.js starts it, and the tests use it without starting a real server.

const express = require("express");
const notesRouter = require("./routes/notes");

const app = express();

// Read JSON sent in the body of a request (POST, PUT, PATCH)
app.use(express.json());

// Print one line for every request, for example: GET /api/notes 200 3ms
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    if (process.env.NODE_ENV !== "test") {
      console.log(req.method + " " + req.originalUrl + " " + res.statusCode + " " + (Date.now() - start) + "ms");
    }
  });
  next();
});

// A welcome page that lists the endpoints
app.get("/", (req, res) => {
  res.json({
    name: "Notes API",
    version: "1.0.0",
    endpoints: [
      "GET    /api/notes",
      "GET    /api/notes/:id",
      "POST   /api/notes",
      "PUT    /api/notes/:id",
      "PATCH  /api/notes/:id",
      "DELETE /api/notes/:id"
    ]
  });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// The notes routes
app.use("/api/notes", notesRouter);

// Any other address: 404 as JSON
app.use((req, res) => {
  res.status(404).json({ error: "Route not found: " + req.method + " " + req.originalUrl });
});

// Errors: a JSON error is sent instead of an HTML page
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "The request body is not valid JSON." });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

module.exports = app;
// STEP 2: Express routes for CRUD (Create, Read, Update, Delete)
// All routes start with /api/notes (set in app.js)

const express = require("express");
const store = require("../data/store");

const router = express.Router();

// ---------- Helpers ----------

// Check the data sent by the user. "partial" is true for PATCH (only some fields are needed)
function validate(body, partial) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Send a JSON object in the request body." };
  }

  const value = {};

  if (!partial || "title" in body) {
    if (typeof body.title !== "string" || body.title.trim() === "") {
      return { error: "title is required and must be a non-empty string." };
    }
    if (body.title.trim().length > 100) {
      return { error: "title must be 100 characters or fewer." };
    }
    value.title = body.title.trim();
  }

  if ("content" in body) {
    if (typeof body.content !== "string") {
      return { error: "content must be a string." };
    }
    if (body.content.length > 5000) {
      return { error: "content must be 5000 characters or fewer." };
    }
    value.content = body.content;
  } else if (!partial) {
    value.content = "";
  }

  if (partial && Object.keys(value).length === 0) {
    return { error: "Send title and/or content to update the note." };
  }
  return { value };
}

function notFound(res, id) {
  return res.status(404).json({ error: "Note " + id + " was not found." });
}

// Runs for every route that has :id. It checks the id once, so the routes do not repeat it
router.param("id", (req, res, next, value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: "The id must be a positive whole number." });
  }
  req.noteId = id;
  next();
});

// ---------- Routes ----------

// READ all notes:  GET /api/notes   (optional: ?search=text)
router.get("/", (req, res) => {
  res.json(store.getAll(req.query.search));
});

// READ one note:  GET /api/notes/:id
router.get("/:id", (req, res) => {
  const note = store.getById(req.noteId);
  if (!note) return notFound(res, req.noteId);
  res.json(note);
});

// CREATE a note:  POST /api/notes
router.post("/", (req, res) => {
  const result = validate(req.body, false);
  if (result.error) return res.status(400).json({ error: result.error });

  const note = store.create(result.value);
  res.status(201).location("/api/notes/" + note.id).json(note);
});

// UPDATE a whole note:  PUT /api/notes/:id   (title is required)
router.put("/:id", (req, res) => {
  const result = validate(req.body, false);
  if (result.error) return res.status(400).json({ error: result.error });

  const note = store.update(req.noteId, result.value);
  if (!note) return notFound(res, req.noteId);
  res.json(note);
});

// UPDATE part of a note:  PATCH /api/notes/:id   (send only what changes)
router.patch("/:id", (req, res) => {
  const result = validate(req.body, true);
  if (result.error) return res.status(400).json({ error: result.error });

  const note = store.update(req.noteId, result.value);
  if (!note) return notFound(res, req.noteId);
  res.json(note);
});

// DELETE a note:  DELETE /api/notes/:id   (answers 204 No Content)
router.delete("/:id", (req, res) => {
  if (!store.remove(req.noteId)) return notFound(res, req.noteId);
  res.status(204).end();
});

module.exports = router;
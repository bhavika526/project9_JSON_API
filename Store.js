// STEP 3: in-memory storage.
// The notes are kept in a normal JavaScript array. Nothing is written to a file or a
// database, so all notes are lost when the server stops. That is fine for learning.

let notes = [];
let nextId = 1;

// Return a copy, so the rest of the program cannot change the stored note by accident
function copy(note) {
  return { ...note };
}

// READ all notes. The optional "search" text is looked for in the title and the content
function getAll(search) {
  let result = notes;

  if (search) {
    const text = String(search).toLowerCase();
    result = notes.filter(
      (note) => note.title.toLowerCase().includes(text) || note.content.toLowerCase().includes(text)
    );
  }
  return result.map(copy);
}

// READ one note (returns undefined when there is no note with that id)
function getById(id) {
  const note = notes.find((item) => item.id === id);
  return note ? copy(note) : undefined;
}

// CREATE a note
function create({ title, content }) {
  const now = new Date().toISOString();
  const note = { id: nextId++, title, content, createdAt: now, updatedAt: now };
  notes.push(note);
  return copy(note);
}

// UPDATE a note (only the fields in "changes" are replaced)
function update(id, changes) {
  const note = notes.find((item) => item.id === id);
  if (!note) return undefined;

  if (changes.title !== undefined) note.title = changes.title;
  if (changes.content !== undefined) note.content = changes.content;
  note.updatedAt = new Date().toISOString();
  return copy(note);
}

// DELETE a note (returns true when it was deleted, false when it was not found)
function remove(id) {
  const index = notes.findIndex((item) => item.id === id);
  if (index === -1) return false;

  notes.splice(index, 1);
  return true;
}

// Two sample notes, added when the server starts
function seed() {
  create({ title: "Welcome", content: "This is your first note. Try the API with Postman." });
  create({ title: "Shopping list", content: "Milk, eggs and bread" });
}

// Empty the array (used by the tests)
function reset() {
  notes = [];
  nextId = 1;
}

module.exports = { getAll, getById, create, update, remove, seed, reset };
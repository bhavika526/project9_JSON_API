// Starts the server. Run it with: npm start

const app = require("./app");
const store = require("./data/store");

const PORT = process.env.PORT || 3000;

store.seed();   // add two sample notes

app.listen(PORT, (error) => {
  if (error) {
    console.error("Could not start the server:", error.message);
    process.exit(1);
  }
  console.log("Notes API is running at http://localhost:" + PORT);
});
JSON API for a Notes App

Project Overview
The JSON API for a Notes App is a backend application developed using Node.js, Express.js and JavaScript. It provides REST API endpoints to create, read, update and delete notes.
The application uses an in-memory JavaScript array for storing notes instead of an external database. It returns data in JSON format and allows API testing through Postman.

Technologies Used
Node.js – JavaScript runtime environment.
Express.js – Backend web framework.
JavaScript – Application programming language.
JSON – Data exchange format.
Postman – API testing tool.
Supertest – Automated API testing library.
Node.js Test Runner – Executes automated tests.

Project Folder Structure
notes-api-project/
package.json
package-lock.json
app.js
server.js
store.js
notes.js
notes.test.js
README.md
node_modules/

How to Run the Project
Open the project folder in Sublime Text.
Open Command Prompt or Git Bash inside the folder.
Run npm install.
Run npm start.
The server starts at http://localhost:3000.
Open Postman.
Test the API endpoints using GET, POST, PUT and DELETE methods.
Run npm test to execute automated tests.

Advantages
Easy to understand and implement.
No external database is required.
Supports all basic CRUD operations.
Uses structured JSON data.
Provides reusable API routes.

Includes error handling and validation.

Demonstrates REST API development.

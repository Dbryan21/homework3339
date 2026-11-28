# CIS 3339 Homework 1 | Registrar

Registrar manages students, courses, enrollments, and class rosters. The Vue 3 frontend uses the Composition API, Vue Router, and Pinia. An Express server serves the compiled application and provides a REST API backed by local MongoDB Community Edition.

## Run locally

Install Node.js 22 or later (with npm) and MongoDB Community Edition. Start the MongoDB service first. On Windows, if MongoDB was installed as a service, open PowerShell as Administrator and run:

```powershell
Start-Service MongoDB
```

On a Linux system with MongoDB installed as a systemd service, run `sudo systemctl start mongod`. If you installed MongoDB manually, create a directory for MongoDB's data files and run `mongod --dbpath "<path-to-that-directory>"` in a separate terminal. Leave it running while using the application.

From the project root, where `package.json` and `.env` are located, run:

```sh
npm install
npm run build
npm start
```

Open **http://localhost:3000**. The server also handles direct visits and refreshes at `/students`, `/courses`, and `/enrollments`. To stop the app, press Ctrl+C. Restart with `npm start`. Use `npm ci` in place of `npm install` for a clean installation from the lockfile.

## Configuration

The committed root `.env` contains:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/cis3339_homework1
PORT=3000
```

`MONGODB_URI` is required. `PORT` defaults to 3000. Startup creates the collections and indexes automatically, including against a new database. No seed or migration step is needed. The first visit shows empty directories.

## Using Registrar

- **Students** — add a name, student ID, phone, and ZIP code. Search by any part of the name or ID. Phone numbers, ZIP codes, and student IDs are stored as text to preserve formatting and leading zeros.
- **Courses** — add a course ID and name, search the catalog, or delete a course. Course IDs are trimmed and normalized to uppercase.
- **Enrollments** — select an existing student and course to register. The course roster updates after enrollment. Select another course under **View course** to inspect its roster.

Deleting a student or course also deletes the associated enrollments. Other records remain available. Duplicate student IDs, course IDs, and student/course pairs are rejected.

## Implementation

`frontend/src/views/` contains the directory and enrollment screens. Shared directory data and HTTP calls are in `frontend/src/stores/records.js`. Reusable components present tables and action feedback. Vite compiles the frontend to `frontend/dist/`.

`backend/models.js` defines the three Mongoose schemas and unique indexes. Enrollments reference the MongoDB IDs of the student and course. The single Express process orders enrollment and deletion operations to prevent conflicting writes on a standalone MongoDB server. Deletions remove enrollment records before removing the parent.

| HTTP method | Endpoint | Operation |
| --- | --- | --- |
| GET, POST | `/api/students` | List students or create one with name, id, phone, and zip |
| DELETE | `/api/students/:key` | Delete a student and their enrollments |
| GET, POST | `/api/courses` | List courses or create one with id and name |
| DELETE | `/api/courses/:key` | Delete a course and its enrollments |
| POST | `/api/enrollments` | Enroll using student and course MongoDB IDs |
| GET | `/api/courses/:key/students` | List students enrolled in the course |

Use the returned `_id` for route parameters named `:key`. The API returns 201 for creation, 400 for invalid input, 404 for missing records, and 409 for duplicates.

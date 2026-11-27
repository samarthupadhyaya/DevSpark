# DevTinder Backend (Node.js + Express + PostgreSQL)

A backend built while following Akshay Saini's **Namaste Node.js Season 2**.
The course uses **MongoDB + Mongoose**, but this project uses **PostgreSQL + `pg` (node-postgres)** instead.

> **Scope:** EP-01 to EP-07.

---

## What Is Built

- An Express server running on port `3000`
- A PostgreSQL connection using a `pg` Pool
- A `users` table with constraints (the replacement for the Mongoose schema)
- Data sanitization and validation (the replacement for Mongoose schema validations)
- `POST /signup`: save a new user
- `GET /user`: find a user by email
- `GET /feed`: get all users
- `DELETE /user`: delete a user
- `PATCH /user/:userId`: update a user (only allowed fields)

---

## Tech Stack

| Tool | Purpose |
|---|---|
| Node.js | Runtime |
| Express | Server and routing |
| PostgreSQL | Database |
| `pg` | Connects Node.js to PostgreSQL |
| `dotenv` | Keeps credentials in a `.env` file |
| `validator` | Validates email, URL and other strings |

---

## Final Folder Structure

```
project-root/
 ├── .env
 ├── .gitignore
 ├── package.json
 └── src/
      ├── app.js
      ├── config/
      │    └── Database.js
      ├── models/
      │    └── user.js
      └── utils/
           └── validation.js
```

> Keep the file name exactly `Database.js`. On Linux and Mac, `database.js` is treated as a different file.

---

## Step-by-Step Setup

### Step 1: Install PostgreSQL

1. Download the installer from https://www.postgresql.org/download/
2. During installation, set a **password for the `postgres` user** and remember it.
3. Keep the default port `5432`.

Verify the installation:
```bash
psql --version
```

### Step 2: Create the Database

```bash
psql -U postgres
```
```sql
CREATE DATABASE devspark;
\l      -- lists all databases
\q      -- exit
```

### Step 3: Initialize the Project

```bash
npm init -y
```

### Step 4: Install Packages

```bash
npm install express pg dotenv validator
```

### Step 5: Create the `.env` File

Create `.env` in the project root:

```env
Pg_Host=localhost
Pg_PORT=5432
DB_User=postgres
Post_gres_Pswd=your_password_here
Pg_DB_Name=devspark
```

### Step 6: Create `.gitignore`

```
node_modules
.env
```

### Step 7: Create the Database Connection

Create `src/config/Database.js`. This replaces `mongoose.connect()`.

```javascript
const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  host: process.env.Pg_Host,
  port: process.env.Pg_PORT,
  user: process.env.DB_User,
  password: process.env.Post_gres_Pswd,
  database: process.env.Pg_DB_Name,
});

module.exports = pool;
```

### Step 8: Create the Validation File

Create `src/utils/validation.js`. This is the replacement for Mongoose's `validate`, `minLength`, `min`, `enum` and similar schema options, and it also cleans the data (sanitization).

```javascript
const validator = require("validator");

const ALLOWED_GENDERS = ["male", "female", "others"];

// isUpdate = true  -> only validate the fields that are present
// isUpdate = false -> signup, so required fields must be present
const validateUserData = (data, { isUpdate = false } = {}) => {
  const { firstName, lastName, emailId, password, age, gender, photoUrl, about, skills } = data;

  if (!isUpdate && (!firstName || !emailId || !password)) {
    throw new Error("firstName, emailId and password are required");
  }

  if (firstName !== undefined) {
    if (typeof firstName !== "string" || firstName.length < 4 || firstName.length > 50) {
      throw new Error("First name must be between 4 and 50 characters");
    }
  }

  if (lastName !== undefined && (typeof lastName !== "string" || lastName.length > 50)) {
    throw new Error("Last name must be at most 50 characters");
  }

  if (emailId !== undefined && !validator.isEmail(String(emailId))) {
    throw new Error("Invalid email address: " + emailId);
  }

  if (age !== undefined && (!Number.isInteger(age) || age < 18)) {
    throw new Error("Age must be a number and at least 18");
  }

  if (gender !== undefined && !ALLOWED_GENDERS.includes(gender)) {
    throw new Error("Gender data is not valid");
  }

  if (photoUrl !== undefined && !validator.isURL(String(photoUrl))) {
    throw new Error("Invalid photo URL: " + photoUrl);
  }

  if (about !== undefined && (typeof about !== "string" || about.length > 500)) {
    throw new Error("About must be at most 500 characters");
  }

  if (skills !== undefined) {
    if (!Array.isArray(skills)) {
      throw new Error("Skills must be an array");
    }
    if (skills.length > 10) {
      throw new Error("Skills cannot be more than 10");
    }
  }
};

module.exports = { validateUserData };
```

### Step 9: Create the User Model

Create `src/models/user.js`. This replaces the Mongoose `userSchema` and `User` model.

```javascript
const pool = require("../config/Database");

// Only these fields can be changed through the update API
const ALLOWED_UPDATES = ["photoUrl", "about", "gender", "age", "skills"];

// Like a schema: creates the table
const createUserTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      "firstName" VARCHAR(50) NOT NULL CHECK (char_length("firstName") >= 4),
      "lastName" VARCHAR(50),
      "emailId" VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(100) NOT NULL,
      age INT CHECK (age >= 18),
      gender VARCHAR(10) CHECK (gender IN ('male', 'female', 'others')),
      "photoUrl" TEXT DEFAULT 'https://geographyandyou.com/images/user-profile.png',
      about TEXT DEFAULT 'This is a default about of the user!',
      skills TEXT[] DEFAULT '{}',
      "createdAt" TIMESTAMP DEFAULT NOW(),
      "updatedAt" TIMESTAMP DEFAULT NOW()
    );
  `);

  // If the table already existed from before, make sure the new columns are there
  await pool.query(`
    ALTER TABLE users
      ADD COLUMN IF NOT EXISTS "photoUrl" TEXT DEFAULT 'https://geographyandyou.com/images/user-profile.png',
      ADD COLUMN IF NOT EXISTS about TEXT DEFAULT 'This is a default about of the user!',
      ADD COLUMN IF NOT EXISTS skills TEXT[] DEFAULT '{}';
  `);

  console.log("Users table ready");
};

// Like new User(data).save()
const createUser = async ({ firstName, lastName, emailId, password, age, gender, photoUrl, about, skills }) => {
  const result = await pool.query(
    `INSERT INTO users ("firstName", "lastName", "emailId", password, age, gender, "photoUrl", about, skills)
     VALUES ($1, $2, $3, $4, $5, $6,
             COALESCE($7::text, 'https://geographyandyou.com/images/user-profile.png'),
             COALESCE($8::text, 'This is a default about of the user!'),
             COALESCE($9::text[], '{}'))
     RETURNING *`,
    [
      firstName,
      lastName,
      emailId.toLowerCase().trim(), // sanitization: lowercase + trim
      password,
      age,
      gender,
      photoUrl,
      about,
      skills,
    ]
  );
  return result.rows[0];
};

// Like User.find({ emailId })
const findByEmail = async (emailId) => {
  const result = await pool.query(
    `SELECT * FROM users WHERE "emailId" = $1`,
    [String(emailId).toLowerCase().trim()]
  );
  return result.rows; // returns an array, like Mongoose find()
};

// Like User.find({})
const findAll = async () => {
  const result = await pool.query(`SELECT * FROM users`);
  return result.rows;
};

// Like User.findByIdAndDelete(id)
const deleteUserById = async (id) => {
  const result = await pool.query(
    `DELETE FROM users WHERE id = $1 RETURNING id`,
    [id]
  );
  return result.rowCount; // 1 = deleted, 0 = not found
};

// Like User.findByIdAndUpdate(id, data, { runValidators: true })
const updateUserById = async (id, data) => {
  const keys = Object.keys(data).filter((key) => ALLOWED_UPDATES.includes(key));

  if (keys.length === 0) {
    throw new Error("No valid fields to update");
  }

  // Builds: "age" = $1, "about" = $2 ...
  // Column names come only from ALLOWED_UPDATES, values go through $ placeholders
  const setClause = keys.map((key, index) => `"${key}" = $${index + 1}`).join(", ");
  const values = keys.map((key) => data[key]);

  const result = await pool.query(
    `UPDATE users
     SET ${setClause}, "updatedAt" = NOW()
     WHERE id = $${keys.length + 1}
     RETURNING *`,
    [...values, id]
  );
  return result.rows[0]; // undefined if the user was not found
};

module.exports = {
  ALLOWED_UPDATES,
  createUserTable,
  createUser,
  findByEmail,
  findAll,
  deleteUserById,
  updateUserById,
};
```

### Step 10: Create the Server and APIs

Create `src/app.js`:

```javascript
const express = require("express");
const pool = require("./config/Database");
const {
  ALLOWED_UPDATES,
  createUserTable,
  createUser,
  findByEmail,
  findAll,
  deleteUserById,
  updateUserById,
} = require("./models/user");
const { validateUserData } = require("./utils/validation");

const app = express();

app.use(express.json()); // lets us read req.body

// SIGNUP
app.post("/signup", async (req, res) => {
  try {
    validateUserData(req.body);
    await createUser(req.body);
    res.send("User added successfully!");
  } catch (err) {
    if (err.code === "23505") {
      return res.status(400).send("Email already exists");
    }
    res.status(400).send("ERROR: " + err.message);
  }
});

// GET USER BY EMAIL
app.get("/user", async (req, res) => {
  const userEmail = req.body.emailId;
  try {
    const users = await findByEmail(userEmail);
    if (users.length === 0) {
      res.status(404).send("user not found");
    } else {
      res.send(users);
    }
  } catch (err) {
    res.status(400).send("something went wrong");
  }
});

// FEED API: get all users
app.get("/feed", async (req, res) => {
  try {
    const users = await findAll();
    res.send(users);
  } catch (err) {
    res.status(400).send("something went wrong");
  }
});

// DELETE USER
app.delete("/user", async (req, res) => {
  const userId = Number(req.body.userId);
  try {
    if (!Number.isInteger(userId)) {
      throw new Error("A valid userId is required");
    }
    const deleted = await deleteUserById(userId);
    if (deleted === 0) {
      return res.status(404).send("user not found");
    }
    res.send("User deleted successfully");
  } catch (err) {
    res.status(400).send("ERROR: " + err.message);
  }
});

// UPDATE USER (PATCH)
app.patch("/user/:userId", async (req, res) => {
  const userId = Number(req.params.userId);
  const data = req.body;

  try {
    if (!Number.isInteger(userId)) {
      throw new Error("A valid userId is required");
    }

    // Data sanitization: reject fields that are not allowed to change
    const isUpdateAllowed = Object.keys(data).every((key) =>
      ALLOWED_UPDATES.includes(key)
    );
    if (!isUpdateAllowed) {
      throw new Error("Update not allowed");
    }

    validateUserData(data, { isUpdate: true });

    const user = await updateUserById(userId, data);
    if (!user) {
      return res.status(404).send("user not found");
    }
    res.send("User updated successfully");
  } catch (err) {
    res.status(400).send("UPDATE FAILED: " + err.message);
  }
});

// Connect to the DB first, create the table, then start the server
pool
  .connect()
  .then(async (client) => {
    client.release();
    console.log("Database connected...");
    await createUserTable();
    app.listen(3000, () => {
      console.log("my server is successfully run on port 3000");
    });
  })
  .catch((err) => console.error("DB connection failed:", err.message));
```

> If you have a `middlewares/auth.js` file (`adminAuth`, `userAdmin`) and want to use it, add its import back at the top of `app.js`.

### Step 11: Run the Server

```bash
node src/app.js
```

You should see:
```
Database connected...
Users table ready
my server is successfully run on port 3000
```

---

## Step-by-Step API Testing (Postman)

Use **Body → raw → JSON** for every request.

### Test 1: Signup

**POST** `http://localhost:3000/signup`
```json
{
  "firstName": "Virat",
  "lastName": "Kohli",
  "emailId": "Virat@Gmail.com",
  "password": "Virat@123",
  "age": 30,
  "gender": "male",
  "skills": ["cricket", "node"]
}
```
Expected: `User added successfully!` (the email is saved as `virat@gmail.com`)

### Test 2: Validation checks (each one should fail)

**POST** `http://localhost:3000/signup`

| Body change | Expected error |
|---|---|
| `"firstName": "Vi"` | First name must be between 4 and 50 characters |
| `"emailId": "abc"` | Invalid email address: abc |
| `"age": 15` | Age must be a number and at least 18 |
| `"gender": "xyz"` | Gender data is not valid |
| `"photoUrl": "hello"` | Invalid photo URL: hello |
| Same email again | Email already exists |

### Test 3: Get user by email

**GET** `http://localhost:3000/user`
```json
{ "emailId": "virat@gmail.com" }
```

### Test 4: Feed

**GET** `http://localhost:3000/feed`

Note the `id` of a user from the response, you need it for the next tests.

### Test 5: Update user

**PATCH** `http://localhost:3000/user/1` (replace `1` with a real `id`)
```json
{
  "about": "I love cricket",
  "age": 31,
  "skills": ["cricket", "node", "postgres"]
}
```
Expected: `User updated successfully`

Try updating a field that is not allowed:
```json
{ "emailId": "new@gmail.com" }
```
Expected: `UPDATE FAILED: Update not allowed`

### Test 6: Delete user

**DELETE** `http://localhost:3000/user`
```json
{ "userId": 1 }
```
Expected: `User deleted successfully`. Running it again gives `user not found`.

### Test 7: Verify in the database

```bash
psql -U postgres -d devspark
\dt                    -- list tables
SELECT * FROM users;
```

---

## Mongoose vs PostgreSQL (`pg`) Cheat Sheet

| Task | Mongoose (in the course) | PostgreSQL (`pg`) |
|---|---|---|
| Schema | `new mongoose.Schema({...})` | `CREATE TABLE users (...)` |
| `required: true` | `required: true` | `NOT NULL` |
| `unique: true` | `unique: true` | `UNIQUE` |
| `min: 18` | `min: 18` | `CHECK (age >= 18)` |
| `minLength: 4` | `minLength: 4` | `CHECK (char_length("firstName") >= 4)` |
| `enum` | `enum: [...]` | `CHECK (gender IN (...))` |
| `default` | `default: "..."` | `DEFAULT '...'` |
| `lowercase` / `trim` | `lowercase: true, trim: true` | `.toLowerCase().trim()` in code |
| `validate` (isEmail, isURL) | `validate(value) {...}` | `validator` in `validation.js` |
| `timestamps: true` | `timestamps: true` | `"createdAt"` and `"updatedAt"` columns |
| Save a record | `new User(data).save()` | `INSERT INTO ... RETURNING *` |
| Find by email | `User.find({ emailId })` | `SELECT * FROM users WHERE "emailId" = $1` |
| Find all | `User.find({})` | `SELECT * FROM users` |
| Delete | `User.findByIdAndDelete(id)` | `DELETE FROM users WHERE id = $1` |
| Update | `User.findByIdAndUpdate(id, data, { runValidators: true })` | `UPDATE users SET ... WHERE id = $n` plus `validateUserData` |
| ID field | `_id` | `id` |
| Duplicate error | `E11000` | `err.code === "23505"` |

---

## Important Notes

1. **Double quotes are required.** PostgreSQL converts unquoted names to lowercase, so camelCase columns like `"emailId"` must be written inside double quotes.
2. **Always use parameterized queries** (`$1`, `$2`, ...) to prevent SQL injection. In the update query, only column names from `ALLOWED_UPDATES` are placed in the SQL text, and all values go through placeholders.
3. **Two layers of validation.** `validation.js` returns friendly error messages, and the `CHECK` constraints in the table act as a safety net at the database level.
4. **Passwords are stored as plain text at this stage.**
5. **The table is created automatically.** `CREATE TABLE IF NOT EXISTS` runs every time the server starts. The `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` step adds `photoUrl`, `about` and `skills` to an older table without losing data.
6. **Want a clean start?** Run `DROP TABLE users;` in `psql` and restart the server. The table is created again with all the constraints.

---

## Common Errors and Fixes

| Error | Meaning / Fix |
|---|---|
| `password authentication failed` | The password in `.env` is wrong |
| `database "devspark" does not exist` | Run `CREATE DATABASE devspark;` |
| `ECONNREFUSED 5432` | The PostgreSQL service is not running |
| `Email already exists` | You signed up with the same email twice |
| `violates check constraint` | `age`, `gender` or `firstName` length breaks a table rule |
| `column "emailid" does not exist` | The column name was not wrapped in double quotes |
| `Cannot find module 'validator'` | Run `npm install validator` |
| `Update not allowed` | The PATCH body has a field that is not in `ALLOWED_UPDATES` |
| `could not determine data type of parameter` | A `COALESCE` placeholder is missing its `::text` or `::text[]` cast |

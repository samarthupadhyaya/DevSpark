const pool = require("../config/Database");

// Schema jaisa: table banao
const createUserTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      "firstName" VARCHAR(50) NOT NULL,
      "lastName" VARCHAR(50),
      "emailId" VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(100) NOT NULL,
      age INT CHECK (age >= 18),
      gender VARCHAR(10) CHECK (gender IN ('male', 'female', 'others')),
      "createdAt" TIMESTAMP DEFAULT NOW(),
      "updatedAt" TIMESTAMP DEFAULT NOW()
    );
  `);
  console.log("Users table ready");
};

// new User(data).save() jaisa
const createUser = async ({ firstName, lastName, emailId, password, age, gender }) => {
  const result = await pool.query(
    `INSERT INTO users ("firstName", "lastName", "emailId", password, age, gender)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [firstName, lastName, emailId, password, age, gender]
  );
  return result.rows[0];
};

// User.find({ emailId }) jaisa
const findByEmail = async (emailId) => {
  const result = await pool.query(
    `SELECT * FROM users WHERE "emailId" = $1`,
    [emailId]
  );
  return result.rows; // array aata hai, Mongoose find() jaisa
};

// User.find({}) jaisa
const findAll = async () => {
  const result = await pool.query(`SELECT * FROM users`);
  return result.rows;
};

const RecordDlt = async (id) => {
  const result = await pool.query(
    `DELETE FROM users WHERE id = $1 RETURNING id`,
    [id]
  );
  return result.rowCount; 
};

module.exports = { createUserTable, createUser, findByEmail, findAll,RecordDlt };
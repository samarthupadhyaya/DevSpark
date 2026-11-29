const express = require("express");
const { adminAuth, userAdmin } = require("./middlewares/auth");
const {
  createUserTable,
  createUser,
  findByEmail,
  findAll,
  RecordDlt,
} = require("./models/User.model");
const app = express();
const pool = require("./config/Database");

app.use(express.json());

app.post("/signup", async (req, res) => {
  try {
    const user = await createUser(req.body);
    res.send("user added successfully");
  } catch (err) {
    res.status(400).send("Error saving the user: " + err.message);
  }
});

//get user by EMail
app.get("/user", async (req, res) => {
  const userEmail = req.body.emailId;
  try {
    const user = await findByEmail(userEmail);
    if (user.length === 0) {
      res.status(400).send("user not found");
    } else {
      res.send(user);
    }
  } catch (err) {
    res.status(400).send("somethign went wrong");
  }
});

//feed API:get all users from DB.
app.get("/feed", async (req, res) => {
  try {
    const users = await findAll();
    res.send(users);
  } catch (err) {
    res.status(400).send("something went wrong");
  }
});

app.delete("/userDlt", async (req, res) => {
  try {
    const User_Id = req.body?.id;

    if (!User_Id) {
      return res.status(400).send("ID is required in body");
    }
    const dltedRcrd = await RecordDlt(User_Id);

    if (dltedRcrd === 0) {
      return res.status(404).send("User Not Found");
    }
    res.send("Record Deleted Successfully");
  } catch (err) {
    res.status(400).send("Something went wrong: " + err.message);
  }
});

pool
  .connect()
  .then(async (client) => {
    client.release();
    console.log("Database connected...");
    await createUserTable();
    app.listen(3000, () => {
      console.log(`my server is successfully run on port 3000`);
    });
  })
  .catch((err) => console.error("DB connection failed:", err.message));

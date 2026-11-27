const {Pool}=require("pg");
require("dotenv").config();

const pool =new Pool({
    host:process.env.Pg_Host,
    port:process.env.Pg_PORT,
    user: process.env.DB_User,
    password: process.env.Post_gres_Pswd,
    database: process.env.Pg_DB_Name,
})

module.exports=pool;
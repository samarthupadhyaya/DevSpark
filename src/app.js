const express=require("express");
const app=express();

app.use('/',(req,res)=>{
    res.send("hello from namaste samarth updhyaya");
})

app.use("/hello",(req,res)=>{
    res.send("my name is samarth")
})

app.use("/test",(req,res)=>{
   res.send("hello from the server");
})

app.listen(3000,()=>{
    console.log("my server is successfully run on port 3000");
});

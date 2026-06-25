import express from 'express';

const route=express.Router();
route.get("/hello",(req,res)=>{
  res.json({"msg":"Hello there, you are inside hello"});
});




export default route;
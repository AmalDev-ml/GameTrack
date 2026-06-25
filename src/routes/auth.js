import {Router} from "express";
import {prisma} from "../config/db.js";
import bcrypt from "bcryptjs";
import moduleName from 'jsonwebtoken';
import gentoken from '../utils/genToken.js';
import protect from "../utils/authMiddleware.js";

const route=Router();




//functions

const signController =async (req,res)=>{
  try {

    const {name,email,password}=req.body;

    const user=await prisma.user.findUnique({
      where:{
        email:email,
      },
    });
    if(user){
      return res.status(400).json({
        status:"failed",
        msg:"Email already exits."
      })
    }
    

    //hashing
    const salt = await bcrypt.genSalt(10);

    const newPassword= await bcrypt.hash(password,salt);

    const newUser=await prisma.user.create({
      data:{
        username:name,
        email,
        password:newPassword,
      }
    });

    return res.status(201).json({
      msg:"User created",
      user:name,
      email:email,
    });
      
  } catch (error) {
    console.log(error.message);
    return res.status(400).json({
      msg:"error occured please try again later.....",
    });
  }
  

}


const loginCon=async (req,res)=>{
  try {

    console.log(req.body);
    const email = req.body.email;
    const password = req.body.password;

    const user =await prisma.user.findUnique({
      where:{
        email
      },
      
    });
    if(!user){
      return res.json({
        msg:"User not found",
      });
    }

    const isMatch=await bcrypt.compare(password,user.password); 
    if(!isMatch){
      return res.json({
        msg:"Invalid credentials",
      });
    }


    const token = gentoken(user.id,res);

    
    return res.status(201).json({
      msg:"Logged in successfully",
      user:user.username,
      email:email,
      jwt_token:token,
    });
  


    


  } catch (error) {
    res.json({
      msg:"Error occured while loging in..... please try again later",
      error:`${error}`
    });
  }
}



route.post("/signin",signController);
route.post("/login",loginCon);

route.get("/me", protect, async (req, res) => {
  try {
    const userWithWishlist = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
        wishlist: true
      }
    });
    res.json({
      status: "success",
      user: userWithWishlist
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      msg: "Error fetching user profile",
      error: error.message
    });
  }
});

route.post("/logout", (req, res) => {
  res.clearCookie("jwt");
  res.json({
    status: "success",
    msg: "Logged out successfully"
  });
});

export default route;
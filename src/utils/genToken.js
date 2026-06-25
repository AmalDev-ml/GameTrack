import jwt from "jsonwebtoken";

const genToken=(userid,res)=>{
  const payload={id:userid};

  const token = jwt.sign(payload,process.env.JWT_SECRET,{
    expiresIn:"1d",
  });

  const op={
    sameSite:"strict",
    secure:process.env.NODE_ENV === "production",
    httpOnly:true,
    maxAge:1000*60*60*24,
  };

  res.cookie("jwt",token,op);
  return token;
}

export default genToken;



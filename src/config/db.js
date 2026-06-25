
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient(
  {
    log:process.env.NODE_ENV==="development" ? ["query","error","warn"] :
    ["error"]
  }
);


const connectDB = async()=>{
try {
  await prisma.$connect();
  console.log("db Connected");
}catch (error) {
  console.log("db NOT Connected\n",error.message);
  process.exit(1);
}
};

const disconnectDB = async ()=>{
  await prisma.$disconnect();
  console.log("DB disconnected");
};

export  {prisma,connectDB,disconnectDB};
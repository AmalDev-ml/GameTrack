import express from 'express';
import { config } from 'dotenv';
import {connectDB,disconnectDB} from './config/db.js';


import movieRoutes from './routes/Movie.js';
import authRoutes from './routes/auth.js';
import gamesRoutes from './routes/games.js';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';

config();
connectDB();

const app=express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files from 'public' folder
app.use(express.static(path.join(__dirname, '../public')));

app.use("/movies",movieRoutes);
app.use("/auth",authRoutes);
app.use("/games",gamesRoutes);


app.get("/hello",(req,res)=>{
  res.json({msg:"Hello world"});
});

const port=5001;
const server=app.listen(port,()=>{
  console.log(`SERVER STARTED ON PORT:${port}`);

  
});
//adduser();




process.on("SIGINT", shutdown);   // Ctrl + C
process.on("SIGTERM", shutdown);  // system stop signal

function shutdown() {
  console.log("\nShutting down server gracefully...");

  server.close(() => {
    console.log("HTTP server closed");

    // close DB connections here if any
    disconnectDB();
    process.exit(0);
  });
}
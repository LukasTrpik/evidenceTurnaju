import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { config } from 'dotenv';
import { connectDB, disconnectDB  } from "./config/db.js";



import authRoutes from "./routes/auth.routes.js";;
import turnajRoutes from "./routes/turnaj.routes.js";
import zadostRoutes from "./routes/zadost.routes.js";
import zapasRoutes from "./routes/zapas.routes.js";

config()
connectDB()

const app = express();
app.use(cors({
    origin: "http://localhost:5500",
    credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({extended  :true}));
app.use(cookieParser());

app.use("/auth", authRoutes);
app.use("/turnament", turnajRoutes);
app.use("/teacher-requests", zadostRoutes);
app.use("/match", zapasRoutes);

const PORT = 5001;
const server = app.listen(PORT,()=>{
    console.log(`Server is running on port ${PORT}`);
} )

// Handle unhandled promise rejections = db connection errors
process.on("unhandledRejection", (err) => {
    console.error("Unhandled Rejection", err);
    server.close(async () => {
        await disconnectDB();
        process.exit(1);
    });
});

// Handle uncaught exceptions
process.on("uncaughtException", async (err) =>{
    console.error("Uncaught Exception", err);
    await disconnectDB();
    process.exit(1);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
    console.log("SIGTERM recieved, shutting down gracefully");
    server.close(async () => {
        await disconnectDB();
        process.exit(0);
    })
})
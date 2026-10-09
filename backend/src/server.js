import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from 'express-rate-limit';


import { connectDB, disconnectDB } from "./config/db.js";

import authRoutes from "./routes/auth.routes.js";
import turnajRoutes from "./routes/turnaj.routes.js";
import zadostRoutes from "./routes/zadost.routes.js";
import zapasRoutes from "./routes/zapas.routes.js";


connectDB();

const app = express();

app.set('trust proxy', 1);

const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, 
    max: 100,
    message: { error: "Příliš mnoho požadavků z vaší IP adresy. Zkuste to prosím znovu za 15 minut." },
    standardHeaders: true,
    legacyHeaders: false,
});


app.use(generalLimiter);

app.use(cors({
    origin: process.env.FRONTEND_ORIGIN,
    credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/auth", authRoutes);
app.use("/turnament", turnajRoutes);
app.use("/teacher-requests", zadostRoutes);
app.use("/match", zapasRoutes);

const PORT = process.env.PORT || 5001;

const server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// Handle unhandled promise rejections = DB connection errors
process.on("unhandledRejection", (err) => {
    console.error("Unhandled Rejection", err);

    server.close(async () => {
        await disconnectDB();
        process.exit(1);
    });
});

// Handle uncaught exceptions
process.on("uncaughtException", async (err) => {
    console.error("Uncaught Exception", err);

    await disconnectDB();
    process.exit(1);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
    console.log("SIGTERM received, shutting down gracefully");

    server.close(async () => {
        await disconnectDB();
        process.exit(0);
    });
});


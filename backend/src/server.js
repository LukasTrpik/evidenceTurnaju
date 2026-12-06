import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from 'express-rate-limit';


import { connectDB, disconnectDB } from "./config/db.js";

import authRoutes from "./routes/auth.routes.js";
import turnajRoutes from "./routes/turnaj.routes.js";
import galerieRoutes from "./routes/galerie.routes.js";
import zadostRoutes from "./routes/zadost.routes.js";
import zapasRoutes from "./routes/zapas.routes.js";
import bugRoutes from "./routes/bug.routes.js";
import novinkyRoutes from "./routes/novinky.routes.js"

const frontendOrigins = (process.env.FRONTEND_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

connectDB();

const app = express();





app.use(cors({
    origin: frontendOrigins,
    credentials: true,
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cookieParser());

app.get('/health', (req, res) => {
    res.status(200).send('OK');
});

app.use("/auth", authRoutes);

app.use("/turnament/:id/gallery", galerieRoutes);
app.use("/turnament", turnajRoutes);
app.use("/teacher-requests", zadostRoutes);
app.use("/match", zapasRoutes);
app.use("/bugs", bugRoutes);
app.use("/novinky", novinkyRoutes);


app.use((err, req, res, next) => {
    console.error("Neošetřená chyba:", err);
    res.status(err.status || 500).json({ 
        error: err.message || "Interní chyba serveru" 
    });
});

const PORT = process.env.PORT || 5001;

const server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});


process.on("unhandledRejection", (err) => {
    console.error("Unhandled Rejection", err);

    server.close(async () => {
        await disconnectDB();
        process.exit(1);
    });
});


process.on("uncaughtException", async (err) => {
    console.error("Uncaught Exception", err);

    await disconnectDB();
    process.exit(1);
});


process.on("SIGTERM", async () => {
    console.log("SIGTERM received, shutting down gracefully");

    server.close(async () => {
        await disconnectDB();
        process.exit(0);
    });
});
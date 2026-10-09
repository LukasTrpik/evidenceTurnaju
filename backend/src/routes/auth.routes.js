import express from 'express';
import {login, logout, register, overitEmail, getMe, checkEmail} from "../controllers/auth.controller.js";
import { authMiddleware } from '../middleware/authMiddleware.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();



const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5, 
    message: { error: "Příliš mnoho pokusů o přihlášení/registraci. Zkuste to za 15 minut." }
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.get("/validate/:token", overitEmail);

router.post("/logout", logout);
router.get("/me", authMiddleware, getMe);
router.post("/check-email", checkEmail);


export default router;
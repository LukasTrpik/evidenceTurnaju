import express from 'express';
import {login, logout, register, overitEmail, getMe, checkEmail} from "../controllers/auth.controller.js";
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get("/validate/:token", overitEmail);
router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", authMiddleware, getMe);
router.post("/check-email", checkEmail);


export default router;
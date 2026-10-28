import express from 'express';
import {login, logout, register, overitEmail, getMe, checkEmail, vyzadovatResetHesla, resetHeslo, smazatUcet} from "../controllers/auth.controller.js";
import { authMiddleware } from '../middleware/authMiddleware.js';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validateRequest } from '../middleware/validateRequests.js';
import { registerSchema, loginSchema, checkEmailSchema, resetPasswordSchema, forgotPasswordSchema } from '../validators/authValidator.js';

const router = express.Router();



const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5, 
    message: { error: "Příliš mnoho pokusů o přihlášení/registraci. Zkuste to za 15 minut." }
});

router.post("/register", authLimiter, validateRequest(registerSchema), asyncHandler(register));
router.post("/login", authLimiter, validateRequest(loginSchema), asyncHandler(login));
router.post("/check-email", validateRequest(checkEmailSchema), asyncHandler(checkEmail));
router.delete('/delete-account', authMiddleware, asyncHandler(smazatUcet));

router.post('/forgot-password', validateRequest(forgotPasswordSchema), asyncHandler(vyzadovatResetHesla));
router.post('/reset-password', validateRequest(resetPasswordSchema), asyncHandler(resetHeslo));

router.get("/validate/:token", asyncHandler(overitEmail));
router.post("/logout", asyncHandler(logout));
router.get("/me", authMiddleware, asyncHandler(getMe));


export default router;
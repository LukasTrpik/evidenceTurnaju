import express from 'express';
import {login, logout, register, overitEmail, getMe, checkEmail, vyzadovatResetHesla, resetHeslo, upravitProfil, zmenitHeslo, smazatUcet} from "../controllers/auth.controller.js";
import { authMiddleware } from '../middleware/authMiddleware.js';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validateRequest } from '../middleware/validateRequests.js';
import { registerSchema, loginSchema, checkEmailSchema, resetPasswordSchema, forgotPasswordSchema, updateProfileSchema, changePasswordSchema } from '../validators/authValidator.js';

const router = express.Router();



const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5, 
    message: { error: "Příliš mnoho pokusů o přihlášení/registraci. Zkuste to za 15 minut." }
});

router.post("/register", authMiddleware, validateRequest(registerSchema), asyncHandler(register));
router.post("/login", authMiddleware, validateRequest(loginSchema), asyncHandler(login));
router.post("/check-email", validateRequest(checkEmailSchema), asyncHandler(checkEmail));
router.put("/profile", authMiddleware, validateRequest(updateProfileSchema), asyncHandler(upravitProfil));
router.put("/change-password", authMiddleware, validateRequest(changePasswordSchema), asyncHandler(zmenitHeslo));
router.delete('/delete-account', authMiddleware, asyncHandler(smazatUcet));

router.post('/forgot-password', validateRequest(forgotPasswordSchema), asyncHandler(vyzadovatResetHesla));
router.post('/reset-password', validateRequest(resetPasswordSchema), asyncHandler(resetHeslo));

router.get("/validate/:token", asyncHandler(overitEmail));
router.post("/logout", asyncHandler(logout));
router.get("/me", authMiddleware, asyncHandler(getMe));

export default router;

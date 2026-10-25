import express from 'express';
import { nahlasitChybu, getBug } from '../controllers/bug.controller.js';
import { optionalAuthMiddleware } from '../middleware/optionalAuthMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateRequest } from '../middleware/validateRequests.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { nahlasitChybuSchema } from '../validators/bugValidator.js';


const router = express.Router();

router.post("/", optionalAuthMiddleware, validateRequest(nahlasitChybuSchema), asyncHandler(nahlasitChybu));

router.get("/", optionalAuthMiddleware, requireRole("ADMIN"), asyncHandler(getBug));

export default router;
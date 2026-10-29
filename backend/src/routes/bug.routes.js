import express from 'express';
import { nahlasitChybu, getBug, smazatBug } from '../controllers/bug.controller.js';
import { optionalAuthMiddleware } from '../middleware/optionalAuthMiddleware.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateRequest } from '../middleware/validateRequests.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { nahlasitChybuSchema, smazatBugSchema } from '../validators/bugValidator.js';


const router = express.Router();

router.delete("/:id", validateRequest(smazatBugSchema, 'params'), asyncHandler(smazatBug));
router.post("/", optionalAuthMiddleware, validateRequest(nahlasitChybuSchema), asyncHandler(nahlasitChybu));

router.get("/", optionalAuthMiddleware, requireRole("ADMIN"), asyncHandler(getBug));

export default router;
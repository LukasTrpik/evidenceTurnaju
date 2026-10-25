import express from 'express';
import { vytvoritZadost, getZadosti, schvalitZadost, zamitnoutZadost, getNotifikace, oznacNotifikaciJakoPrectenou, vygenerujKod, getKody } from '../controllers/zadost.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateRequest } from '../middleware/validateRequests.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { vytvoritZadostSchema } from '../validators/zadostValidator.js';

const router = express.Router();

router.use(authMiddleware);


router.post("/", validateRequest(vytvoritZadostSchema), asyncHandler(vytvoritZadost));


router.get("/", requireRole("ADMIN"), asyncHandler(getZadosti));
router.get("/get-codes", requireRole("ADMIN"), asyncHandler(getKody));
router.post("/generovat-kod", requireRole("ADMIN"), asyncHandler(vygenerujKod));
router.get("/notifications", asyncHandler(getNotifikace));
router.put("/notifications/:id", asyncHandler(oznacNotifikaciJakoPrectenou));
router.put("/:id/approve", requireRole("ADMIN"), asyncHandler(schvalitZadost));
router.put("/:id/reject", requireRole("ADMIN"), asyncHandler(zamitnoutZadost));

export default router;
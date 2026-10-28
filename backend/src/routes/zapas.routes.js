import express from 'express';
import { ukoncitZapas, updateSkore, zahajitZapas, pridatSet, finishSet, updateSetPoint, upravCasZapasu, upravRozhodciho } from '../controllers/zapas.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateRequest } from '../middleware/validateRequests.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { updateSkoreSchema, pridatSetSchema, updateSetPointSchema, updateRozhodciSchema, updateCasSchema} from '../validators/zapasValidator.js';

const router = express.Router();

router.use(authMiddleware);


router.put("/begin-match/:id", requireRole("UCITEL", "ADMIN"), asyncHandler(zahajitZapas));
router.put("/update-score/:id", requireRole("UCITEL", "ADMIN"), validateRequest(updateSkoreSchema), asyncHandler(updateSkore));
router.put("/end-match/:id", requireRole("UCITEL", "ADMIN"), asyncHandler(ukoncitZapas));

router.put('/update-time/:id', requireRole("UCITEL", "ADMIN"), validateRequest(updateCasSchema), asyncHandler(upravCasZapasu));
router.put('/update-referee/:id', requireRole("UCITEL", "ADMIN"), validateRequest(updateRozhodciSchema), asyncHandler(upravRozhodciho));

router.post("/add-set/:id", requireRole("UCITEL", "ADMIN"), validateRequest(pridatSetSchema), asyncHandler(pridatSet));
router.put("/update-set-point/:id", requireRole("UCITEL", "ADMIN"), validateRequest(updateSetPointSchema), asyncHandler(updateSetPoint));
router.post("/finish-set/:id", requireRole("UCITEL", "ADMIN"), asyncHandler(finishSet));

export default router;
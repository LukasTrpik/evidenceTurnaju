import express from 'express';
import {ukoncitZapas, updateSkore, zahajitZapas, pridatSet, finishSet, updateSetPoint } from '../controllers/zapas.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';


const router = express.Router();


router.use(authMiddleware);

router.put("/begin-match/:id", requireRole("UCITEL", "ADMIN"), zahajitZapas);
router.put("/update-score/:id", requireRole("UCITEL", "ADMIN"), updateSkore);
router.put("/end-match/:id", requireRole("UCITEL", "ADMIN"), ukoncitZapas);

router.post("/add-set/:id", requireRole("UCITEL", "ADMIN"), pridatSet);
router.put("/update-set-point/:id", requireRole("UCITEL", "ADMIN"), updateSetPoint);
router.post("/finish-set/:id", requireRole("UCITEL", "ADMIN"), finishSet);
export default router;

import express from 'express';
import { createTurnaj, upravitTurnaj, getSporty, getTurnajDetail, getVsechnyTurnaje, zahajitTurnaj, ukoncitTurnaj, smazatTurnaj, getVitez } from '../controllers/turnaj.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { vypocitejTabulku } from '../controllers/zapas.controller.js';


const router = express.Router();
router.get("/sports", getSporty);
router.get("/winners", getVitez);
router.get("/:id/table", vypocitejTabulku);
router.get("/", getVsechnyTurnaje);
router.get("/:id", getTurnajDetail);



router.use(authMiddleware);

router.post("/create-turnament", requireRole("UCITEL", "ADMIN"), createTurnaj);
router.put("/:id", requireRole("UCITEL", "ADMIN"), upravitTurnaj);
router.put('/:id/start', requireRole("UCITEL", "ADMIN"), zahajitTurnaj);
router.put('/:id/end', requireRole("UCITEL", "ADMIN"), ukoncitTurnaj);
router.delete("/:id", requireRole("UCITEL", "ADMIN"), smazatTurnaj);

export default router;
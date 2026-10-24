import express from 'express';
import { vytvoritZadost, getZadosti, schvalitZadost, zamitnoutZadost, getNotifikace, oznacNotifikaciJakoPrectenou, vygenerujKod, getKody } from '../controllers/zadost.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = express.Router();


router.use(authMiddleware);
router.post("/", vytvoritZadost);
router.get("/", requireRole("ADMIN"), getZadosti );
router.get("/get-codes", requireRole("ADMIN"), getKody);
router.post("/generovat-kod", requireRole("ADMIN"), vygenerujKod);
router.get("/notifications", getNotifikace);
router.put("/notifications/:id", oznacNotifikaciJakoPrectenou);
router.put("/:id/approve", requireRole("ADMIN"), schvalitZadost);
router.put("/:id/reject", requireRole("ADMIN"), zamitnoutZadost);


export default router;

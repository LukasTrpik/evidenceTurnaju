import express from 'express';
import { vytvoritZadost, getZadosti, schvalitZadost, zamitnoutZadost, getNotifikace, oznacNotifikaciJakoPrectenou } from '../controllers/zadost.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { generovatKodUcitel, getNejestePouziteKody } from "../controllers/admin.controller.js";

const router = express.Router();


router.use(authMiddleware);
router.post("/", vytvoritZadost);
router.get("/", requireRole("ADMIN"), getZadosti );
router.get("/notifications", getNotifikace);
router.put("/notifications/:id", oznacNotifikaciJakoPrectenou);
router.put("/:id/approve", requireRole("ADMIN"), schvalitZadost);
router.put("/:id/reject", requireRole("ADMIN"), zamitnoutZadost);
router.post("/ucitel-kod", requireRole("ADMIN"), generovatKodUcitel);
router.get("/ucitel-kod", requireRole("ADMIN"), getNejestePouziteKody);

export default router;

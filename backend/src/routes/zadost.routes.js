import express from 'express';
import { vytvoritZadost, getZadosti, schvalitZadost, zamitnoutZadost, getNotifikace, oznacNotifikaciJakoPrectenou, vygenerujKod, getKody, smazatZadost, smazatKod, smazatNotifikaci, getSpravovaniUzivatele, zmenitRoliUzivatele } from '../controllers/zadost.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateRequest } from '../middleware/validateRequests.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import {
    vytvoritZadostSchema, smazatZadostSchema, smazatKodSchema, smazatNotifikaciSchema, zmenitRoliSchema, uzivatelIdSchema} from '../validators/zadostValidator.js';

const router = express.Router();

router.use(authMiddleware);

router.get("/users", requireRole("ADMIN"), asyncHandler(getSpravovaniUzivatele));
router.put("/users/:id/role", requireRole("ADMIN"), validateRequest(uzivatelIdSchema, 'params'), validateRequest(zmenitRoliSchema), asyncHandler(zmenitRoliUzivatele));

router.post("/", validateRequest(vytvoritZadostSchema), asyncHandler(vytvoritZadost));
router.delete("/:id", validateRequest(smazatZadostSchema, 'params'), asyncHandler(smazatZadost));
router.delete("/codes/:id", validateRequest(smazatKodSchema, 'params'), asyncHandler(smazatKod));
router.delete("/notifications/:id", validateRequest(smazatNotifikaciSchema, 'params'), asyncHandler(smazatNotifikaci));

router.get("/", requireRole("ADMIN"), asyncHandler(getZadosti));
router.get("/get-codes", requireRole("ADMIN"), asyncHandler(getKody));
router.post("/generovat-kod", requireRole("ADMIN"), asyncHandler(vygenerujKod));
router.get("/notifications", asyncHandler(getNotifikace));
router.put("/notifications/:id", asyncHandler(oznacNotifikaciJakoPrectenou));
router.put("/:id/approve", requireRole("ADMIN"), asyncHandler(schvalitZadost));
router.put("/:id/reject", requireRole("ADMIN"), asyncHandler(zamitnoutZadost));

export default router;
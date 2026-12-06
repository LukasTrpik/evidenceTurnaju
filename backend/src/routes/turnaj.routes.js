import express from 'express';
import { createTurnaj, upravitTurnaj, getSporty, getTurnajDetail, getVsechnyTurnaje, zahajitTurnaj, ukoncitTurnaj, smazatTurnaj, getVitez, upravitInformaceTurnaje, getUcitele, getHomepageData} from '../controllers/turnaj.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { vypocitejTabulku } from '../controllers/zapas.controller.js';
import { validateRequest } from '../middleware/validateRequests.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { turnajSchema, upravInformaceSchema,} from '../validators/turnajValidator.js';
import { getZebricekTrid, ulozZebricekTrid } from '../controllers/zebricek.controller.js';
import { zebricekTridSchema } from '../validators/zebricekValidator.js';

const router = express.Router();


router.get("/sports", asyncHandler(getSporty));
router.get("/winners", asyncHandler(getVitez));
router.get("/class-ranking", asyncHandler(getZebricekTrid));
router.get("/homepage",asyncHandler(getHomepageData))


router.get('/teachers', authMiddleware, requireRole("UCITEL", "ADMIN"), asyncHandler(getUcitele));


router.get("/:id/table", asyncHandler(vypocitejTabulku));
router.get("/", asyncHandler(getVsechnyTurnaje));
router.get("/:id", asyncHandler(getTurnajDetail));


router.use(authMiddleware);

router.put("/class-ranking", requireRole("UCITEL", "ADMIN"), validateRequest(zebricekTridSchema), asyncHandler(ulozZebricekTrid));
router.put('/:id/info', requireRole("UCITEL", "ADMIN"), validateRequest(upravInformaceSchema), asyncHandler(upravitInformaceTurnaje));
router.post("/create-turnament", requireRole("UCITEL", "ADMIN"), validateRequest(turnajSchema), asyncHandler(createTurnaj));
router.put("/:id", requireRole("UCITEL", "ADMIN"), validateRequest(turnajSchema), asyncHandler(upravitTurnaj));
router.put('/:id/start', requireRole("UCITEL", "ADMIN"), asyncHandler(zahajitTurnaj));
router.put('/:id/end', requireRole("UCITEL", "ADMIN"), asyncHandler(ukoncitTurnaj));
router.delete("/:id", requireRole("UCITEL", "ADMIN"), asyncHandler(smazatTurnaj));


export default router;
import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import {
    getFotky,
    nahrajFotku,
    smazatFotku,
    stahnoutFotku,
    povolSpravuGalerie,
    prijmiFotku,
} from "../controllers/galerie.controller.js";

const router = express.Router({ mergeParams: true });


router.get("/", asyncHandler(getFotky));
router.get("/:fotoId/download", asyncHandler(stahnoutFotku));


router.post(
    "/",
    authMiddleware,
    requireRole("UCITEL", "ADMIN"),
    povolSpravuGalerie,
    prijmiFotku,
    asyncHandler(nahrajFotku)
);
router.delete(
    "/:fotoId",
    authMiddleware,
    requireRole("UCITEL", "ADMIN"),
    povolSpravuGalerie,
    asyncHandler(smazatFotku)
);

export default router;
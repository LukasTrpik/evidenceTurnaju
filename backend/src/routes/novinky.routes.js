import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import {
    getNovinky,
    getNovinkaById,
    vytvoritNovinku,
    upravitNovinku,
    smazatNovinku,
    prijmiObrazekNovinky,
} from "../controllers/novinky.controller.js";

const router = express.Router();

router.get("/", asyncHandler(getNovinky));
router.get("/:id", asyncHandler(getNovinkaById));

router.post(
    "/",
    authMiddleware,
    requireRole("UCITEL", "ADMIN"),
    prijmiObrazekNovinky,
    asyncHandler(vytvoritNovinku)
);

router.put(
    "/:id",
    authMiddleware,
    requireRole("UCITEL", "ADMIN"),
    prijmiObrazekNovinky,
    asyncHandler(upravitNovinku)
);

router.delete(
    "/:id",
    authMiddleware,
    requireRole("ADMIN"),
    asyncHandler(smazatNovinku)
);

export default router;
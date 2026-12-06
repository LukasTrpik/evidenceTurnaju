import { randomUUID } from "node:crypto";
import multer from "multer";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { prisma } from "../config/db.js";
import { r2, r2Nakonfigurovano, R2_BUCKET, R2_VEREJNA_URL } from "../config/r2.js";

const MAX_VELIKOST = 8 * 1024 * 1024;
const POVOLENE_MIME = ["image/jpeg", "image/png", "image/webp"];
const POVOLENE_KATEGORIE = ["Turnaje", "Výsledky", "Školní sport", "Oznámení"];

const chyba = (status, message) => Object.assign(new Error(message), { status });

const detekujTyp = (buf) => {
    if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
        return { mime: "image/jpeg", ext: "jpg" };
    }
    if (
        buf.length >= 8 &&
        buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ) {
        return { mime: "image/png", ext: "png" };
    }
    if (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
        return { mime: "image/webp", ext: "webp" };
    }
    return null;
};

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_VELIKOST, files: 1 },
    fileFilter: (req, file, cb) => {
        if (!POVOLENE_MIME.includes(file.mimetype)) {
            return cb(chyba(400, "Vyberte obrázek ve formátu JPG, PNG nebo WebP."));
        }
        cb(null, true);
    },
}).single("image");

export const prijmiObrazekNovinky = (req, res, next) => {
    upload(req, res, (err) => {
        if (!err) return next();
        if (err instanceof multer.MulterError) {
            if (err.code === "LIMIT_FILE_SIZE") {
                return next(chyba(400, "Obrázek je příliš velký. Maximální velikost je 8 MB."));
            }
            return next(chyba(400, "Neplatný upload obrázku."));
        }
        next(err);
    });
};

const parsujPan = (hodnota) => {
    const num = Number(hodnota);
    if (!Number.isFinite(num)) return 0;
    return Math.max(-15, Math.min(15, num));
};

const serializuj = (n) => ({
    id: n.id,
    title: n.title,
    category: n.category,
    intro: n.intro || "",
    body: n.body,
    date: n.date.toISOString().slice(0, 10),
    imageUrl: n.imageUrl || null,
    imageAlt: n.imageAlt || "",
    imagePan: {
        x: n.imagePanX ?? 0,
        y: n.imagePanY ?? 0,
    },
    createdAt: n.createdAt,
});

async function nahrajObrazekNaR2(file) {
    if (!r2Nakonfigurovano) {
        throw chyba(500, "Úložiště obrázků není nakonfigurované.");
    }
    const typ = detekujTyp(file.buffer);
    if (!typ) {
        throw chyba(400, "Soubor není platný obrázek JPG, PNG nebo WebP.");
    }
    const klic = `novinky/${randomUUID()}.${typ.ext}`;

    await r2.send(
        new PutObjectCommand({
            Bucket: R2_BUCKET,
            Key: klic,
            Body: file.buffer,
            ContentType: typ.mime,
            CacheControl: "public, max-age=31536000, immutable",
        })
    );

    return {
        klic,
        url: `${R2_VEREJNA_URL}/${klic}`,
    };
}

async function smazObrazekZR2(klic) {
    if (!klic || !r2Nakonfigurovano) return;
    await r2.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: klic })).catch((e) =>
        console.error("[R2] Smazání obrázku novinky se nezdařilo:", klic, e)
    );
}

export const getNovinky = async (req, res) => {
    const novinky = await prisma.novinka.findMany({
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    });

    res.status(200).json({
        status: "success",
        data: { novinky: novinky.map(serializuj) },
    });
};

export const getNovinkaById = async (req, res) => {
    const novinka = await prisma.novinka.findUnique({
        where: { id: req.params.id },
    });
    if (!novinka) throw chyba(404, "Článek nebyl nalezen.");

    res.status(200).json({
        status: "success",
        data: { novinka: serializuj(novinka) },
    });
};

export const vytvoritNovinku = async (req, res) => {
    const title = String(req.body?.title || "").trim();
    const category = String(req.body?.category || "").trim();
    const intro = String(req.body?.intro || "").trim();
    const body = String(req.body?.body || "").trim();
    const dateRaw = String(req.body?.date || "").trim();
    const imageAlt = String(req.body?.imageAlt || "").trim().slice(0, 160);
    const imagePanX = parsujPan(req.body?.imagePanX);
    const imagePanY = parsujPan(req.body?.imagePanY);

    if (!title || title.length > 100) {
        throw chyba(400, "Nadpis článku je povinný (max. 100 znaků).");
    }
    if (!POVOLENE_KATEGORIE.includes(category)) {
        throw chyba(400, "Vyberte platnou kategorii článku.");
    }
    if (intro.length > 220) {
        throw chyba(400, "Krátký úvod může mít maximálně 220 znaků.");
    }
    if (!body) {
        throw chyba(400, "Text článku je povinný.");
    }

    const datum = dateRaw ? new Date(`${dateRaw}T12:00:00.000Z`) : new Date();
    if (Number.isNaN(datum.getTime())) {
        throw chyba(400, "Neplatné datum článku.");
    }

    let nahranyObrazek = null;
    if (req.file) {
        nahranyObrazek = await nahrajObrazekNaR2(req.file);
    }

    let novinka;
    try {
        novinka = await prisma.novinka.create({
            data: {
                autorId: req.uzivatel.id,
                title,
                category,
                intro: intro || null,
                body,
                date: datum,
                imageUrl: nahranyObrazek ? nahranyObrazek.url : null,
                imageKlic: nahranyObrazek ? nahranyObrazek.klic : null,
                imageAlt: nahranyObrazek ? imageAlt || null : null,
                imagePanX: nahranyObrazek ? imagePanX : 0,
                imagePanY: nahranyObrazek ? imagePanY : 0,
            },
        });
    } catch (err) {
        if (nahranyObrazek) {
            await smazObrazekZR2(nahranyObrazek.klic);
        }
        throw err;
    }

    res.status(201).json({
        status: "success",
        data: { novinka: serializuj(novinka) },
    });
};

export const upravitNovinku = async (req, res) => {
    const stavajici = await prisma.novinka.findUnique({
        where: { id: req.params.id },
    });
    if (!stavajici) throw chyba(404, "Článek nebyl nalezen.");

    const title = String(req.body?.title || "").trim();
    const category = String(req.body?.category || "").trim();
    const intro = String(req.body?.intro || "").trim();
    const body = String(req.body?.body || "").trim();
    const dateRaw = String(req.body?.date || "").trim();
    const imageAlt = String(req.body?.imageAlt || "").trim().slice(0, 160);
    const imagePanX = parsujPan(req.body?.imagePanX);
    const imagePanY = parsujPan(req.body?.imagePanY);
    const removeImage = req.body?.removeImage === "true";

    if (!title || title.length > 100) {
        throw chyba(400, "Nadpis článku je povinný (max. 100 znaků).");
    }
    if (!POVOLENE_KATEGORIE.includes(category)) {
        throw chyba(400, "Vyberte platnou kategorii článku.");
    }
    if (intro.length > 220) {
        throw chyba(400, "Krátký úvod může mít maximálně 220 znaků.");
    }
    if (!body) {
        throw chyba(400, "Text článku je povinný.");
    }

    const datum = dateRaw ? new Date(`${dateRaw}T12:00:00.000Z`) : stavajici.date;
    if (Number.isNaN(datum.getTime())) {
        throw chyba(400, "Neplatné datum článku.");
    }

    let novyObrazek = null;
    if (req.file) {
        novyObrazek = await nahrajObrazekNaR2(req.file);
    }

    let finalUrl = stavajici.imageUrl;
    let finalKlic = stavajici.imageKlic;
    let finalAlt = imageAlt || null;
    let finalPanX = imagePanX;
    let finalPanY = imagePanY;

    if (novyObrazek) {
        finalUrl = novyObrazek.url;
        finalKlic = novyObrazek.klic;
    } else if (removeImage) {
        finalUrl = null;
        finalKlic = null;
        finalAlt = null;
        finalPanX = 0;
        finalPanY = 0;
    } else if (!finalUrl) {
        finalAlt = null;
        finalPanX = 0;
        finalPanY = 0;
    }

    let aktualizovana;
    try {
        aktualizovana = await prisma.novinka.update({
            where: { id: stavajici.id },
            data: {
                title,
                category,
                intro: intro || null,
                body,
                date: datum,
                imageUrl: finalUrl,
                imageKlic: finalKlic,
                imageAlt: finalAlt,
                imagePanX: finalPanX,
                imagePanY: finalPanY,
            },
        });
    } catch (err) {
        if (novyObrazek) {
            await smazObrazekZR2(novyObrazek.klic);
        }
        throw err;
    }

    if ((novyObrazek || removeImage) && stavajici.imageKlic) {
        await smazObrazekZR2(stavajici.imageKlic);
    }

    res.status(200).json({
        status: "success",
        data: { novinka: serializuj(aktualizovana) },
    });
};

export const smazatNovinku = async (req, res) => {
    const novinka = await prisma.novinka.findUnique({
        where: { id: req.params.id },
        select: { id: true, imageKlic: true },
    });
    if (!novinka) throw chyba(404, "Článek nebyl nalezen.");

    await prisma.novinka.delete({ where: { id: novinka.id } });

    if (novinka.imageKlic) {
        await smazObrazekZR2(novinka.imageKlic);
    }

    res.status(200).json({
        status: "success",
        message: "Článek byl úspěšně smazán.",
    });
};
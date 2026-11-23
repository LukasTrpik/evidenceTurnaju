import { randomUUID } from "node:crypto";
import multer from "multer";
import { PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { prisma } from "../config/db.js";
import { r2, r2Nakonfigurovano, R2_BUCKET, R2_VEREJNA_URL } from "../config/r2.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

export const MAX_VELIKOST = 30 * 1024 * 1024; 
export const TAGY = ["Zápasy", "Týmy", "Vyhlášení", "Ostatní"];
const VYCHOZI_TAG = "Ostatní";
const POVOLENE_MIME = ["image/jpeg", "image/png", "image/webp"];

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


const nazevZeSouboru = (puvodniNazev = "") => {
    const utf8 = Buffer.from(puvodniNazev, "latin1").toString("utf8");
    const bezPripony = utf8.replace(/\.[^.]+$/, "");

    const cisty = bezPripony.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 120);
    return cisty || "Fotka";
};

const AUTOR_SELECT = { select: { id: true, jmeno: true, prijmeni: true } };

const serializuj = (f) => ({
    id: f.id,
    url: f.url,
    title: f.nazev,
    tag: f.tag,
    createdAt: f.createdAt,
    size: f.velikost,
    author: f.autor
        ? { id: f.autor.id, name: `${f.autor.jmeno} ${f.autor.prijmeni}`.trim() }
        : null,
});

const nactiTurnaj = async (turnajId) => {
    const turnaj = await prisma.turnaj.findUnique({
        where: { id: turnajId },
        select: { id: true, ucitelId: true },
    });
    if (!turnaj) throw chyba(404, "Turnaj nebyl nalezen");
    return turnaj;
};


export const povolSpravuGalerie = asyncHandler(async (req, res, next) => {
    const turnaj = await nactiTurnaj(req.params.id);
    if (req.uzivatel.role !== "ADMIN" && turnaj.ucitelId !== req.uzivatel.id) {
        throw chyba(403, "Nemáš oprávnění spravovat galerii tohoto turnaje");
    }
    next();
});

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_VELIKOST, files: 1 },
    fileFilter: (req, file, cb) => {
        if (!POVOLENE_MIME.includes(file.mimetype)) {
            return cb(chyba(400, "Povolené jsou pouze obrázky JPG, PNG nebo WebP."));
        }
        cb(null, true);
    },
}).single("foto");

export const prijmiFotku = (req, res, next) => {
    upload(req, res, (err) => {
        if (!err) return next();
        if (err instanceof multer.MulterError) {
            if (err.code === "LIMIT_FILE_SIZE") {
                return next(chyba(400, `Soubor je příliš velký (maximum je ${MAX_VELIKOST / 1024 / 1024} MB).`));
            }
            return next(chyba(400, "Neplatný upload souboru."));
        }
        next(err);
    });
};



export const getFotky = async (req, res) => {
    await nactiTurnaj(req.params.id);

    const fotky = await prisma.fotka.findMany({
        where: { turnajId: req.params.id },
        orderBy: { createdAt: "asc" },
        include: { autor: AUTOR_SELECT },
    });

    res.status(200).json({ status: "success", data: { fotky: fotky.map(serializuj) } });
};

export const nahrajFotku = async (req, res) => {
    if (!r2Nakonfigurovano) {
        throw chyba(500, "Úložiště fotek není nakonfigurované.");
    }
    if (!req.file) {
        throw chyba(400, "Nebyl vybrán žádný soubor (pole \"foto\").");
    }

    const typ = detekujTyp(req.file.buffer);
    if (!typ) {
        throw chyba(400, "Soubor není platný obrázek JPG, PNG nebo WebP.");
    }

    const zadanyTag = typeof req.body?.tag === "string" ? req.body.tag.trim() : "";
    if (zadanyTag && !TAGY.includes(zadanyTag)) {
        throw chyba(400, `Neplatná kategorie. Povolené: ${TAGY.join(", ")}.`);
    }
    const tag = zadanyTag || VYCHOZI_TAG;

    const klic = `turnaje/${req.params.id}/${randomUUID()}.${typ.ext}`;

    await r2.send(
        new PutObjectCommand({
            Bucket: R2_BUCKET,
            Key: klic,
            Body: req.file.buffer,
            ContentType: typ.mime,
            CacheControl: "public, max-age=31536000, immutable",
        })
    );

    let foto;
    try {
        foto = await prisma.fotka.create({
            data: {
                turnajId: req.params.id,
                autorId: req.uzivatel.id,
                url: `${R2_VEREJNA_URL}/${klic}`,
                klic,
                nazev: nazevZeSouboru(req.file.originalname),
                tag,
                mimeType: typ.mime,
                velikost: req.file.size,
            },
            include: { autor: AUTOR_SELECT },
        });
    } catch (err) {
    
        await r2.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: klic })).catch((e) =>
            console.error("[R2] Úklid po selhání DB se nezdařil:", e)
        );
        throw err;
    }

    res.status(201).json({ status: "success", data: { foto: serializuj(foto) } });
};

export const smazatFotku = async (req, res) => {
    const foto = await prisma.fotka.findFirst({
        where: { id: req.params.fotoId, turnajId: req.params.id },
        select: { id: true, klic: true },
    });
    if (!foto) throw chyba(404, "Fotka nebyla nalezena");

    await prisma.fotka.delete({ where: { id: foto.id } });

 
    await r2.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: foto.klic })).catch((e) =>
        console.error("[R2] Smazání objektu se nezdařilo:", foto.klic, e)
    );

    res.status(200).json({ status: "success", message: "Fotka byla smazána." });
};


export const stahnoutFotku = async (req, res) => {
    const foto = await prisma.fotka.findFirst({
        where: { id: req.params.fotoId, turnajId: req.params.id },
        select: { klic: true, nazev: true, mimeType: true },
    });
    if (!foto) throw chyba(404, "Fotka nebyla nalezena");

    const objekt = await r2.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: foto.klic }));

    const pripona = foto.klic.split(".").pop();
    const nazevSouboru = `${foto.nazev}.${pripona}`;

    res.setHeader("Content-Type", foto.mimeType);
    if (objekt.ContentLength) res.setHeader("Content-Length", objekt.ContentLength);
    res.setHeader(
        "Content-Disposition",
        `attachment; filename="foto.${pripona}"; filename*=UTF-8''${encodeURIComponent(nazevSouboru)}`
    );

    objekt.Body.on("error", (e) => {
        console.error("[R2] Chyba při streamování:", e);
        res.destroy(e);
    });
    objekt.Body.pipe(res);
};
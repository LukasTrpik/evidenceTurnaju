import crypto from "crypto";
import { prisma } from "../config/db.js";

const generovatKodUcitel = async (req, res) => {
    try {
        const znaky = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

        let kodNahodny = "";

        for (let i = 0; i < 8; i++) {
            const nahodneCislo = crypto.randomInt(0, znaky.length);
            kodNahodny += znaky[nahodneCislo];
        }

        const kod = `UCITEL-${kodNahodny.slice(0, 4)}-${kodNahodny.slice(4)}`;

        const novyKod = await prisma.kodUcitel.create({
            data: {
                kod,
                vytvorilAdminId: req.uzivatel.id,
            },
        });

        return res.status(201).json({
            result: "success",
            data: {
                kod: novyKod,
            },
        });

    } catch (error) {
        console.error("Chyba při generování kódu:", error);

        return res.status(500).json({
            error: "Nepodařilo se vygenerovat učitelský kód",
        });
    }
};

const getNejestePouziteKody = async (req, res) => {
    try {
        const kody = await prisma.kodUcitel.findMany({
            where: {
                pouzity: false,
            },
            orderBy: {
                createdAt: "desc",
            },
            select: {
                id: true,
                kod: true,
                createdAt: true,
            },
        });

        return res.status(200).json({
            result: "success",
            data: {
                kody,
            },
        });

    } catch (error) {
        console.error("Chyba při načítání učitelských kódů:", error);

        return res.status(500).json({
            error: "Nepodařilo se načíst učitelské kódy",
        });
    }
};

export { generovatKodUcitel, getNejestePouziteKody };
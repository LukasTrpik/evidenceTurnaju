import { prisma } from "../config/db.js";

const ZEBRICEK_ID = "main";

export const getZebricekTrid = async (_req, res) => {
    const zebricek = await prisma.zebricekTrid.findUnique({
        where: { id: ZEBRICEK_ID },
        select: { rows: true },
    });

    res.status(200).json({
        status: "success",
        data: {
            manual: zebricek !== null,
            rows: Array.isArray(zebricek?.rows) ? zebricek.rows : [],
        },
    });
};

export const ulozZebricekTrid = async (req, res) => {
    const rows = req.body.rows.map(({ trida, vyhry }) => ({
        trida: trida.trim(),
        vyhry,
    }));

    const zebricek = await prisma.zebricekTrid.upsert({
        where: { id: ZEBRICEK_ID },
        create: { id: ZEBRICEK_ID, rows },
        update: { rows },
        select: { rows: true },
    });

    res.status(200).json({
        status: "success",
        message: "Žebříček tříd byl uložen.",
        data: { rows: zebricek.rows },
    });
};

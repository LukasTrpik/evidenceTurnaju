import { prisma } from "../config/db.js";

const nahlasitChybu = async (req, res) => {
    const { nadpis, popis, strankaUrl } = req.body;
    const uzivatelId = req.uzivatel ? req.uzivatel.id : null;
    const jmenoUzivatele = req.uzivatel ? req.uzivatel.jmeno : "Neznámý uživatel";

   
    const novyBug = await prisma.bugReport.create({
        data: { uzivatelId, nadpis, popis, strankaUrl },
        select: {
            id: true,
            nadpis: true,
            createdAt: true
        }
    });

   
    const admini = await prisma.uzivatel.findMany({
        where: { role: "ADMIN" },
        select: { id: true },
    });

    const notifikace = await prisma.notifikace.createMany({
        data: admini.map(admin => ({
            uzivatelId: admin.id,
            typ: "BUG_REPORT", 
            zprava: `Uživatel ${jmenoUzivatele} nahlásil chybu: ${nadpis}`,
            prectena: false,
        })),
    });

    return res.status(201).json({
        result: "success",
        data: { bugReport: novyBug, notifikace }
    });
};

const getBug = async (req, res) => {
  
    const bugy = await prisma.bugReport.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
            id: true,
            nadpis: true,
            popis: true,
            strankaUrl: true,
            createdAt: true,
            uzivatelId: true,
        }
    });

    res.status(200).json({ status: "success", data: { bugy } });
};

export { nahlasitChybu, getBug };
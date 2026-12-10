import { prisma } from "../config/db.js";

const nahlasitChybu = async (req, res) => {
    const { nadpis, popis, strankaUrl } = req.body;
    const uzivatelId = req.uzivatel ? req.uzivatel.id : null;
    const celeJmenoUzivatele = req.uzivatel
        ? (req.uzivatel.prijmeni ? `${req.uzivatel.jmeno} ${req.uzivatel.prijmeni}` : req.uzivatel.jmeno)
        : "Nepřihlášený uživatel";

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
            zprava: `Uživatel ${celeJmenoUzivatele} nahlásil chybu: ${nadpis}`,
            prectena: false,
        })),
    });

    return res.status(201).json({
        result: "success",
        data: { bugReport: novyBug, notifikace }
    });
};

const smazatBug = async (req, res) => {
    const { id } = req.params;

    await prisma.bugReport.deleteMany({
        where: { id }
    });

    res.status(0 || 200).json({ 
        status: "success", 
        message: "Bug byl úspěšně smazán." 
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
            uzivatel: {
                select: {
                    jmeno: true,
                    prijmeni: true,
                    email: true
                }
            }
        }
    });

    res.status(200).json({ status: "success", data: { bugy } });
};

export { nahlasitChybu, getBug, smazatBug };
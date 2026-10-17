import { prisma } from "../config/db.js";
import {jsouVsechnySkupinoveZapasyHotove, posunVysledekDoDalsihoKola, zjistiPostupujici, vygenerujPlayoff,} from "./playoff.helpers.controller.js";

const vypocitejTabulku = async (req, res) => {
    const skupinaId = req.params.id;

    const zapasy = await prisma.zapasy.findMany({
        where: { skupinyId: skupinaId, stav: "DOKONCENO" },
        include: { tym1: true, tym2: true },
    });

    const statistiky = {};

    const zajistiTym = (tym) => {
        if (!statistiky[tym.id]) {
            statistiky[tym.id] = {
                tymId: tym.id, nazev: tym.nazev,
                zapasy: 0, vyhry: 0, remizy: 0, prohry: 0,
                dano: 0, obdrzeno: 0, body: 0,
            };
        }
    };

    zapasy.forEach((zapas) => {
        zajistiTym(zapas.tym1);
        zajistiTym(zapas.tym2);

        const s1 = statistiky[zapas.tym1Id];
        const s2 = statistiky[zapas.tym2Id];

        s1.zapasy++; s2.zapasy++;
        s1.dano += zapas.skore1; s1.obdrzeno += zapas.skore2;
        s2.dano += zapas.skore2; s2.obdrzeno += zapas.skore1;

        if (zapas.skore1 > zapas.skore2) {
            s1.vyhry++; s1.body += 3; s2.prohry++;
        } else if (zapas.skore2 > zapas.skore1) {
            s2.vyhry++; s2.body += 3; s1.prohry++;
        } else {
            s1.remizy++; s2.remizy++; s1.body += 1; s2.body += 1;
        }
    });

    const tabulka = Object.values(statistiky).sort((a, b) => b.body - a.body);

    res.status(200).json({ status: "success", data: { tabulka } });
};

const zahajitZapas = async (req, res) => {
    const zapas = await prisma.zapasy.findUnique({
        where: { id: req.params.id },
    });

    if (!zapas) {
        return res.status(404).json({ error: "Zápas nebyl nalezen" });
    }

    if (zapas.stav !== "PRIPRAVENO") {
        return res.status(400).json({ error: "Zápas už byl zahájen nebo je dokončen" });
    }

    const updateStavLive = await prisma.zapasy.update({
        where: { id: req.params.id },
        data: { stav: "LIVE", zahajenoV: new Date() },
    });

    res.status(200).json({ status: "success", data: { zapas: updateStavLive } });
};

const updateSkore = async (req, res) => {
    const zapas = await prisma.zapasy.findUnique({
        where: { id: req.params.id },
    });

    if (!zapas) {
        return res.status(404).json({ error: "Zápas nebyl nalezen" });
    }

    if (zapas.stav !== "LIVE") {
        return res.status(400).json({ error: "Zápas není live" });
    }

    const { tym, akce, hodnota } = req.body;
    
   
    const krok = hodnota ? parseInt(hodnota) : 1;

    let noveSkore1 = zapas.skore1 ?? 0;
    let noveSkore2 = zapas.skore2 ?? 0;

    if (tym === 1 && akce === "plus") noveSkore1 += krok;
    else if (tym === 1 && akce === "minus") noveSkore1 = Math.max(0, noveSkore1 - krok);
    else if (tym === 2 && akce === "plus") noveSkore2 += krok;
    else if (tym === 2 && akce === "minus") noveSkore2 = Math.max(0, noveSkore2 - krok);

    const aktualizovanyZapas = await prisma.zapasy.update({
        where: { id: req.params.id },
        data: { skore1: noveSkore1, skore2: noveSkore2 },
    });

    res.status(200).json({ status: "success", data: { zapas: aktualizovanyZapas } });
};

const pridatSet = async (req, res) => {
    const zapasId = req.params.id;
    const { cislo, skore1, skore2 } = req.body;

    try {
        const zapas = await prisma.zapasy.findUnique({
            where: { id: zapasId }
        });

        if (!zapas) return res.status(404).json({ error: "Zápas nebyl nalezen" });
        if (zapas.stav !== "LIVE") return res.status(400).json({ error: "Zápas musí být LIVE pro zápis setů" });

        const body1 = parseInt(skore1);
        const body2 = parseInt(skore2);

        
        let existujiciSet = await prisma.sety.findFirst({
            where: { zapasId: zapasId, cislo: parseInt(cislo) }
        });

        if (existujiciSet) {
            await prisma.sety.update({
                where: { id: existujiciSet.id },
                data: { skore1: body1, skore2: body2 }
            });
        } else {
            await prisma.sety.create({
                data: {
                    zapasId: zapasId,
                    cislo: parseInt(cislo),
                    skore1: body1,
                    skore2: body2
                }
            });
        }

      
        const vsechnySety = await prisma.sety.findMany({
            where: { zapasId: zapasId }
        });

        let vyhraneSetyTym1 = 0;
        let vyhraneSetyTym2 = 0;

        vsechnySety.forEach(set => {
            if (set.skore1 > set.skore2) vyhraneSetyTym1++;
            else if (set.skore2 > set.skore1) vyhraneSetyTym2++;
        });

       
        const aktualizovanyZapas = await prisma.zapasy.update({
            where: { id: zapasId },
            data: { skore1: vyhraneSetyTym1, skore2: vyhraneSetyTym2 }
        });

        res.status(200).json({ status: "success", data: { zapas: aktualizovanyZapas, sety: vsechnySety } });

    } catch (error) {
        console.error("Chyba při zápisu setu:", error);
        res.status(500).json({ error: "Nastala chyba při ukládání setu." });
    }
};

const updateSetPoint = async (req, res) => {
    const zapasId = req.params.id;
    const { tym, akce } = req.body;

    try {
       
        let aktualniSet = await prisma.sety.findFirst({
            where: { zapasId },
            orderBy: { cislo: 'desc' }
        });

       
        if (!aktualniSet) {
            aktualniSet = await prisma.sety.create({
                data: { zapasId, cislo: 1, skore1: 0, skore2: 0 }
            });
        }

        let { skore1, skore2 } = aktualniSet;
        if (tym === 1 && akce === "plus") skore1++;
        else if (tym === 1 && akce === "minus") skore1 = Math.max(0, skore1 - 1);
        else if (tym === 2 && akce === "plus") skore2++;
        else if (tym === 2 && akce === "minus") skore2 = Math.max(0, skore2 - 1);

        await prisma.sety.update({
            where: { id: aktualniSet.id },
            data: { skore1, skore2 }
        });

        res.status(200).json({ status: "success" });
    } catch (error) {
        res.status(500).json({ error: "Chyba při úpravě bodů v setu" });
    }
};

const finishSet = async (req, res) => {
    const zapasId = req.params.id;

    try {
        const aktualniSet = await prisma.sety.findFirst({
            where: { zapasId },
            orderBy: { cislo: 'desc' }
        });

        if (!aktualniSet) return res.status(400).json({ error: "Žádný set neprobíhá." });
        if (aktualniSet.skore1 === aktualniSet.skore2) return res.status(400).json({ error: "Set nesmí skončit remízou!" });

        const zapas = await prisma.zapasy.findUnique({ where: { id: zapasId } });
        let noveSkore1 = zapas.skore1 ?? 0;
        let noveSkore2 = zapas.skore2 ?? 0;

        
        if (aktualniSet.skore1 > aktualniSet.skore2) noveSkore1++;
        else noveSkore2++;

        await prisma.zapasy.update({
            where: { id: zapasId },
            data: { skore1: noveSkore1, skore2: noveSkore2 }
        });

        
        await prisma.sety.create({
            data: { zapasId, cislo: aktualniSet.cislo + 1, skore1: 0, skore2: 0 }
        });

        res.status(200).json({ status: "success" });
    } catch (error) {
        res.status(500).json({ error: "Chyba při ukončování setu" });
    }
};


const ukoncitZapas = async (req, res) => {
    const zapas = await prisma.zapasy.findUnique({
        where: { id: req.params.id },
        include: { faze: true },
    });

    if (!zapas) {
        return res.status(404).json({ error: "Zápas nebyl nalezen" });
    }

    if (zapas.stav !== "LIVE") {
        return res.status(400).json({ error: "Zápas musí být live" });
    }

    const updateStavDokonceno = await prisma.zapasy.update({
        where: { id: req.params.id },
        data: { stav: "DOKONCENO", dokoncenoV: new Date() },
    });

    if (zapas.faze.typ === "FINALE") {
        const vitezId = updateStavDokonceno.skore1 > updateStavDokonceno.skore2
            ? updateStavDokonceno.tym1Id
            : updateStavDokonceno.tym2Id;

        const ukoncenyTurnaj = await prisma.turnaj.update({
            where: { id: zapas.faze.turnajId },
            data: { stav: "DOKONCENO", vitezTymId: vitezId },
        });

        return res.status(200).json({ status: "success", data: { turnaj: ukoncenyTurnaj } });
    }

    await posunVysledekDoDalsihoKola(updateStavDokonceno);

    if (zapas.faze.typ === "SKUPINOVA") {
        const vsechnyHotove = await jsouVsechnySkupinoveZapasyHotove(zapas.faze.turnajId);
        if (vsechnyHotove) {
            const postupujici = await zjistiPostupujici(zapas.faze.turnajId);
            await vygenerujPlayoff(zapas.faze.turnajId, postupujici);
        }
    }

    return res.status(200).json({ status: "success", data: { zapas: updateStavDokonceno } });
};

export { vypocitejTabulku, zahajitZapas, updateSkore, ukoncitZapas, pridatSet, updateSetPoint, finishSet };
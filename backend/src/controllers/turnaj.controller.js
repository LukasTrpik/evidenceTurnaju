import { prisma } from "../config/db.js";
import { vygenerujPlayoff } from "./playoff.helpers.controller.js";
import { Sport } from "@prisma/client";


const sestavTymyData = (tymy) => tymy.map((tym) => ({
    nazev: tym.nazev.trim(),
    trida: tym.trida?.trim() || null,
    jeNasTym: tym.jeNasTym ?? false,
    soupiska: {
        create: (tym.soupiska || []).map((hrac) => ({
            jmeno: hrac.jmeno.trim(),
            prijmeni: hrac.prijmeni.trim(),
            cislo: hrac.cislo ?? null,
        })),
    },
}));

const vygenerujRozpis = async (turnaj) => {
    const pocetSkupin = turnaj.pocetSkupin;
 
    if (turnaj.typ === "SKUPINY_PLAYOFF") {
        const skupinovaFaze = await prisma.turnajFaze.create({
            data: { turnajId: turnaj.id, typ: "SKUPINOVA", poradi: 1 },
            select: { id: true }
        });
 
        const skupiny = [];
        for (let index = 0; index < pocetSkupin; index++) {
            const vytvorenaSkupina = await prisma.skupiny.create({
                data: {
                    fazeId: skupinovaFaze.id,
                    nazev: "Skupina " + String.fromCharCode(65 + index),
                },
                select: { id: true }
            });
            skupiny.push(vytvorenaSkupina);
        }
 
        const zamichaneTymy = [...turnaj.tymy];
        zamichaneTymy.sort(() => Math.random() - 0.5);
 
        const tymuNaSkupinu = zamichaneTymy.length / pocetSkupin;
 
        for (let index = 0; index < skupiny.length; index++) {
            const start = index * tymuNaSkupinu;
            const end = start + tymuNaSkupinu;
            const tymyProSkupinu = zamichaneTymy.slice(start, end);
 
            for (const tym of tymyProSkupinu) {
                await prisma.skupinyTymy.create({
                    data: { skupinaId: skupiny[index].id, tymId: tym.id },
                });
            }
 
            const tymyVeSkupine = await prisma.skupinyTymy.findMany({
                where: { skupinaId: skupiny[index].id },
                select: { tymId: true }
            });
 
            const n = tymyVeSkupine.length;
            let teamIds = tymyVeSkupine.map(t => t.tymId);
 
            if (n % 2 !== 0) {
                teamIds.push(null);
            }
 
            const pocetTymuProLos = teamIds.length;
            const pocetKol = pocetTymuProLos - 1;
            const zapasuNaKolo = pocetTymuProLos / 2;
 
            const rozlosovaneZapasy = [];
 
            for (let kolo = 0; kolo < pocetKol; kolo++) {
                for (let i = 0; i < zapasuNaKolo; i++) {
                    const domaciId = teamIds[i];
                    const hosteId = teamIds[pocetTymuProLos - 1 - i];
 
                    if (domaciId !== null && hosteId !== null) {
                        const isEvenRound = kolo % 2 === 0;
                        const tym1Id = isEvenRound ? domaciId : hosteId;
                        const tym2Id = isEvenRound ? hosteId : domaciId;
 
                        rozlosovaneZapasy.push({
                            fazeId: skupinovaFaze.id,
                            skupinyId: skupiny[index].id,
                            tym1Id: tym1Id,
                            tym2Id: tym2Id,
                        });
                    }
                }
 
                teamIds.splice(1, 0, teamIds.pop());
            }
 
            for (const zapas of rozlosovaneZapasy) {
                await prisma.zapasy.create({ data: zapas });
            }
        }
    }
 
    if (turnaj.typ === "PLAYOFF") {
        const zamichaneTymy = [...turnaj.tymy];
        zamichaneTymy.sort(() => Math.random() - 0.5);
 
        const tymyJakoPostupujici = zamichaneTymy.map((tym) => ({
            tymId: tym.id,
            nazev: tym.nazev,
        }));
 
        await vygenerujPlayoff(turnaj.id, [tymyJakoPostupujici]);
    }
};

const createTurnaj = async (req, res) => {
    const {
        nazev, sport, lokace, datum, typ,
        hratOTretiMisto, pocetSkupin, pocetPostupujicich, tymy,
    } = req.body;
 
    const turnaj = await prisma.turnaj.create({
        data: {
            nazev, sport, lokace, datum: new Date(datum), typ, hratOTretiMisto,
            pocetSkupin, pocetPostupujicich,
            ucitelId: req.uzivatel.id,
            tymy: { create: sestavTymyData(tymy) },
        },
        select: {
            id: true,
            nazev: true,
            sport: true,
            lokace: true,
            datum: true,
            typ: true,
            stav: true,
            hratOTretiMisto: true,
            pocetSkupin: true,
            pocetPostupujicich: true,
            tymy: {
                select: {
                    id: true,
                    nazev: true,
                    trida: true,
                    jeNasTym: true,
                    soupiska: { select: { id: true, jmeno: true, prijmeni: true, cislo: true } }
                }
            }
        },
    });
 
    await vygenerujRozpis(turnaj);
 
    res.status(201).json({ status: "success", data: { turnaj } });
};
 
const upravitTurnaj = async (req, res) => {
    const turnajId = req.params.id;

    const existujiciTurnaj = await prisma.turnaj.findUnique({
        where: { id: turnajId },
        select: { 
            id: true, 
            ucitelId: true, 
            stav: true, 
            typ: true, 
            hratOTretiMisto: true,
            pocetSkupin: true,
            pocetPostupujicich: true,
            tymy: {
                orderBy: { id: "asc" },
                select: { id: true, nazev: true, trida: true, jeNasTym: true }
            },
            _count: {
                select: { faze: true }
            }
        }
    });
 
    if (!existujiciTurnaj) {
        return res.status(404).json({ error: "Turnaj nebyl nalezen" });
    }
 
    if (req.uzivatel.role !== "ADMIN" && existujiciTurnaj.ucitelId !== req.uzivatel.id) {
        return res.status(403).json({ error: "Nemáš oprávnění upravovat tento turnaj" });
    }
 
    const zacalyZapasy = await prisma.zapasy.count({
        where: { faze: { turnajId: existujiciTurnaj.id }, stav: { not: "PRIPRAVENO" } },
    });
 
    if (existujiciTurnaj.stav !== "PRIPRAVUJE_SE" || zacalyZapasy > 0) {
        return res.status(400).json({ error: "Turnaj už začal nebo skončil, upravit ho nejde" });
    }
 
    const { nazev, sport, lokace, datum, hratOTretiMisto, pocetSkupin, pocetPostupujicich, tymy } = req.body;
    const typ = existujiciTurnaj.typ;
    const jeSkupiny = typ === "SKUPINY_PLAYOFF";

    const novyPocetSkupin = jeSkupiny ? (pocetSkupin ?? existujiciTurnaj.pocetSkupin) : null;
    const novyPocetPostupujicich = jeSkupiny ? (pocetPostupujicich ?? existujiciTurnaj.pocetPostupujicich) : null;
    const noveHratOTretiMisto = hratOTretiMisto ?? existujiciTurnaj.hratOTretiMisto;

  
    const maRozpis = existujiciTurnaj._count.faze > 0;
    const pocetTymuZmenen = existujiciTurnaj.tymy.length !== tymy.length;
    const nastaveniZmeneno = 
        existujiciTurnaj.pocetSkupin !== novyPocetSkupin ||
        existujiciTurnaj.pocetPostupujicich !== novyPocetPostupujicich ||
        existujiciTurnaj.hratOTretiMisto !== noveHratOTretiMisto;

    const vyzadujePregenerovani = !maRozpis || pocetTymuZmenen || nastaveniZmeneno;
 
    const upraveny = await prisma.$transaction(async (tx) => {
        if (vyzadujePregenerovani) {
          
            await tx.zdrojZapasu.deleteMany({
                where: {
                    OR: [
                        { cilovyZapas: { faze: { turnajId: existujiciTurnaj.id } } },
                        { zdrojovyZapas: { faze: { turnajId: existujiciTurnaj.id } } },
                    ],
                },
            });
            await tx.turnajFaze.deleteMany({ where: { turnajId: existujiciTurnaj.id } });
            await tx.turnajTymy.deleteMany({ where: { turnajId: existujiciTurnaj.id } });
 
            return tx.turnaj.update({
                where: { id: existujiciTurnaj.id },
                data: {
                    nazev: nazev.trim(),
                    sport,
                    lokace: lokace?.trim() || null,
                    datum: new Date(datum),
                    hratOTretiMisto: noveHratOTretiMisto,
                    pocetSkupin: novyPocetSkupin,
                    pocetPostupujicich: novyPocetPostupujicich,
                    tymy: { create: sestavTymyData(tymy) },
                },
                select: {
                    id: true,
                    nazev: true,
                    sport: true,
                    lokace: true,
                    datum: true,
                    typ: true,
                    stav: true,
                    hratOTretiMisto: true,
                    pocetSkupin: true,
                    pocetPostupujicich: true,
                    tymy: {
                        select: {
                            id: true,
                            nazev: true,
                            trida: true,
                            jeNasTym: true,
                            soupiska: { select: { id: true, jmeno: true, prijmeni: true, cislo: true } }
                        }
                    }
                },
            });
        } else {
           
            for (let i = 0; i < existujiciTurnaj.tymy.length; i++) {
                await tx.turnajTymy.update({
                    where: { id: existujiciTurnaj.tymy[i].id },
                    data: {
                        nazev: tymy[i].nazev.trim(),
                        trida: tymy[i].trida?.trim() || null,
                        jeNasTym: tymy[i].jeNasTym ?? false,
                    }
                });
            }

            return tx.turnaj.update({
                where: { id: existujiciTurnaj.id },
                data: {
                    nazev: nazev.trim(),
                    sport,
                    lokace: lokace?.trim() || null,
                    datum: new Date(datum),
                    hratOTretiMisto: noveHratOTretiMisto,
                    pocetSkupin: novyPocetSkupin,
                    pocetPostupujicich: novyPocetPostupujicich,
                },
                select: {
                    id: true,
                    nazev: true,
                    sport: true,
                    lokace: true,
                    datum: true,
                    typ: true,
                    stav: true,
                    hratOTretiMisto: true,
                    pocetSkupin: true,
                    pocetPostupujicich: true,
                    tymy: {
                        select: {
                            id: true,
                            nazev: true,
                            trida: true,
                            jeNasTym: true,
                            soupiska: { select: { id: true, jmeno: true, prijmeni: true, cislo: true } }
                        }
                    }
                },
            });
        }
    }, { timeout: 15000 });
 
    if (vyzadujePregenerovani) {
        await vygenerujRozpis(upraveny);
    }
 
    res.status(200).json({ status: "success", data: { turnaj: upraveny } });
};
 
const getVsechnyTurnaje = async (req, res) => {
    const turnaje = await prisma.turnaj.findMany({
        orderBy: { createdAt: "desc" },
        select: {
            id: true,
            nazev: true,
            sport: true,
            lokace: true,
            datum: true,
            typ: true,
            stav: true,
            createdAt: true,
            vitez: {
                select: {
                    id: true,
                    nazev: true,
                    trida: true
                }
            },
            _count: {
                select: { tymy: true }
            }
        }
    });
    res.status(200).json({ status: "success", data: { turnaje } });
};
 
const getSporty = async (req, res) => {
    res.status(200).json({
        status: "success",
        data: { sporty: Object.values(Sport) },
    });
};
 
const getTurnajDetail = async (req, res) => {
    const turnaj = await prisma.turnaj.findUnique({
        where: { id: req.params.id },
        select: {
            id: true,
            nazev: true,
            sport: true,
            lokace: true,
            datum: true,
            typ: true,
            stav: true,
            hratOTretiMisto: true,
            pocetSkupin: true,
            pocetPostupujicich: true,
            vitezTymId: true,
            informace: true,
            tymy: {
                select: {
                    id: true,
                    nazev: true,
                    trida: true,
                    jeNasTym: true,
                    soupiska: { select: { id: true, jmeno: true, prijmeni: true, cislo: true } }
                }
            },
            faze: {
                orderBy: { poradi: "asc" },
                select: {
                    id: true,
                    typ: true,
                    poradi: true,
                    skupiny: { 
                        select: { 
                            id: true, 
                            nazev: true,
                            skupinyTymy: {
                                select: {
                                    tym: { select: { id: true, nazev: true, trida: true } }
                                }
                            }
                        } 
                    },
                    zapasy: {
                        select: {
                            id: true,
                            stav: true,
                            skore1: true,
                            skore2: true,
                            casZapasu: true,
                            zahajenoV: true,
                            skupinyId: true,
                            tym1Id: true,
                            tym2Id: true,
                            rozhodci: true,
                            tym1: { select: { id: true, nazev: true } },
                            tym2: { select: { id: true, nazev: true } },
                            sety: { select: { id: true, cislo: true, skore1: true, skore2: true } }
                        }
                    },
                },
            },
        },
    });

    if (!turnaj) {
        return res.status(404).json({ error: "Turnaj nebyl nalezen" });
    }

    res.status(200).json({ status: "success", data: { turnaj } });
};
 
const zahajitTurnaj = async (req, res) => {
    const turnaj = await prisma.turnaj.update({
        where: { id: req.params.id },
        data: { stav: "PROBIHA" },
        select: { id: true, stav: true }
    });
 
    if (!turnaj) {
        return res.status(404).json({ error: "Turnaj nebyl nalezen" });
    }
 
    res.status(200).json({ status: "success", data: { turnaj } });
};
 
const ukoncitTurnaj = async (req, res) => {
    const turnaj = await prisma.turnaj.update({
        where: { id: req.params.id },
        data: { stav: "DOKONCENO" },
        select: { id: true, stav: true }
    });
 
    if (!turnaj) {
        return res.status(404).json({ error: "Turnaj nebyl nalezen" });
    }
 
    res.status(200).json({ status: "success", data: { turnaj } });
};
 
const smazatTurnaj = async (req, res) => {
    const turnajId = req.params.id;

    const existujiciTurnaj = await prisma.turnaj.findUnique({
        where: { id: turnajId },
        select: { id: true, vitezTymId: true }
    });

    if (!existujiciTurnaj) {
        return res.status(404).json({ error: "Turnaj nebyl nalezen" });
    }
  
    if (existujiciTurnaj.vitezTymId) {
        await prisma.turnaj.update({
            where: { id: turnajId },
            data: { vitezTymId: null },
            select: { id: true }
        });
    }

    await prisma.$transaction(async (tx) => {
        const fazeTurnaje = await tx.turnajFaze.findMany({ where: { turnajId }, select: { id: true } });
        const fazeIds = fazeTurnaje.map(f => f.id);

        if (fazeIds.length > 0) {
            const zapasy = await tx.zapasy.findMany({ where: { fazeId: { in: fazeIds } }, select: { id: true } });
            const zapasIds = zapasy.map(z => z.id);

            if (zapasIds.length > 0) {
                await tx.zdrojZapasu.deleteMany({
                    where: { 
                        OR: [
                            { cilovyZapasId: { in: zapasIds } }, 
                            { zdrojovyZapasId: { in: zapasIds } }
                        ] 
                    }
                });
                await tx.sety.deleteMany({ where: { zapasId: { in: zapasIds } } });
            }
            
            await tx.zapasy.deleteMany({ where: { fazeId: { in: fazeIds } } });

            const skupiny = await tx.skupiny.findMany({ where: { fazeId: { in: fazeIds } }, select: { id: true } });
            const skupinyIds = skupiny.map(s => s.id);
            
            if (skupinyIds.length > 0) {
                await tx.skupinyTymy.deleteMany({ where: { skupinaId: { in: skupinyIds } } });
                await tx.skupiny.deleteMany({ where: { fazeId: { in: fazeIds } } });
            }

            await tx.turnajFaze.deleteMany({ where: { turnajId } });
        }

        const tymy = await tx.turnajTymy.findMany({ where: { turnajId }, select: { id: true } });
        const tymyIds = tymy.map(t => t.id);
        
        if (tymyIds.length > 0) {
            await tx.soupiska.deleteMany({ where: { turnajTymId: { in: tymyIds } } });
            await tx.turnajTymy.deleteMany({ where: { turnajId } });
        }

        await tx.turnaj.delete({ where: { id: turnajId } });
    });

    res.status(200).json({ status: "success", message: "Turnaj byl kompletně smazán." });
};

const getVitez = async (req, res) => {
    const turnaj = await prisma.turnaj.findMany({
        where: { stav: "DOKONCENO" }, 
        orderBy: { createdAt: "desc" },
        select: {
            id: true,
            nazev: true,
            sport: true,
            datum: true,
            vitez: {
                select: { id: true, nazev: true, trida: true }
            }
        }
    });
    res.status(200).json({ status: "success", data: { turnaj } });
};



const upravitInformaceTurnaje = async (req, res) => {
    const { id } = req.params;
    const { informace } = req.body;

    const upravenyTurnaj = await prisma.turnaj.update({
        where: { id },
        data: { 
            informace: informace ?? "" 
        }
    });

    res.status(200).json({ status: "success", data: { turnaj: upravenyTurnaj } });
};

const getUcitele = async (req, res) => {
    const ucitele = await prisma.uzivatel.findMany({
        where: { 
            role: { in: ["UCITEL"] } 
        },
        orderBy: { prijmeni: "asc" },
        select: { id: true, jmeno: true, prijmeni: true }
    });

    res.status(200).json({ status: "success", data: { ucitele } });
};

const getHomepageData = async (req, res) => {
    const probihajiciTurnaje = await prisma.turnaj.findMany({
        where: { stav: "PROBIHA" },
        select: {
            id: true,
            nazev: true,
            datum: true,
            createdAt: true,
            stav: true,
            _count: { select: { tymy: true } },
            faze: {
                select: {
                    typ: true,
                    zapasy: {
                        select: {
                            stav: true,
                            casZapasu: true,
                            zahajenoV: true
                        }
                    }
                }
            }
        }
    });

    let aktivniTurnaj = null;

    if (probihajiciTurnaje.length > 0) {
        probihajiciTurnaje.sort((a, b) => {
            const getPrvniStart = (t) => {
                const casyStartu = t.faze
                    .flatMap(f => f.zapasy)
                    .map(z => z.zahajenoV ? new Date(z.zahajenoV).getTime() : Infinity);
                const minStart = Math.min(...casyStartu);
                return minStart !== Infinity ? minStart : new Date(t.datum || t.createdAt).getTime();
            };
            return getPrvniStart(a) - getPrvniStart(b);
        });
        aktivniTurnaj = probihajiciTurnaje[0];
    } else {
        aktivniTurnaj = await prisma.turnaj.findFirst({
            where: { stav: "PRIPRAVUJE_SE" },
            orderBy: { datum: "asc" },
            select: {
                id: true,
                nazev: true,
                datum: true,
                stav: true,
                _count: { select: { tymy: true } },
                faze: {
                    select: {
                        typ: true,
                        zapasy: {
                            select: {
                                stav: true,
                                casZapasu: true,
                                zahajenoV: true
                            }
                        }
                    }
                }
            }
        });
    }

    let aktivniTurnajStats = null;
    if (aktivniTurnaj) {
        const vsechnyZapasy = aktivniTurnaj.faze.flatMap(f => f.zapasy);
        const odehrano = vsechnyZapasy.filter(z => z.stav === "DOKONCENO").length;
        const finalovaFaze = aktivniTurnaj.faze.find(f => f.typ === "FINALE");
        const casFinale = finalovaFaze?.zapasy?.[0]?.casZapasu || null;

        aktivniTurnajStats = {
            id: aktivniTurnaj.id,
            nazev: aktivniTurnaj.nazev,
            datum: aktivniTurnaj.datum,
            casFinale,
            stav: aktivniTurnaj.stav,
            pocetTymu: aktivniTurnaj._count.tymy,
            odehranoZapasu: odehrano,
            celkemZapasu: vsechnyZapasy.length
        };
    }

    const nadchazejiciZapasy = await prisma.zapasy.findMany({
        where: {
            stav: { in: ["LIVE", "PRIPRAVENO"] },
            tym1Id: { not: null },
            tym2Id: { not: null }
        },
        orderBy: [
            { casZapasu: "asc" },
            { faze: { turnaj: { datum: "asc" } } }
        ],
        take: 4,
        select: {
            id: true,
            stav: true,
            casZapasu: true,
            tym1: { select: { nazev: true } },
            tym2: { select: { nazev: true } },
            faze: {
                select: {
                    turnaj: {
                        select: { id: true, nazev: true, sport: true, lokace: true, datum: true }
                    }
                }
            }
        }
    });

    const posledniVysledky = await prisma.zapasy.findMany({
        where: {
            stav: "DOKONCENO",
            tym1Id: { not: null },
            tym2Id: { not: null }
        },
        orderBy: { dokoncenoV: "desc" },
        take: 4,
        select: {
            id: true,
            skore1: true,
            skore2: true,
            dokoncenoV: true,
            tym1: { select: { nazev: true } },
            tym2: { select: { nazev: true } },
            faze: {
                select: {
                    turnaj: {
                        select: { id: true, nazev: true, sport: true, lokace: true, datum: true }
                    }
                }
            }
        }
    });

    res.status(200).json({
        status: "success",
        data: {
            aktivniTurnaj: aktivniTurnajStats,
            nadchazejiciZapasy,
            posledniVysledky
        }
    });
};

export { 
    createTurnaj, upravitTurnaj, getVsechnyTurnaje, getTurnajDetail, getSporty, zahajitTurnaj, ukoncitTurnaj, smazatTurnaj, getVitez, upravitInformaceTurnaje, getUcitele, getHomepageData 
};
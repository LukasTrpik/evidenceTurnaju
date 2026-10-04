import { prisma } from "../config/db.js";

const jePocetPlatny = (pocet) => {
    return pocet >= 2 && (pocet & (pocet - 1)) === 0;
};

const jsouVsechnySkupinoveZapasyHotove = async (turnajId) => {
    const nedokoncene = await prisma.zapasy.findFirst({
        where: {
            faze: { turnajId: turnajId, typ: "SKUPINOVA" },
            stav: { not: "DOKONCENO" },
        },
    });
    return nedokoncene === null;
};

const posunVysledekDoDalsihoKola = async (zapas) => {
    const vitezId = zapas.skore1 > zapas.skore2 ? zapas.tym1Id : zapas.tym2Id;
    const porazenyId = vitezId === zapas.tym1Id ? zapas.tym2Id : zapas.tym1Id;

    const cekajiciNaVysledek = await prisma.zdrojZapasu.findMany({
        where: { zdrojovyZapasId: zapas.id },
    });

    for (const zdroj of cekajiciNaVysledek) {
        const dosazovanyTymId = zdroj.typ === "VITEZ" ? vitezId : porazenyId;
        const updateData = zdroj.strana === 1
            ? { tym1Id: dosazovanyTymId }
            : { tym2Id: dosazovanyTymId };

        await prisma.zapasy.update({
            where: { id: zdroj.cilovyZapasId },
            data: updateData,
        });
    }
};

const zjistiPostupujici = async (turnajId) => {
    const skupiny = await prisma.skupiny.findMany({
        where: { faze: { turnajId: turnajId } },
    });

    const turnaj = await prisma.turnaj.findUnique({
        where: { id: turnajId },
    });

    let postupujiciPoSkupinach = [];

    for (const skupina of skupiny) {
        const zapasy = await prisma.zapasy.findMany({
            where: { skupinyId: skupina.id, stav: "DOKONCENO" },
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
        postupujiciPoSkupinach.push(tabulka.slice(0, turnaj.pocetPostupujicich));
    }

    return postupujiciPoSkupinach;
};

const vygenerujPlayoff = async (turnajId, postupujiciPoSkupinach) => {
    const turnaj = await prisma.turnaj.findUnique({ where: { id: turnajId } });

    const pocetPostupujicichZeSkupiny = postupujiciPoSkupinach[0].length;
    const poty = [];
    for (let rank = 0; rank < pocetPostupujicichZeSkupiny; rank++) {
        poty.push(postupujiciPoSkupinach.map((skupina) => skupina[rank]));
    }

    const seedList = poty.flat();
    const T = seedList.length;

    const vsechnyFazeVporadi = ["OSMIFINALE", "CTVRTFINALE", "SEMIFINALE", "FINALE"];
    const pocetKol = Math.log2(T);
    const fazeNazvy = vsechnyFazeVporadi.slice(-pocetKol);

    const posledniPoradi = await prisma.turnajFaze.count({ where: { turnajId } });
    const vytvoreneFaze = {};
    for (let i = 0; i < fazeNazvy.length; i++) {
        const faze = await prisma.turnajFaze.create({
            data: { turnajId, typ: fazeNazvy[i], poradi: posledniPoradi + i + 1 },
        });
        vytvoreneFaze[fazeNazvy[i]] = faze;
    }

    const prvniFaze = vytvoreneFaze[fazeNazvy[0]];
    let aktualniKoloZapasy = [];
    for (let i = 0; i < T / 2; i++) {
        const zapas = await prisma.zapasy.create({
            data: {
                fazeId: prvniFaze.id,
                tym1Id: seedList[i].tymId,
                tym2Id: seedList[T - 1 - i].tymId,
            },
        });
        aktualniKoloZapasy.push(zapas);
    }

    for (let kolo = 1; kolo < fazeNazvy.length; kolo++) {
        const faze = vytvoreneFaze[fazeNazvy[kolo]];
        const noveKoloZapasy = [];

        for (let i = 0; i < aktualniKoloZapasy.length / 2; i++) {
            const zapasA = aktualniKoloZapasy[i * 2];
            const zapasB = aktualniKoloZapasy[i * 2 + 1];

            const novyZapas = await prisma.zapasy.create({ data: { fazeId: faze.id } });

            await prisma.zdrojZapasu.create({
                data: { cilovyZapasId: novyZapas.id, zdrojovyZapasId: zapasA.id, strana: 1, typ: "VITEZ" },
            });
            await prisma.zdrojZapasu.create({
                data: { cilovyZapasId: novyZapas.id, zdrojovyZapasId: zapasB.id, strana: 2, typ: "VITEZ" },
            });

            noveKoloZapasy.push(novyZapas);
        }

        if (kolo === fazeNazvy.length - 1 && turnaj.hratOTretiMisto && aktualniKoloZapasy.length === 2) {
            const o3misto = await prisma.turnajFaze.create({
                data: { turnajId, typ: "O_TRETI_MISTO", poradi: faze.poradi },
            });
            const zapasO3 = await prisma.zapasy.create({ data: { fazeId: o3misto.id } });

            await prisma.zdrojZapasu.create({
                data: { cilovyZapasId: zapasO3.id, zdrojovyZapasId: aktualniKoloZapasy[0].id, strana: 1, typ: "PORAZENY" },
            });
            await prisma.zdrojZapasu.create({
                data: { cilovyZapasId: zapasO3.id, zdrojovyZapasId: aktualniKoloZapasy[1].id, strana: 2, typ: "PORAZENY" },
            });
        }

        aktualniKoloZapasy = noveKoloZapasy;
    }

    return { fazeNazvy };
};

export {
    jePocetPlatny,
    jsouVsechnySkupinoveZapasyHotove,
    posunVysledekDoDalsihoKola,
    zjistiPostupujici,
    vygenerujPlayoff,
};
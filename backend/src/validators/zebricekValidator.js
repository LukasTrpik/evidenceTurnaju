import { z } from "zod";

const polozkaZebrickuSchema = z.object({
    trida: z.string().trim().min(1, "Název třídy je povinný.").max(30, "Název třídy může mít nejvýše 30 znaků."),
    vyhry: z.number().int().min(0, "Počet výher nesmí být záporný.").max(1000000, "Počet výher je příliš vysoký."),
});

const normalizujTridu = (trida) => trida.toLocaleUpperCase("cs-CZ").replace(/[\s.-]+/g, "");

export const zebricekTridSchema = z.object({
    rows: z.array(polozkaZebrickuSchema).max(100, "Žebříček může obsahovat nejvýše 100 tříd."),
}).superRefine(({ rows }, context) => {
    const tridy = new Set();

    rows.forEach((row, index) => {
        const normalizovana = normalizujTridu(row.trida);
        if (tridy.has(normalizovana)) {
            context.addIssue({
                code: "custom",
                path: ["rows", index, "trida"],
                message: "Třída se v žebříčku nesmí opakovat.",
            });
        }
        tridy.add(normalizovana);
    });
});

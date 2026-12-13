import { z } from 'zod';

export const vytvoritZadostSchema = z.object({
    zprava: z.string().optional().or(z.literal("")),
});

export const smazatZadostSchema = z.object({
    id: z.string().uuid("Neplatný formát ID.")
});

export const smazatKodSchema = z.object({
    id: z.string().uuid("Neplatný formát ID.")
});

export const smazatNotifikaciSchema = z.object({
    id: z.string().uuid("Neplatný formát ID.")
});

export const zmenitRoliSchema = z.object({
    role: z.enum(["UZIVATEL", "UCITEL", "ADMIN"], {
        errorMap: () => ({ message: "Neplatná uživatelská role." }),
    }),
});

export const uzivatelIdSchema = z.object({
    id: z.string().uuid("Neplatný formát ID uživatele."),
});
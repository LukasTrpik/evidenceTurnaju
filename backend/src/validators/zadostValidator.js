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
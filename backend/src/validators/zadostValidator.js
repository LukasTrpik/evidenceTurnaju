import { z } from 'zod';

export const vytvoritZadostSchema = z.object({
    zprava: z.string().optional().or(z.literal("")),
});
import { ZodError } from 'zod';

export const validateRequest = (schema, target = 'body') => {
    return async (req, res, next) => {
        try {
            if (target === 'params') {
                req.params = await schema.parseAsync(req.params);
            } else {
                req.body = await schema.parseAsync(req.body);
            }
            next();
        } catch (error) {
           
            if (error instanceof ZodError || (error && Array.isArray(error.errors))) {
                const errorsMap = {};
                const errorsList = error.errors || [];

                errorsList.forEach((err) => {
                    const pathKey = err.path ? err.path.join('.') : 'pole';
                    if (!errorsMap[pathKey]) {
                        errorsMap[pathKey] = err.message;
                    }
                });

                const generalMessage = errorsList[0]?.message || "Zkontrolujte prosím zadaná data.";

                return res.status(400).json({
                    status: "error",
                    message: generalMessage,
                    errors: errorsMap, 
                });
            }
            next(error);
        }
    };
};
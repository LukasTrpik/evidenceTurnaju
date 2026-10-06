
export const requireRole = (...roles) =>{
    return(req, res, next) => {
        
        if(!roles.includes(req.uzivatel.role)){
            return res.status(403).json({error: "Nemáte požadovanou roli k přístupu"});
        }
        next();
    }
};


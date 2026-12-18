

export function validatePurchase(req, res, next) {
    const { cropId, quantity } = req.body ?? {};

    // Copy your cropId and quantity checks from buySeeds here.
    if (!cropId || typeof cropId !== "string" || !cropId.trim()) {
      return res.status(400).json({ error: "cropId must be a non-empty string" });
    }
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ error: " Quantity must be a positive number" });
    }

    next();
}


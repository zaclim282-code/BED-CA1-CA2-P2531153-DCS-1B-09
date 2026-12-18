

export function errorHandler(error, req, res, next) {
    // Handle invalid JSON with a 400 response.
    // Log unexpected errors and send a generic 500 response.

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Invalid JSON body' });
    }

    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
}
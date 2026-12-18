export function validateUser(req, res, next) {

        // Validate username
         const { username, password } = req.body

        // Validate username
        if (!username || typeof username !== "string") {
            return res.status(400).json({
                error: "Invalid username"
            });
        }

        // Validate password
        if (!password || typeof password !== "string") {
            return res.status(400).json({
                error: "Invalid password"
            });
        }

        const cleanedUsername = username.trim();

        // Reject whitespace-only values
        if (!cleanedUsername || !password.trim()) {
            return res.status(400).json({
                error: "Username and password cannot be empty"
            });
        }

        next();
}
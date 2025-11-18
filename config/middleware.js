const jwt = require("jsonwebtoken");

const requireSignIn = async (req, res, next) => {
	try {
		if (!req.headers.authorization) {
			return res
				.status(401)
				.json({ message: "Authorization header is missing" });
		}

		const token = (req.headers.authorization).split(" ")[1];
        console.log(token);
        
		const decode = jwt.verify(token, process.env.JWT_SECRET);
		req.user = decode;
		next();
	} catch (error) {
		console.log("Error from requireSignIn:", error);
		return res.status(401).json({ message: "Invalid or expired token" });
	}
};



module.exports = { requireSignIn };
import jwt from "jsonwebtoken";

const getValidatedSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET is missing or too short");
  }

  return secret;
};

export const generateToken = (userId) => {
  const secret = getValidatedSecret();

  return jwt.sign(
    {},
    secret,
    {
      subject: userId.toString(),
      expiresIn: process.env.JWT_EXPIRES_IN || "1h",
      algorithm: "HS256",
      issuer: "verifylog",
      audience: "verifylog-api"
    }
  );
};

export const verifyToken = (token) => {
  const secret = getValidatedSecret();

  return jwt.verify(
    token,
    secret,
    {
      algorithms: ["HS256"],
      issuer: "verifylog",
      audience: "verifylog-api"
    }
  );
};

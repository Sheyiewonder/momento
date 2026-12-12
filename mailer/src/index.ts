import express from "express";
import dotenv from "dotenv";
import { sendEmail } from "./mailer";

dotenv.config();

const app = express();

app.use(express.json());

app.use((req, res, next) => {
  if (
    req.headers["x-mailer-api-key"] !==
    process.env.MAILER_API_KEY
  ) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  next();
});

app.get("/health", (_req, res) => {
  res.json({
    status: "healthy",
    provider: "Brevo API",
  });
});

app.post("/send", async (req, res) => {
  try {
    const { to, subject, html } = req.body;

    if (!to || !subject || !html) {
      return res.status(400).json({
        message: "Missing required fields",
      });
    }

    const result = await sendEmail({
      to,
      subject,
      html,
    });

    res.json({
      message: "Email sent successfully",
      ...result,
    });
  } catch (error) {
    console.error("Brevo delivery error:", error);

    res.status(500).json({
      message: "Email delivery failed",
    });
  }
});

app.listen(process.env.PORT || 5000, () => {
  console.log("Momento Mailer running");
});
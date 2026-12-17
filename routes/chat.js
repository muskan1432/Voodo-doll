const express = require("express");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();

const SYSTEM_PROMPT = `You are the HR assistant inside Voodo, an HR management web app.
Employees can view their dashboard and profile, upload a profile picture, check in and check out, apply for leave and track its status, and view payroll.
Admins can manage employees and admin accounts, view attendance, approve or reject leave, and manage payroll.
You cannot see any user's data or perform actions. If asked, tell them which section to open.
Answer briefly in plain text, without markdown.`;

router.post("/", requireLogin, async (req, res) => {
  const message = String(req.body.message || "").trim();

  if (!message || message.length > 500) {
    return res.status(400).json({ reply: "Please type a question under 500 characters." });
  }

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        reasoning_effort: "low",
        max_completion_tokens: 1000,
        messages: [
          { role: "system", content: `${SYSTEM_PROMPT}\nThe user's role is ${req.session.user.role}.` },
          { role: "user", content: message },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || response.status);
    }

    res.json({ reply: data.choices[0].message.content });
  } catch (err) {
    console.error("Chatbot error:", err.message);
    res.status(500).json({ reply: "The assistant is unavailable right now. Please try again." });
  }
});

module.exports = router;
import express from "express";
import compile from "./compiler.js";

const app = express();

app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "C++ Compiler API is running",
  });
});

app.post("/compile", async (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({
      success: false,
      error: "No code provided",
    });
  }

  const result = await compile(code);

  res.json(result);
});

const PORT = process.env.PORT || 10000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});

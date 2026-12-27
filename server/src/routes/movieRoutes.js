import express from "express";

const router = express.Router();

router.get("/hello", (req, res) => {
  res.json({ httpMethod: "hello w bs" });
});

router.post("/hello", (req, res) => {
  res.json({ httpMethod: "post" });
});

export default router;

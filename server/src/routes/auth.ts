import { Router } from "express";
import crypto from "node:crypto";
import { supabase } from "../lib/supabase.js";
import { sha256, newToken } from "../lib/crypto.js";
import { requireAuth } from "../middleware/requireAuth.js";

const safeEqual = (a: string, b: string) =>
  crypto.timingSafeEqual(
    crypto.createHash("sha256").update(a).digest(),
    crypto.createHash("sha256").update(b).digest(),
  );

const router = Router();
const SESSION_MS = 2 * 60 * 60 * 1000;

router.post("/login", async (req, res) => {
  const { studentNumber, password } = req.body ?? {};
  if (!/^\d{9}$/.test(studentNumber) || typeof password !== "string") {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const { data: row } = await supabase
    .from("roster")
    .select("section, claim_code")
    .eq("student_number", studentNumber)
    .maybeSingle();

  if (
    !row ||
    row.section !== process.env.SECTION ||
    !safeEqual(row.claim_code, password.trim().toUpperCase())
  ) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  let { data: user } = await supabase
    .from("users")
    .select("id, username")
    .eq("student_number", studentNumber)
    .maybeSingle();

  if (!user) {
    const { error: insertError } = await supabase
      .from("users")
      .insert({ student_number: studentNumber, username: studentNumber });
    if (insertError) console.error("user insert failed:", insertError);
    ({ data: user } = await supabase
      .from("users")
      .select("id, username")
      .eq("student_number", studentNumber)
      .maybeSingle());
  }
  if (!user) return res.status(500).json({ error: "Server error" });

  const token = newToken();
  const { error: sessionError } = await supabase.from("sessions").insert({
    token_hash: sha256(token),
    user_id: user.id,
    expires_at: new Date(Date.now() + SESSION_MS).toISOString(),
  });
  if (sessionError) {
    console.error("session insert failed:", sessionError);
    return res.status(500).json({ error: "Server error" });
  }
  console.log("LOGIN SUCCESS");

  res.cookie("session", token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: SESSION_MS,
  });
  console.log("SETTING COOKIE");
  res.json({ user: { username: user.username } });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: { username: (req as any).username } });
});

router.post("/logout", requireAuth, async (req, res) => {
  await supabase
    .from("sessions")
    .delete()
    .eq("token_hash", sha256(req.cookies.session));
  res.clearCookie('session', {
  httpOnly: true,
  secure: true,
  sameSite: 'none',
  path: '/',
});
  res.sendStatus(204);
});

export default router;

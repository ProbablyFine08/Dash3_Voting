import { Router, type Response } from "express";
import crypto from "node:crypto";
import { supabase } from "../lib/supabase.js";
import { sha256, newToken } from "../lib/crypto.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();
const SESSION_MS = 2 * 60 * 60 * 1000;

if (!process.env.SECTION) {
  console.warn("SECTION is not set: every login will be rejected");
}

const safeEqual = (a: string, b: string) =>
  crypto.timingSafeEqual(
    crypto.createHash("sha256").update(a).digest(),
    crypto.createHash("sha256").update(b).digest(),
  );

// Cookie settings, shared by login and logout so they always match.
// "lax" is right when the browser calls /api through the Vercel rewrite.
// Set COOKIE_SAMESITE=none in Railway only if your frontend calls the Railway URL directly.
const sameSite = (process.env.COOKIE_SAMESITE as "lax" | "strict" | "none" | undefined) ?? "lax";
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" || sameSite === "none",
  sameSite,
  path: "/",
} as const;

// The student only ever sees a generic error. The real reason goes to the server log
// (never the code or the student number).
const reject = (res: Response, reason: string, extra?: unknown) => {
  console.warn("login rejected:", reason, extra ?? "");
  return res.status(401).json({ error: "Invalid credentials" });
};

router.post("/login", async (req, res) => {
  try {
    const { studentNumber, password } = req.body ?? {};
    if (
      typeof studentNumber !== "string" ||
      !/^\d{9}$/.test(studentNumber.trim()) ||
      typeof password !== "string"
    ) {
      return reject(res, "bad input");
    }
    const sn = studentNumber.trim();

    // 1. Roster check
    const { data: row, error: rosterError } = await supabase
      .from("roster")
      .select("section, claim_code")
      .eq("student_number", sn)
      .maybeSingle();

    if (rosterError) {
      console.error("roster query failed:", rosterError);
      return res.status(500).json({ error: "Server error" });
    }
    if (!row) return reject(res, "student number not in roster");

    console.log('login debug', {
  found: !!row,
  sectionDb: JSON.stringify(row?.section),
  sectionEnv: JSON.stringify(process.env.SECTION),
  sectionMatch: row?.section === process.env.SECTION,
  codeMatch: row ? safeEqual(row.claim_code, password.trim().toUpperCase()) : null,
});

    const expectedSection = (process.env.SECTION ?? "").trim();
    if ((row.section ?? "").trim() !== expectedSection) {
      return reject(res, "section mismatch", {
        inDatabase: JSON.stringify(row.section),
        inEnv: JSON.stringify(process.env.SECTION),
      });
    }

    const typed = password.trim().toUpperCase();
    const stored = String(row.claim_code ?? "").trim().toUpperCase();
    if (!safeEqual(stored, typed)) return reject(res, "wrong code");

    // 2. Find the user row, or create it on first login
    let { data: user } = await supabase
      .from("users")
      .select("id, username")
      .eq("student_number", sn)
      .maybeSingle();

    if (!user) {
      const { error: insertError } = await supabase
        .from("users")
        .insert({ student_number: sn, username: sn });
      if (insertError) console.error("user insert failed:", insertError);

      ({ data: user } = await supabase
        .from("users")
        .select("id, username")
        .eq("student_number", sn)
        .maybeSingle());
    }
    if (!user) return res.status(500).json({ error: "Server error" });

    // 3. Start the session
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

    res.cookie("session", token, { ...cookieOptions, maxAge: SESSION_MS });
    res.json({ user: { username: user.username } });
  } catch (err) {
    console.error("login crashed:", err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: { username: (req as any).username } });
});

router.post("/logout", requireAuth, async (req, res) => {
  try {
    await supabase
      .from("sessions")
      .delete()
      .eq("token_hash", sha256(req.cookies.session));
  } catch (err) {
    console.error("logout cleanup failed:", err);
  }
  res.clearCookie("session", cookieOptions);
  res.sendStatus(204);
});

export default router;
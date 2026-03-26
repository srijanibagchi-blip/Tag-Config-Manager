import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { ilike, or, eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/users/search", async (req, res) => {
  const { q, region } = req.query as Record<string, string>;

  if (!q || q.trim().length < 1) {
    res.json({ users: [] });
    return;
  }

  let query = db.select().from(usersTable).where(
    or(
      ilike(usersTable.name, `%${q}%`),
      ilike(usersTable.userId, `%${q}%`),
      ilike(usersTable.mobile || "", `%${q}%`)
    )
  );

  if (region) {
    query = query.where(eq(usersTable.region, region)) as typeof query;
  }

  const users = await query.limit(20);
  res.json({
    users: users.map((u) => ({
      userId: u.userId,
      name: u.name,
      mobile: u.mobile,
      region: u.region,
    })),
  });
});

export default router;

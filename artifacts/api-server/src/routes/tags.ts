import { Router, type IRouter } from "express";
import { db, tagsTable, tagUsersTable, usersTable } from "@workspace/db";
import { eq, ilike, and, or, sql } from "drizzle-orm";

const router: IRouter = Router();

const VALID_REGIONS = ["North", "South", "East", "West", "Central"];

router.get("/tags", async (req, res) => {
  const { search, status, region, page = "1", limit = "10" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
  const offset = (pageNum - 1) * limitNum;

  const conditions: ReturnType<typeof eq>[] = [];
  if (search) {
    conditions.push(
      or(
        ilike(tagsTable.tagName, `%${search}%`),
        ilike(tagsTable.tagIdentifier, `%${search}%`)
      )!
    );
  }
  if (status) {
    conditions.push(eq(tagsTable.status, status));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  let query = db.select().from(tagsTable);
  let countQuery = db.select({ count: sql<number>`count(*)` }).from(tagsTable);

  if (whereClause) {
    query = query.where(whereClause) as typeof query;
    countQuery = countQuery.where(whereClause) as typeof countQuery;
  }

  const [tags, countResult] = await Promise.all([
    query.limit(limitNum).offset(offset),
    countQuery,
  ]);

  let filteredTags = tags;
  if (region) {
    filteredTags = tags.filter((t) => {
      const configs = (t.regionConfigs as Array<{ region: string }>) || [];
      return configs.some((c) => c.region === region || region === "All");
    });
  }

  const formattedTags = filteredTags.map((t) => ({
    id: t.id,
    tagName: t.tagName,
    tagIdentifier: t.tagIdentifier,
    description: t.description,
    regionConfigs: t.regionConfigs,
    usersCount: t.usersCount,
    status: t.status,
    rejectionComment: t.rejectionComment,
    createdBy: t.createdBy,
    updatedBy: t.updatedBy,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  }));

  res.json({
    tags: formattedTags,
    total: Number(countResult[0]?.count || 0),
    page: pageNum,
    limit: limitNum,
  });
});

router.post("/tags", async (req, res) => {
  const { tagName, tagIdentifier, description, defaultConfig, regionConfigs, submitForApproval } = req.body;

  if (!tagName || !tagIdentifier) {
    res.status(400).json({ error: "validation_error", message: "tagName and tagIdentifier are required" });
    return;
  }

  const existing = await db.select().from(tagsTable).where(eq(tagsTable.tagIdentifier, tagIdentifier)).limit(1);
  if (existing.length > 0) {
    res.status(400).json({ error: "duplicate_identifier", message: "Tag identifier already exists" });
    return;
  }

  const status = submitForApproval ? "PENDING_APPROVAL" : "DRAFT";

  const [tag] = await db.insert(tagsTable).values({
    tagName,
    tagIdentifier,
    description,
    defaultConfig: defaultConfig || null,
    regionConfigs: regionConfigs || [],
    status,
    usersCount: 0,
  }).returning();

  res.status(201).json(formatTag(tag));
});

router.get("/tags/:tagId", async (req, res) => {
  const id = parseInt(req.params.tagId);
  const [tag] = await db.select().from(tagsTable).where(eq(tagsTable.id, id)).limit(1);
  if (!tag) {
    res.status(404).json({ error: "not_found", message: "Tag not found" });
    return;
  }
  res.json(formatTag(tag));
});

router.put("/tags/:tagId", async (req, res) => {
  const id = parseInt(req.params.tagId);
  const { tagName, tagIdentifier, description, defaultConfig, regionConfigs, submitForApproval } = req.body;

  const [existing] = await db.select().from(tagsTable).where(eq(tagsTable.id, id)).limit(1);
  if (!existing) {
    res.status(404).json({ error: "not_found", message: "Tag not found" });
    return;
  }

  if (tagIdentifier && tagIdentifier !== existing.tagIdentifier) {
    const dup = await db.select().from(tagsTable).where(eq(tagsTable.tagIdentifier, tagIdentifier)).limit(1);
    if (dup.length > 0) {
      res.status(400).json({ error: "duplicate_identifier", message: "Tag identifier already exists" });
      return;
    }
  }

  const status = submitForApproval ? "PENDING_APPROVAL" : (existing.status === "REJECTED" ? "DRAFT" : existing.status);

  const updates: Record<string, unknown> = {
    updatedAt: new Date(),
    updatedBy: "maker@example.com",
    status,
  };
  if (tagName !== undefined) updates.tagName = tagName;
  if (tagIdentifier !== undefined) updates.tagIdentifier = tagIdentifier;
  if (description !== undefined) updates.description = description;
  if (defaultConfig !== undefined) updates.defaultConfig = defaultConfig;
  if (regionConfigs !== undefined) updates.regionConfigs = regionConfigs;

  const [updated] = await db.update(tagsTable).set(updates).where(eq(tagsTable.id, id)).returning();
  res.json(formatTag(updated));
});

router.delete("/tags/:tagId", async (req, res) => {
  const id = parseInt(req.params.tagId);
  await db.delete(tagsTable).where(eq(tagsTable.id, id));
  res.json({ success: true, message: "Tag deleted" });
});

router.post("/tags/:tagId/approve", async (req, res) => {
  const id = parseInt(req.params.tagId);
  const [tag] = await db.update(tagsTable).set({
    status: "APPROVED",
    updatedAt: new Date(),
    updatedBy: "checker@example.com",
    rejectionComment: null,
  }).where(eq(tagsTable.id, id)).returning();
  if (!tag) {
    res.status(404).json({ error: "not_found", message: "Tag not found" });
    return;
  }
  res.json(formatTag(tag));
});

router.post("/tags/:tagId/reject", async (req, res) => {
  const id = parseInt(req.params.tagId);
  const { comment } = req.body;
  if (!comment) {
    res.status(400).json({ error: "validation_error", message: "Rejection comment is required" });
    return;
  }
  const [tag] = await db.update(tagsTable).set({
    status: "REJECTED",
    rejectionComment: comment,
    updatedAt: new Date(),
    updatedBy: "checker@example.com",
  }).where(eq(tagsTable.id, id)).returning();
  if (!tag) {
    res.status(404).json({ error: "not_found", message: "Tag not found" });
    return;
  }
  res.json(formatTag(tag));
});

router.get("/tags/:tagId/users", async (req, res) => {
  const tagId = parseInt(req.params.tagId);
  const { page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, parseInt(limit));
  const offset = (pageNum - 1) * limitNum;

  const [users, countResult] = await Promise.all([
    db.select().from(tagUsersTable).where(eq(tagUsersTable.tagId, tagId)).limit(limitNum).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(tagUsersTable).where(eq(tagUsersTable.tagId, tagId)),
  ]);

  res.json({
    users: users.map((u) => ({
      id: u.id,
      userId: u.userId,
      name: u.name,
      mobile: u.mobile,
      region: u.region,
      status: u.status,
      addedAt: u.addedAt,
      addedBy: u.addedBy,
    })),
    total: Number(countResult[0]?.count || 0),
    page: pageNum,
    limit: limitNum,
  });
});

router.post("/tags/:tagId/users", async (req, res) => {
  const tagId = parseInt(req.params.tagId);
  const { userIds, region } = req.body as { userIds: string[]; region: string };

  if (!userIds || userIds.length === 0 || !region) {
    res.status(400).json({ error: "validation_error", message: "userIds and region are required" });
    return;
  }

  const existingUsers = await db.select().from(tagUsersTable)
    .where(and(eq(tagUsersTable.tagId, tagId)));
  const existingUserIds = new Set(existingUsers.map((u) => u.userId));

  const newUsers = userIds.filter((uid) => !existingUserIds.has(uid));

  const usersData = await db.select().from(usersTable);
  const userMap = new Map(usersData.map((u) => [u.userId, u]));

  const toInsert = newUsers.map((uid) => {
    const userData = userMap.get(uid);
    return {
      tagId,
      userId: uid,
      name: userData?.name || `User ${uid}`,
      mobile: userData?.mobile || undefined,
      region,
      status: "ACTIVE",
    };
  });

  if (toInsert.length > 0) {
    await db.insert(tagUsersTable).values(toInsert);
  }

  const count = await db.select({ count: sql<number>`count(*)` }).from(tagUsersTable).where(eq(tagUsersTable.tagId, tagId));
  await db.update(tagsTable).set({ usersCount: Number(count[0].count), updatedAt: new Date() }).where(eq(tagsTable.id, tagId));

  res.json({ success: true, message: `${toInsert.length} users added` });
});

router.post("/tags/:tagId/users/bulk", async (req, res) => {
  const tagId = parseInt(req.params.tagId);
  const { rows } = req.body as { rows: Array<{ userId: string; region: string }> };

  if (!rows || rows.length === 0) {
    res.status(400).json({ error: "validation_error", message: "No rows provided" });
    return;
  }

  const [tag] = await db.select().from(tagsTable).where(eq(tagsTable.id, tagId)).limit(1);
  if (!tag) {
    res.status(404).json({ error: "not_found", message: "Tag not found" });
    return;
  }

  const tagRegions = ((tag.regionConfigs as Array<{ region: string }>) || []).map((r) => r.region);
  const allUsersData = await db.select().from(usersTable);
  const validUserIds = new Set(allUsersData.map((u) => u.userId));

  const existingInTag = await db.select().from(tagUsersTable).where(eq(tagUsersTable.tagId, tagId));
  const existingCombo = new Set(existingInTag.map((u) => `${u.userId}-${u.region}`));

  const errors: Array<{ row: number; userId: string; region: string; reason: string }> = [];
  const validRows: Array<{ userId: string; region: string }> = [];
  const seenCombos = new Set<string>();

  rows.forEach((row, i) => {
    const rowNum = i + 1;
    if (!row.userId || row.userId.trim() === "") {
      errors.push({ row: rowNum, userId: row.userId || "", region: row.region || "", reason: "Missing user_id" });
      return;
    }
    if (!row.region || row.region.trim() === "") {
      errors.push({ row: rowNum, userId: row.userId, region: row.region || "", reason: "Missing region" });
      return;
    }
    if (!VALID_REGIONS.includes(row.region) && row.region !== "All") {
      errors.push({ row: rowNum, userId: row.userId, region: row.region, reason: `Invalid region: ${row.region}` });
      return;
    }
    if (!validUserIds.has(row.userId)) {
      errors.push({ row: rowNum, userId: row.userId, region: row.region, reason: `User ID not found: ${row.userId}` });
      return;
    }
    const combo = `${row.userId}-${row.region}`;
    if (seenCombos.has(combo)) {
      errors.push({ row: rowNum, userId: row.userId, region: row.region, reason: "Duplicate entry in file" });
      return;
    }
    if (existingCombo.has(combo)) {
      errors.push({ row: rowNum, userId: row.userId, region: row.region, reason: "User already assigned to this tag-region" });
      return;
    }
    seenCombos.add(combo);
    validRows.push(row);
  });

  if (validRows.length > 0) {
    const usersData = await db.select().from(usersTable);
    const userMap = new Map(usersData.map((u) => [u.userId, u]));
    await db.insert(tagUsersTable).values(validRows.map((row) => {
      const userData = userMap.get(row.userId);
      return {
        tagId,
        userId: row.userId,
        name: userData?.name || `User ${row.userId}`,
        mobile: userData?.mobile || undefined,
        region: row.region,
        status: "ACTIVE",
      };
    }));
    const count = await db.select({ count: sql<number>`count(*)` }).from(tagUsersTable).where(eq(tagUsersTable.tagId, tagId));
    await db.update(tagsTable).set({ usersCount: Number(count[0].count), updatedAt: new Date() }).where(eq(tagsTable.id, tagId));
  }

  res.json({
    totalRecords: rows.length,
    validRecords: validRows.length,
    failedRecords: errors.length,
    errors,
    confirmed: true,
  });
});

router.post("/tags/:tagId/users/remove", async (req, res) => {
  const tagId = parseInt(req.params.tagId);
  const { userIds } = req.body as { userIds: string[] };

  if (!userIds || userIds.length === 0) {
    res.status(400).json({ error: "validation_error", message: "userIds are required" });
    return;
  }

  for (const userId of userIds) {
    await db.delete(tagUsersTable).where(
      and(eq(tagUsersTable.tagId, tagId), eq(tagUsersTable.userId, userId))
    );
  }

  const count = await db.select({ count: sql<number>`count(*)` }).from(tagUsersTable).where(eq(tagUsersTable.tagId, tagId));
  await db.update(tagsTable).set({ usersCount: Number(count[0].count), updatedAt: new Date() }).where(eq(tagsTable.id, tagId));

  res.json({ success: true, message: `${userIds.length} users removed` });
});

router.get("/pending-approvals", async (_req, res) => {
  const tags = await db.select().from(tagsTable).where(eq(tagsTable.status, "PENDING_APPROVAL"));
  res.json({ tags: tags.map(formatTag), total: tags.length, page: 1, limit: 100 });
});

function formatTag(t: typeof tagsTable.$inferSelect) {
  return {
    id: t.id,
    tagName: t.tagName,
    tagIdentifier: t.tagIdentifier,
    description: t.description,
    defaultConfig: t.defaultConfig,
    regionConfigs: t.regionConfigs,
    usersCount: t.usersCount,
    status: t.status,
    rejectionComment: t.rejectionComment,
    createdBy: t.createdBy,
    updatedBy: t.updatedBy,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}

export default router;

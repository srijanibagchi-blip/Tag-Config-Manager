import { Router, type IRouter } from "express";
import { db, tagsTable, tagUsersTable, usersTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const TASK_TYPES = [
  "recovery", "club", "revisit", "loan", "swipe", "speaker",
  "merchantKyc", "goldLoan", "replaceQr", "interestAccount",
  "speakerReplacement", "diyOnboarding", "retentionRevisit", "speakerReturn",
  "bharatswipeReturn", "bharatpeOneReturn", "documentCollection", "cpv", "beatVisit",
];

function makeTaskConfigs(overrides: Record<string, { visibility?: boolean; assignment?: boolean; capping?: number }> = {}) {
  return TASK_TYPES.map((taskType) => ({
    taskType,
    visibility: overrides[taskType]?.visibility ?? true,
    assignment: overrides[taskType]?.assignment ?? true,
    capping: overrides[taskType]?.capping ?? 50,
  }));
}

const router: IRouter = Router();

router.post("/seed", async (_req, res) => {
  const existingUsers = await db.select({ count: sql<number>`count(*)` }).from(usersTable);
  if (Number(existingUsers[0].count) === 0) {
    const sampleUsers = [
      { userId: "USR001", name: "Ravi Kumar", mobile: "9876543210", region: "North" },
      { userId: "USR002", name: "Priya Sharma", mobile: "9876543211", region: "South" },
      { userId: "USR003", name: "Amit Singh", mobile: "9876543212", region: "East" },
      { userId: "USR004", name: "Sunita Devi", mobile: "9876543213", region: "West" },
      { userId: "USR005", name: "Rajesh Patel", mobile: "9876543214", region: "Central" },
      { userId: "USR006", name: "Meena Joshi", mobile: "9876543215", region: "North" },
      { userId: "USR007", name: "Vikram Reddy", mobile: "9876543216", region: "South" },
      { userId: "USR008", name: "Anita Rao", mobile: "9876543217", region: "East" },
      { userId: "USR009", name: "Mohan Das", mobile: "9876543218", region: "West" },
      { userId: "USR010", name: "Kavita Nair", mobile: "9876543219", region: "Central" },
      { userId: "12345", name: "Suresh Babu", mobile: "9111111111", region: "North" },
      { userId: "67890", name: "Deepa Mehta", mobile: "9222222222", region: "South" },
      { userId: "USR011", name: "Arun Verma", mobile: "9333333333", region: "North" },
      { userId: "USR012", name: "Pooja Gupta", mobile: "9444444444", region: "South" },
      { userId: "USR013", name: "Sunil Mishra", mobile: "9555555555", region: "East" },
      { userId: "USR014", name: "Rekha Pillai", mobile: "9666666666", region: "West" },
      { userId: "USR015", name: "Kiran Shah", mobile: "9777777777", region: "Central" },
    ];
    await db.insert(usersTable).values(sampleUsers);
  }

  const existingTags = await db.select({ count: sql<number>`count(*)` }).from(tagsTable);
  if (Number(existingTags[0].count) === 0) {
    const sampleTags = await db.insert(tagsTable).values([
      {
        tagName: "High Value Merchant",
        tagIdentifier: "HVM",
        description: "Merchants with high transaction value",
        defaultConfig: { tasks: makeTaskConfigs({ recovery: { capping: 60 }, loan: { capping: 50 }, goldLoan: { capping: 30 } }) },
        regionConfigs: [
          {
            region: "North",
            tasks: makeTaskConfigs({ recovery: { capping: 80 }, loan: { capping: 60 }, goldLoan: { capping: 40 }, swipe: { visibility: false, capping: 0 }, speaker: { visibility: false, capping: 0 } }),
          },
          {
            region: "South",
            tasks: makeTaskConfigs({ recovery: { capping: 70 }, loan: { capping: 50 }, goldLoan: { capping: 35 }, speakerReplacement: { visibility: false, capping: 0 } }),
          },
        ],
        status: "APPROVED",
        usersCount: 0,
        createdBy: "maker@example.com",
      },
      {
        tagName: "Premium Delivery",
        tagIdentifier: "PREM_DEL",
        description: "Premium delivery service agents",
        regionConfigs: [
          {
            region: "North",
            tasks: makeTaskConfigs({ beatVisit: { capping: 100 }, documentCollection: { capping: 80 }, cpv: { capping: 60 }, goldLoan: { visibility: false, capping: 0 }, bharatpeOneReturn: { visibility: false, capping: 0 } }),
          },
          {
            region: "East",
            tasks: makeTaskConfigs({ beatVisit: { capping: 90 }, documentCollection: { capping: 70 }, loan: { visibility: false, capping: 0 }, recovery: { visibility: false, capping: 0 } }),
          },
        ],
        status: "PENDING_APPROVAL",
        usersCount: 0,
        createdBy: "maker@example.com",
      },
      {
        tagName: "New Recruit",
        tagIdentifier: "NEW_RCT",
        description: "Newly onboarded field agents — limited task access",
        regionConfigs: [
          {
            region: "West",
            tasks: makeTaskConfigs({ revisit: { capping: 20 }, club: { capping: 15 }, merchantKyc: { capping: 10 }, goldLoan: { visibility: false, capping: 0 }, bharatswipeReturn: { visibility: false, capping: 0 }, speakerReplacement: { visibility: false, capping: 0 }, replaceQr: { visibility: false, capping: 0 } }),
          },
        ],
        status: "DRAFT",
        usersCount: 0,
        createdBy: "maker@example.com",
      },
      {
        tagName: "Weekend Special",
        tagIdentifier: "WKD_SPEC",
        description: "Agents available for weekend tasks",
        regionConfigs: [
          {
            region: "Central",
            tasks: makeTaskConfigs({ swipe: { capping: 30 }, speaker: { capping: 25 }, speakerReturn: { capping: 20 } }),
          },
          {
            region: "South",
            tasks: makeTaskConfigs({ swipe: { capping: 25 }, speaker: { capping: 20 }, speakerReturn: { capping: 15 } }),
          },
        ],
        status: "REJECTED",
        rejectionComment: "Insufficient region coverage. Please add North region.",
        usersCount: 0,
        createdBy: "maker@example.com",
      },
    ]).returning();

    const allUsers = await db.select().from(usersTable);
    if (allUsers.length > 0 && sampleTags.length > 0) {
      await db.insert(tagUsersTable).values([
        { tagId: sampleTags[0].id, userId: allUsers[0].userId, name: allUsers[0].name, mobile: allUsers[0].mobile || undefined, region: "North", status: "ACTIVE" },
        { tagId: sampleTags[0].id, userId: allUsers[1].userId, name: allUsers[1].name, mobile: allUsers[1].mobile || undefined, region: "South", status: "ACTIVE" },
        { tagId: sampleTags[0].id, userId: allUsers[4].userId, name: allUsers[4].name, mobile: allUsers[4].mobile || undefined, region: "North", status: "ACTIVE" },
        { tagId: sampleTags[1].id, userId: allUsers[2].userId, name: allUsers[2].name, mobile: allUsers[2].mobile || undefined, region: "North", status: "ACTIVE" },
        { tagId: sampleTags[1].id, userId: allUsers[5].userId, name: allUsers[5].name, mobile: allUsers[5].mobile || undefined, region: "East", status: "ACTIVE" },
      ]);

      await db.update(tagsTable).set({ usersCount: 3 }).where(sql`id = ${sampleTags[0].id}`);
      await db.update(tagsTable).set({ usersCount: 2 }).where(sql`id = ${sampleTags[1].id}`);
    }
  }

  res.json({ success: true, message: "Seeded successfully" });
});

export default router;

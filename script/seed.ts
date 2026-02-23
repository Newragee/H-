import { db } from "../server/db";
import { users, families, healthMetrics, conversations, messages } from "../shared/schema";
import { eq } from "drizzle-orm";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function seed() {
  console.log("Seeding database...");

  // Check if we already have users
  const existingUsers = await db.select().from(users).limit(1);
  if (existingUsers.length > 0) {
    console.log("Database already seeded");
    process.exit(0);
  }

  // Create Family
  const [family] = await db.insert(families).values({
    name: "Smith Family",
  }).returning();

  // Create Users
  const password = await hashPassword("password123");
  const [headUser] = await db.insert(users).values({
    username: "john_smith",
    password,
    displayName: "John Smith",
    familyId: family.id,
    role: "head",
  }).returning();

  const [memberUser] = await db.insert(users).values({
    username: "jane_smith",
    password,
    displayName: "Jane Smith",
    familyId: family.id,
    role: "member",
  }).returning();

  // Update family head
  await db.update(families).set({ headId: headUser.id }).where(eq(families.id, family.id));

  // Create Health Metrics
  await db.insert(healthMetrics).values([
    {
      userId: headUser.id,
      metricType: "blood_pressure",
      valueJson: { systolic: 120, diastolic: 80 },
    },
    {
      userId: headUser.id,
      metricType: "weight",
      valueJson: { value: 85, unit: "kg" },
    },
    {
      userId: memberUser.id,
      metricType: "pulse",
      valueJson: { value: 72 },
    }
  ]);

  // Create Conversation
  const [conv] = await db.insert(conversations).values({
    userId: headUser.id,
    title: "Health Check-in",
  }).returning();

  await db.insert(messages).values([
    {
      conversationId: conv.id,
      role: "user",
      content: "I've been feeling a bit stressed lately.",
    },
    {
      conversationId: conv.id,
      role: "assistant",
      content: "I'm sorry to hear that. Have you tried taking short walks or practicing mindfulness? Let's track your stress levels this week.",
    }
  ]);

  console.log("Database seeded successfully!");
  process.exit(0);
}

seed().catch(console.error);

import { PrismaClient, Theme, Language, AIProvider } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('[Seed] Starting database seeding...');

  // Create or update mock developer user
  const devUser = await prisma.user.upsert({
    where: { email: 'developer@evident.local' },
    update: {},
    create: {
      email: 'developer@evident.local',
      displayName: 'Developer',
      avatarUrl: 'https://api.dicebear.com/7.x/adventurer/svg?seed=developer',
    },
  });

  console.log(`[Seed] Developer user upserted: ${devUser.email} (ID: ${devUser.id})`);

  // Create or update settings for developer
  await prisma.userSettings.upsert({
    where: { userId: devUser.id },
    update: {},
    create: {
      userId: devUser.id,
      language: Language.EN,
      theme: Theme.SYSTEM,
      defaultAIProvider: AIProvider.OPENAI,
      notificationsEnabled: true,
      timeZone: 'Asia/Kolkata', // default dev timezone
    },
  });

  console.log('[Seed] User settings upserted for developer.');

  // Create or update privacy profile for developer
  await prisma.privacyProfile.upsert({
    where: { userId: devUser.id },
    update: {},
    create: {
      userId: devUser.id,
      saveRecordings: false,
      saveTranscripts: true,
      analyticsConsent: false,
      retentionDays: 30,
    },
  });

  console.log('[Seed] Privacy profile upserted for developer.');
  console.log('[Seed] Database seeding completed successfully. 🎉');
}

main()
  .catch((e) => {
    console.error('[Seed] Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

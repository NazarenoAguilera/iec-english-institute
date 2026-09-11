import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const LEVELS = ["Inicial", "A1", "A2", "B1", "B2", "B2 alto", "C1"];

const TEST_MATRICULAS = ["PROF-0001", "PROF-0002", "PROF-0003"];

async function main() {
  for (const [index, name] of LEVELS.entries()) {
    await prisma.level.upsert({
      where: { name },
      update: {},
      create: { name, order: index },
    });
  }

  await prisma.validMatricula.createMany({
    data: TEST_MATRICULAS.map((code) => ({ code })),
    skipDuplicates: true,
  });

  console.log(`Seed listo: ${LEVELS.length} niveles, ${TEST_MATRICULAS.length} matriculas de prueba.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

import { PrismaClient } from "@prisma/client";
import { MATRICULA_PREFIX, generateMatriculaCode } from "../src/lib/matriculaCode";

const prisma = new PrismaClient();

const LEVELS = ["Inicial", "A1", "A2", "B1", "B2", "B2 alto", "C1"];

const TEST_MATRICULAS = 3;

async function main() {
  for (const [index, name] of LEVELS.entries()) {
    await prisma.level.upsert({
      where: { name },
      update: {},
      create: { name, order: index },
    });
  }

  // Las matriculas se crean solo si no hay ninguna, para poder repetir el seed sin acumularlas.
  // Son aleatorias a proposito: un codigo fijo y conocido seria una puerta abierta si este seed
  // llegara a correrse sobre una base real.
  const existing = await prisma.validMatricula.count();
  let created: string[] = [];
  if (existing === 0) {
    created = Array.from({ length: TEST_MATRICULAS }, () => generateMatriculaCode(MATRICULA_PREFIX.TEACHER));
    await prisma.validMatricula.createMany({ data: created.map((code) => ({ code })) });
  }

  console.log(`Seed listo: ${LEVELS.length} niveles.`);
  if (created.length > 0) {
    console.log(`Matriculas de prueba (anotalas, se muestran una sola vez): ${created.join(", ")}`);
  } else {
    console.log(`Matriculas: ya habia ${existing}, no se crearon nuevas (se ven en Administracion > Matriculas).`);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

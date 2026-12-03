const prisma = require('../db');
const { assertEditable, ACTIVE_MESSAGE } = require('./workshopGuard');
const { ToolError } = require('./toolError');

async function resetDb() {
  await prisma.step.deleteMany();
  await prisma.section.deleteMany();
  await prisma.docPage.deleteMany();
  await prisma.workshop.deleteMany();
}

async function makeWorkshop(isActive) {
  const workshop = await prisma.workshop.create({ data: { title: 'W', description: 'd', isActive } });
  const section = await prisma.section.create({ data: { workshopId: workshop.id, order: 1, title: 'S' } });
  const step = await prisma.step.create({ data: { workshopId: workshop.id, sectionId: section.id, order: 1, title: 'T', content: '' } });
  const doc = await prisma.docPage.create({ data: { workshopId: workshop.id, order: 1, title: 'D', content: '' } });
  return { workshopId: workshop.id, sectionId: section.id, stepId: step.id, docId: doc.id };
}

describe('assertEditable', () => {
  let inactive, active;

  beforeEach(async () => {
    await resetDb();
    inactive = await makeWorkshop(false);
    active = await makeWorkshop(true);
  });

  afterAll(async () => {
    await resetDb();
    await prisma.$disconnect();
  });

  it.each(['workshopId', 'sectionId', 'stepId', 'docId'])('refuses %s of an active workshop', async (key) => {
    await expect(assertEditable(prisma, { [key]: active[key] })).rejects.toThrow(ACTIVE_MESSAGE);
  });

  it.each(['workshopId', 'sectionId', 'stepId', 'docId'])('returns the workshop id for %s of an inactive workshop', async (key) => {
    await expect(assertEditable(prisma, { [key]: inactive[key] })).resolves.toBe(inactive.workshopId);
  });

  it('reports a missing step', async () => {
    const error = await assertEditable(prisma, { stepId: 999999 }).catch((e) => e);
    expect(error).toBeInstanceOf(ToolError);
    expect(error.message).toBe('Step not found.');
  });
});

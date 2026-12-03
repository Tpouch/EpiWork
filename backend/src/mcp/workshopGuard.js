const { ToolError } = require('./toolError');

const ACTIVE_MESSAGE = 'Ce workshop est en cours : les modifications seront possibles après la session.';

async function findWorkshopId(prisma, { workshopId, sectionId, stepId, docId }) {
  if (workshopId !== undefined) {
    const workshop = await prisma.workshop.findUnique({ where: { id: workshopId }, select: { id: true } });
    return { id: workshop?.id, thing: 'Workshop' };
  }
  if (sectionId !== undefined) {
    const section = await prisma.section.findUnique({ where: { id: sectionId }, select: { workshopId: true } });
    return { id: section?.workshopId, thing: 'Section' };
  }
  if (stepId !== undefined) {
    const step = await prisma.step.findUnique({ where: { id: stepId }, select: { workshopId: true } });
    return { id: step?.workshopId, thing: 'Step' };
  }
  const doc = await prisma.docPage.findUnique({ where: { id: docId }, select: { workshopId: true } });
  return { id: doc?.workshopId, thing: 'Doc page' };
}

// Returns the id of the workshop owning the target, or throws if it is missing or live.
async function assertEditable(prisma, target) {
  const { id, thing } = await findWorkshopId(prisma, target);
  if (id === undefined) throw new ToolError(`${thing} not found.`);
  const workshop = await prisma.workshop.findUnique({ where: { id }, select: { isActive: true } });
  if (workshop.isActive) throw new ToolError(ACTIVE_MESSAGE);
  return id;
}

module.exports = { assertEditable, ACTIVE_MESSAGE };

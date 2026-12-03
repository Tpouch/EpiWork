const prisma = require('../../db');
const { ToolError } = require('../toolError');
const { ACTIVE_MESSAGE } = require('../workshopGuard');
const workshopTools = require('./workshopTools');
const contentTools = require('./contentTools');
const docTools = require('./docTools');
const { registerTools } = require('./index');

const ALL_TOOLS = [...workshopTools, ...contentTools, ...docTools];

function tool(name) {
  return ALL_TOOLS.find((t) => t.name === name);
}

function run(name, args = {}) {
  return tool(name).handler(prisma, args);
}

async function resetDb() {
  await prisma.stepProgress.deleteMany();
  await prisma.step.deleteMany();
  await prisma.section.deleteMany();
  await prisma.docPage.deleteMany();
  await prisma.workshop.deleteMany();
}

describe('MCP workshop tools', () => {
  let workshop;

  beforeEach(async () => {
    await resetDb();
    workshop = await run('create_workshop', { title: 'Git' });
  });

  afterAll(async () => {
    await resetDb();
    await prisma.$disconnect();
  });

  it('exposes the 13 tools', () => {
    expect(ALL_TOOLS.map((t) => t.name).sort()).toEqual([
      'add_doc_page', 'add_section', 'add_step', 'create_workshop', 'delete_doc_page', 'delete_section',
      'delete_step', 'get_workshop', 'list_workshops', 'rename_section', 'update_doc_page', 'update_step',
      'update_workshop',
    ]);
  });

  it('creates a workshop then a section with its first step filled', async () => {
    await run('add_section', { workshopId: workshop.id, title: 'Intro', firstStepTitle: 'Init', firstStepContent: '# Hi' });
    const full = await run('get_workshop', { workshopId: workshop.id });
    expect(full.sections).toHaveLength(1);
    expect(full.steps).toHaveLength(1);
    expect(full.steps[0]).toMatchObject({ title: 'Init', content: '# Hi', order: 1 });
  });

  it('keeps step order 1..n after add and delete', async () => {
    const a = await run('add_section', { workshopId: workshop.id, title: 'A' });
    await run('add_section', { workshopId: workshop.id, title: 'B' });
    const extra = await run('add_step', { sectionId: a.id, title: 'Extra' });
    await run('delete_step', { stepId: extra.id });
    const full = await run('get_workshop', { workshopId: workshop.id });
    expect(full.steps.map((s) => s.order)).toEqual([1, 2]);
  });

  it('rejects a qcm with one option', async () => {
    const section = await run('add_section', { workshopId: workshop.id, title: 'A' });
    const stepId = section.steps[0].id;
    const error = await run('update_step', {
      stepId, questionType: 'qcm', questionPrompt: 'Q?', questionOptions: ['x'], questionAnswer: 'x',
    }).catch((e) => e);
    expect(error).toBeInstanceOf(ToolError);
    expect(error.message).toBe('A QCM needs at least two choices.');
  });

  it('rejects an invalid slug', async () => {
    const error = await run('update_workshop', { workshopId: workshop.id, slug: 'Bad Slug' }).catch((e) => e);
    expect(error).toBeInstanceOf(ToolError);
    expect(error.message).toBe('Slug must be lowercase letters, digits and dashes (e.g. git-workshop).');
  });

  it('refuses to edit an active workshop', async () => {
    const section = await run('add_section', { workshopId: workshop.id, title: 'A' });
    const stepId = section.steps[0].id;
    await prisma.workshop.update({ where: { id: workshop.id }, data: { isActive: true } });
    await expect(run('update_step', { stepId, title: 'Changed' })).rejects.toThrow(ACTIVE_MESSAGE);
    const step = await prisma.step.findUnique({ where: { id: stepId } });
    expect(step.title).toBe('New sub step');
  });

  it('renumbers doc pages after a delete', async () => {
    const first = await run('add_doc_page', { workshopId: workshop.id, title: 'One' });
    await run('add_doc_page', { workshopId: workshop.id, title: 'Two' });
    await run('delete_doc_page', { docId: first.id });
    const full = await run('get_workshop', { workshopId: workshop.id });
    expect(full.docPages.map((d) => `${d.order}:${d.title}`)).toEqual(['1:Two']);
  });

  it('registerTools turns a ToolError into an isError result', async () => {
    const registerTool = jest.fn();
    registerTools({ registerTool }, prisma);
    const callback = registerTool.mock.calls.find(([name]) => name === 'get_workshop')[2];
    expect(await callback({ workshopId: 999999 })).toEqual({
      isError: true,
      content: [{ type: 'text', text: 'Workshop not found.' }],
    });
  });

  it('registerTools maps a duplicate slug to a message', async () => {
    const other = await run('create_workshop', { title: 'Other' });
    await run('update_workshop', { workshopId: other.id, slug: 'taken' });
    const registerTool = jest.fn();
    registerTools({ registerTool }, prisma);
    const callback = registerTool.mock.calls.find(([name]) => name === 'update_workshop')[2];
    expect(await callback({ workshopId: workshop.id, slug: 'taken' })).toEqual({
      isError: true,
      content: [{ type: 'text', text: 'Another workshop already uses this slug.' }],
    });
  });

  it('registerTools hides unexpected errors', async () => {
    const registerTool = jest.fn();
    const brokenPrisma = { workshop: { findMany: () => { throw new Error('/secret/path.js boom'); } } };
    registerTools({ registerTool }, brokenPrisma);
    const callback = registerTool.mock.calls.find(([name]) => name === 'list_workshops')[2];
    expect(await callback({})).toEqual({
      isError: true,
      content: [{ type: 'text', text: 'Unexpected error.' }],
    });
  });
});

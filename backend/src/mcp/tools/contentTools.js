const { z } = require('zod');
const { ToolError } = require('../toolError');
const { assertEditable } = require('../workshopGuard');
const { checkFields, CHECK_TYPES } = require('../../workshops/checkFields');
const { createSection, createStepInSection, deleteStep, deleteSection } = require('../../workshops/content');

const id = z.number().int().positive();

function withoutUndefined(object) {
  return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));
}

module.exports = [
  {
    name: 'add_section',
    title: 'Add a section',
    description: 'Add a section at the end of an inactive workshop. It always starts with one step, which can be titled and filled right away (content is Markdown).',
    inputSchema: { workshopId: id, title: z.string(), firstStepTitle: z.string().optional(), firstStepContent: z.string().optional() },
    handler: async (prisma, { workshopId, title, firstStepTitle, firstStepContent }) => {
      await assertEditable(prisma, { workshopId });
      const section = await createSection(prisma, workshopId, title.trim() || 'New step');
      const data = withoutUndefined({ title: firstStepTitle?.trim() || undefined, content: firstStepContent });
      if (Object.keys(data).length === 0) return section;
      const step = await prisma.step.update({ where: { id: section.steps[0].id }, data });
      return { ...section, steps: [step] };
    },
  },
  {
    name: 'rename_section',
    title: 'Rename a section',
    description: 'Change the title of a section of an inactive workshop.',
    inputSchema: { sectionId: id, title: z.string() },
    handler: async (prisma, { sectionId, title }) => {
      await assertEditable(prisma, { sectionId });
      if (!title.trim()) throw new ToolError('Title cannot be empty.');
      return prisma.section.update({ where: { id: sectionId }, data: { title: title.trim() } });
    },
  },
  {
    name: 'delete_section',
    title: 'Delete a section',
    description: 'Delete a section of an inactive workshop together with all its steps.',
    inputSchema: { sectionId: id },
    annotations: { destructiveHint: true },
    handler: async (prisma, { sectionId }) => {
      await assertEditable(prisma, { sectionId });
      await deleteSection(prisma, sectionId);
      return { deleted: true };
    },
  },
  {
    name: 'add_step',
    title: 'Add a step',
    description: 'Add a step at the end of a section of an inactive workshop (content is Markdown).',
    inputSchema: { sectionId: id, title: z.string().optional(), content: z.string().optional() },
    handler: async (prisma, { sectionId, title, content }) => {
      await assertEditable(prisma, { sectionId });
      return createStepInSection(prisma, sectionId, withoutUndefined({ title, content }));
    },
  },
  {
    name: 'update_step',
    title: 'Update a step',
    description:
      'Change the fields of a step of an inactive workshop; only the given fields are written. ' +
      `questionType is one of ${CHECK_TYPES.join(', ')} or null to clear the check. ` +
      '"question" needs questionPrompt. ' +
      '"qcm" needs questionPrompt, at least two questionOptions and a questionAnswer that is one of them. ' +
      '"flag" needs flagExoId made of letters, digits, - or _. ' +
      '"checkpoint" needs nothing.',
    inputSchema: {
      stepId: id,
      title: z.string().optional(),
      content: z.string().optional(),
      hint: z.string().optional(),
      solution: z.string().optional(),
      questionType: z.enum(CHECK_TYPES).nullable().optional(),
      questionPrompt: z.string().optional(),
      questionOptions: z.array(z.string()).optional(),
      questionAnswer: z.string().optional(),
      questionFeedback: z.string().optional(),
      flagExoId: z.string().optional(),
    },
    handler: async (prisma, { stepId, ...fields }) => {
      await assertEditable(prisma, { stepId });
      const { data, error } = checkFields(withoutUndefined(fields));
      if (error) throw new ToolError(error);
      return prisma.step.update({ where: { id: stepId }, data });
    },
  },
  {
    name: 'delete_step',
    title: 'Delete a step',
    description: 'Delete a step of an inactive workshop; the remaining steps are renumbered.',
    inputSchema: { stepId: id },
    annotations: { destructiveHint: true },
    handler: async (prisma, { stepId }) => {
      await assertEditable(prisma, { stepId });
      await deleteStep(prisma, stepId);
      return { deleted: true };
    },
  },
];

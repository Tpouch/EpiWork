const { z } = require('zod');
const { ToolError } = require('../toolError');
const { assertEditable } = require('../workshopGuard');
const { parseSlug } = require('../../workshops/slug');

const id = z.number().int().positive();
const ORDERED = { orderBy: { order: 'asc' } };

function isValidIcon(icon) {
  return typeof icon === 'string' && icon.trim() !== '' && icon.length <= 16;
}

function checkIcon(icon) {
  if (icon !== undefined && !isValidIcon(icon)) throw new ToolError('Icon must be a single emoji.');
}

module.exports = [
  {
    name: 'list_workshops',
    title: 'List workshops',
    description: 'List every workshop with its id, title, slug, icon, whether it is currently running (isActive) and its content counts.',
    inputSchema: {},
    annotations: { readOnlyHint: true },
    handler: (prisma) =>
      prisma.workshop.findMany({
        select: {
          id: true, title: true, slug: true, icon: true, isActive: true,
          _count: { select: { sections: true, steps: true, docPages: true } },
        },
        orderBy: { id: 'asc' },
      }),
  },
  {
    name: 'get_workshop',
    title: 'Get a workshop',
    description: 'Read a workshop with its ordered sections, steps (all fields) and doc pages. Step and doc page content is Markdown.',
    inputSchema: { workshopId: id },
    annotations: { readOnlyHint: true },
    handler: async (prisma, { workshopId }) => {
      const workshop = await prisma.workshop.findUnique({
        where: { id: workshopId },
        include: { sections: ORDERED, steps: ORDERED, docPages: ORDERED },
      });
      if (!workshop) throw new ToolError('Workshop not found.');
      return workshop;
    },
  },
  {
    name: 'create_workshop',
    title: 'Create a workshop',
    description: 'Create an inactive workshop. The icon is a single emoji.',
    inputSchema: { title: z.string(), description: z.string().optional(), icon: z.string().optional() },
    handler: (prisma, { title, description, icon }) => {
      if (!title.trim()) throw new ToolError('Title cannot be empty.');
      checkIcon(icon);
      return prisma.workshop.create({
        data: { title: title.trim(), description: description?.trim() || '', ...(icon ? { icon } : {}) },
      });
    },
  },
  {
    name: 'update_workshop',
    title: 'Update a workshop',
    description: 'Change the title, description, icon or slug of an inactive workshop. The slug is lowercase letters, digits and dashes; null or an empty string clears it.',
    inputSchema: {
      workshopId: id,
      title: z.string().optional(),
      description: z.string().optional(),
      icon: z.string().optional(),
      slug: z.string().nullable().optional(),
    },
    handler: async (prisma, { workshopId, title, description, icon, slug }) => {
      await assertEditable(prisma, { workshopId });
      if (title !== undefined && !title.trim()) throw new ToolError('Title cannot be empty.');
      checkIcon(icon);
      const parsed = slug === undefined ? { slug: undefined } : parseSlug(slug);
      if (parsed.error) throw new ToolError(parsed.error);
      return prisma.workshop.update({ where: { id: workshopId }, data: { title, description, icon, slug: parsed.slug } });
    },
  },
];

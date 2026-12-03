const { z } = require('zod');
const { ToolError } = require('../toolError');
const { assertEditable } = require('../workshopGuard');

const id = z.number().int().positive();

module.exports = [
  {
    name: 'add_doc_page',
    title: 'Add a doc page',
    description: 'Add a documentation page at the end of an inactive workshop (content is Markdown).',
    inputSchema: { workshopId: id, title: z.string().optional(), content: z.string().optional() },
    handler: async (prisma, { workshopId, title, content }) => {
      await assertEditable(prisma, { workshopId });
      const order = (await prisma.docPage.count({ where: { workshopId } })) + 1;
      return prisma.docPage.create({
        data: { workshopId, order, title: String(title ?? '').trim() || 'New page', content: String(content ?? '') },
      });
    },
  },
  {
    name: 'update_doc_page',
    title: 'Update a doc page',
    description: 'Change the title or Markdown content of a doc page of an inactive workshop.',
    inputSchema: { docId: id, title: z.string().optional(), content: z.string().optional() },
    handler: async (prisma, { docId, title, content }) => {
      await assertEditable(prisma, { docId });
      if (title !== undefined && !title.trim()) throw new ToolError('Title cannot be empty.');
      const data = {};
      if (title !== undefined) data.title = title.trim();
      if (content !== undefined) data.content = content;
      return prisma.docPage.update({ where: { id: docId }, data });
    },
  },
  {
    name: 'delete_doc_page',
    title: 'Delete a doc page',
    description: 'Delete a doc page of an inactive workshop; the remaining pages are renumbered.',
    inputSchema: { docId: id },
    annotations: { destructiveHint: true },
    handler: async (prisma, { docId }) => {
      const workshopId = await assertEditable(prisma, { docId });
      await prisma.$transaction(async (tx) => {
        await tx.docPage.delete({ where: { id: docId } });
        const rest = await tx.docPage.findMany({ where: { workshopId }, orderBy: { order: 'asc' } });
        for (const [index, doc] of rest.entries()) {
          await tx.docPage.update({ where: { id: doc.id }, data: { order: index + 1 } });
        }
      });
      return { deleted: true };
    },
  },
];

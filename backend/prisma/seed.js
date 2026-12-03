const prisma = require('../src/db');
const { ensureDefaultAdmin } = require('../src/accounts/accounts');

async function main() {
  await prisma.session.deleteMany();
  await prisma.participation.deleteMany();
  await prisma.stepProgress.deleteMany();
  await prisma.step.deleteMany();
  await prisma.workshop.deleteMany();
  await prisma.user.deleteMany();

  const alice = await prisma.user.create({
    data: { name: 'Alice Martin', email: 'alice.martin@epitech.eu', role: 'student' },
  });
  const bilal = await prisma.user.create({
    data: { name: 'Bilal Haddad', email: 'bilal.haddad@epitech.eu', role: 'student' },
  });
  await prisma.user.create({
    data: { name: 'Chloe Bernard', email: 'chloe.bernard@epitech.eu', role: 'student' },
  });

  const workshop = await prisma.workshop.create({
    data: {
      title: 'Networking Basics',
      description: 'Intro to subnets, routing, and basic diagnostics.',
      steps: {
        create: [
          {
            order: 1,
            title: 'Set up your VM',
            content: 'Boot the provided VM and confirm you can SSH into it.',
          },
          {
            order: 2,
            title: 'Configure a static IP',
            content: 'Assign a static IP to the VM.',
            questionType: 'checkpoint',
            questionPrompt: 'Which subnet did you use and why?',
          },
          {
            order: 3,
            title: 'Trace a route',
            content: 'Run traceroute to 8.8.8.8 and note the hop count.',
          },
        ],
      },
    },
  });

  if ((await ensureDefaultAdmin(prisma, process.env.ADMIN_PASSWORD)) === 'missing-password') {
    console.warn('ADMIN_PASSWORD is not set: the default admin account was not created.');
  }

  console.log('Seeded workshop', workshop.id, 'with students', alice.id, bilal.id);
}

main().finally(() => prisma.$disconnect());

# Skylent Edu

Full-stack education LMS/ERP for institutes and independent certificate learners.

## Local Setup

Start Docker Desktop, then run:

```bash
docker compose up -d postgres redis
```

Backend:

```bash
cd backend-prisma
npm install
copy .env.local.example .env.local
npm run prisma:local -- generate
npm run prisma:local -- migrate dev
npm run prisma:seed
npm run dev
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open:

```text
Frontend: http://localhost:3001
Backend:  http://localhost:5001/api/health
```

## Daily Start

Terminal 1:

```bash
docker compose up -d postgres redis
```

Terminal 2:

```bash
cd backend-prisma
npm run prisma:local -- generate
npm run dev
```

Terminal 3:

```bash
cd frontend
npm run dev
```

Only after schema changes or pulled migrations:

```bash
cd backend-prisma
npm run prisma:local -- migrate dev
```

Only when fresh demo data is needed:

```bash
cd backend-prisma
npm run prisma:seed
```

## Demo Login

```text
admin@demo.skylent.test
teacher@demo.skylent.test
student@demo.skylent.test
satvik@demo.skylent.test
open@demo.skylent.test
parent@demo.skylent.test

Password: Test@12345
```

## Database Workflow

Use Docker Postgres locally:

```bash
cd backend-prisma
npm run prisma:local -- migrate dev --name your_change_name
```

After testing locally, apply committed migrations to Neon production:

```bash
cd backend-prisma
npm run prisma:prod -- migrate deploy
```

Do not run `migrate dev`, `db push`, `migrate reset`, or seed commands on production.

## Sync to Neon

After local work is tested:

```bash
git status
git add .
git commit -m "your message"
git push origin main
```

Apply migrations to Neon:

```bash
cd backend-prisma
npm run build
npm run prisma:prod -- migrate status
npm run prisma:prod -- migrate deploy
```

Do not seed Neon unless you intentionally want demo data there.

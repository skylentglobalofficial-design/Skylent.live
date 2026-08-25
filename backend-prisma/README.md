# SkylentEducation Prisma Backend

Separate Express + Prisma backend for the PostgreSQL schema in `prisma/schema.prisma`.

## Local + Production Database Workflow

Use `.env` for production/Neon values and `.env.local` for fast Docker-local development.
Local runtime and Prisma commands now require Docker Postgres on `localhost`; production runtime and Prisma commands require Neon.

1. Keep Neon in `.env`.

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST-pooler.REGION.aws.neon.tech/DB_NAME?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@HOST.REGION.aws.neon.tech/DB_NAME?sslmode=require"
```

2. Create local Docker env.

```bash
cp .env.local.example .env.local
```

3. Start local services from the repository root.

```bash
docker compose up -d postgres redis
```

4. During development, create migrations against Docker Postgres only.

```bash
npm install
npm run prisma:local -- generate
npm run prisma:local -- migrate dev --name your_change_name
npm run prisma:seed
npm run dev
```

5. When the local work is tested and committed, apply the checked-in migrations to Neon.

```bash
npm run prisma:prod -- migrate deploy
```

Do not run `migrate dev`, `db push`, `migrate reset`, or seed commands against Neon. The `prisma:prod` wrapper blocks those commands.

Useful commands:

```bash
npm run prisma:local -- studio
npm run prisma:local -- migrate status
npm run prisma:prod -- migrate status
```

Reset webinar test data only. This preserves learner accounts, webinars, courses, and other application data. The production command requires the explicit production confirmation flag.

```bash
npm run reset:webinars -- local --confirm
npm run reset:webinars -- prod --confirm-prod
```

Add `--slug webinar-slug` to reset one webinar instead of all webinar registrations.

The existing Mongo backend in `../backend` is untouched.

## Demo Users

After migrations are applied to a real database, run:

```bash
npm run prisma:seed
```

It creates a demo tenant, academic setup, one course offering, and these users:

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@demo.skylent.test | Test@12345 |
| Teacher | teacher@demo.skylent.test | Test@12345 |
| Student | student@demo.skylent.test | Test@12345 |
| Parent | parent@demo.skylent.test | Test@12345 |

For teacher/admin AI quiz creation, set `GROQ_API_KEY` in the backend environment. `GROQ_MODEL` is optional and defaults to `openai/gpt-oss-120b`.

## Scale Notes

- Auth is stateless JWT, so API instances can run behind Vercel/AWS load balancing.
- Set `REDIS_URL` to enable shared rate limits and tenant/domain cache across instances.
- Use a pooled `DATABASE_URL` in production. Direct Postgres connections can exhaust quickly during login spikes.
- Store files in S3-compatible storage and use `/api/storage/presigned-upload` for direct browser uploads.
- `/api/health` is a lightweight liveness check.
- `/api/ready` checks database, Redis, and storage configuration for deployment readiness.

Recommended production shape:

```text
CDN / Frontend
  -> API instances
  -> Redis for cache and rate limits
  -> pooled Postgres
  -> S3-compatible object storage
```

# SkylentEducation Prisma Backend

Separate Express + Prisma backend for the PostgreSQL schema in `prisma/schema.prisma`.

## Setup

```bash
bun install
cp .env.example .env
bun run prisma:generate
bun run prisma:migrate
bun run prisma:seed
bun run dev
```

The existing Mongo backend in `../backend` is untouched.

## Demo Users

After migrations are applied to a real database, run:

```bash
bun run prisma:seed
```

It creates a demo tenant, academic setup, one course offering, and these users:

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@demo.skylent.test | Test@12345 |
| Teacher | teacher@demo.skylent.test | Test@12345 |
| Student | student@demo.skylent.test | Test@12345 |
| Parent | parent@demo.skylent.test | Test@12345 |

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

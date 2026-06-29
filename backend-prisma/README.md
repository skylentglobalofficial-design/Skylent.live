# Edunexus Prisma Backend

Separate Express + Prisma backend for the PostgreSQL schema in `prisma/schema.prisma`.

## Setup

```bash
bun install
cp .env.example .env
bun run prisma:generate
bun run prisma:migrate
bun run dev
```

The existing Mongo backend in `../backend` is untouched.

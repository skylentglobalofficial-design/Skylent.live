import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/api-error.js";

const router = Router();
const idParams = z.object({ id: z.string().uuid() });
const slugParams = z.object({ slug: z.string().trim().min(1).max(140) });
const blogSchema = z.object({
  slug: z.string().trim().min(1).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(1).max(220),
  excerpt: z.string().max(500).nullable().optional(),
  content: z.string().trim().min(1).max(100000),
  coverImageUrl: z.string().max(2000).nullable().optional(),
  status: z.enum(["draft", "published"]).default("draft"),
});

router.get("/public/blogs", async (_req, res, next) => {
  try {
    const data = await prisma.blogPost.findMany({
      where: { status: "published" },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    });
    res.json({ status: "success", data });
  } catch (error) { next(error); }
});

router.get("/public/blogs/:slug", validate({ params: slugParams }), async (req, res, next) => {
  try {
    const post = await prisma.blogPost.findFirst({
      where: { slug: String(req.params.slug), status: "published" },
    });
    if (!post) throw ApiError.notFound("Blog post not found");
    res.json({ status: "success", data: post });
  } catch (error) { next(error); }
});

router.get("/admin/blogs", authenticate, requireRole(UserRole.SUPER_ADMIN), async (_req, res, next) => {
  try {
    const data = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
    res.json({ status: "success", data });
  } catch (error) { next(error); }
});

router.post("/admin/blogs", authenticate, requireRole(UserRole.SUPER_ADMIN), validate({ body: blogSchema }), async (req, res, next) => {
  try {
    const data = await prisma.blogPost.create({
      data: { ...req.body, publishedAt: req.body.status === "published" ? new Date() : null },
    });
    res.status(201).json({ status: "success", data });
  } catch (error) { next(error); }
});

router.patch("/admin/blogs/:id", authenticate, requireRole(UserRole.SUPER_ADMIN), validate({ params: idParams, body: blogSchema.partial() }), async (req, res, next) => {
  try {
    const current = await prisma.blogPost.findUnique({ where: { id: String(req.params.id) } });
    if (!current) throw ApiError.notFound("Blog post not found");
    const nextStatus = req.body.status ?? current.status;
    const data = await prisma.blogPost.update({
      where: { id: current.id },
      data: {
        ...req.body,
        publishedAt: nextStatus === "published" ? current.publishedAt ?? new Date() : null,
      },
    });
    res.json({ status: "success", data });
  } catch (error) { next(error); }
});

router.delete("/admin/blogs/:id", authenticate, requireRole(UserRole.SUPER_ADMIN), validate({ params: idParams }), async (req, res, next) => {
  try {
    await prisma.blogPost.delete({ where: { id: String(req.params.id) } });
    res.json({ status: "success" });
  } catch (error) { next(error); }
});

export default router;

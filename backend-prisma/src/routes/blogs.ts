import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/api-error.js";
import { createPresignedUploadUrl, getStoredAssetObject, isStoredAsset } from "../lib/storage.js";
import { randomUUID } from "node:crypto";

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
const imageUploadSchema = z.object({
  filename: z.string().trim().min(1).max(180),
  contentType: z.enum(["image/png", "image/jpeg", "image/webp"]),
});

function sendImage(
  res: import("express").Response,
  object: Awaited<ReturnType<typeof getStoredAssetObject>>,
  cacheControl: string
) {
  res.setHeader("Content-Type", object.ContentType || "application/octet-stream");
  res.setHeader("Content-Disposition", "inline");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("Cache-Control", cacheControl);
  if (object.ContentLength != null) res.setHeader("Content-Length", String(object.ContentLength));
  if (object.ETag) res.setHeader("ETag", object.ETag);
  if (object.Body && typeof (object.Body as { pipe?: unknown }).pipe === "function") {
    (object.Body as NodeJS.ReadableStream).pipe(res);
    return;
  }
  res.end();
}

function publicPost<T extends { slug: string; coverImageUrl: string | null }>(post: T) {
  return {
    ...post,
    coverImageUrl: isStoredAsset(post.coverImageUrl)
      ? `/public/blogs/${encodeURIComponent(post.slug)}/cover`
      : post.coverImageUrl,
  };
}

router.get("/public/blogs", async (_req, res, next) => {
  try {
    const data = await prisma.blogPost.findMany({
      where: { status: "published" },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    });
    res.json({ status: "success", data: data.map(publicPost) });
  } catch (error) { next(error); }
});

router.get("/public/blogs/:slug", validate({ params: slugParams }), async (req, res, next) => {
  try {
    const post = await prisma.blogPost.findFirst({
      where: { slug: String(req.params.slug), status: "published" },
    });
    if (!post) throw ApiError.notFound("Blog post not found");
    res.json({ status: "success", data: publicPost(post) });
  } catch (error) { next(error); }
});

router.get("/public/blogs/:slug/cover", validate({ params: slugParams }), async (req, res, next) => {
  try {
    const post = await prisma.blogPost.findFirst({
      where: { slug: String(req.params.slug), status: "published" },
      select: { coverImageUrl: true },
    });
    if (!post || !isStoredAsset(post.coverImageUrl)) throw ApiError.notFound("Blog cover not found");
    sendImage(res, await getStoredAssetObject({ key: post.coverImageUrl }), "public, max-age=3600");
  } catch (error) { next(error); }
});

router.get("/admin/blogs", authenticate, requireRole(UserRole.SUPER_ADMIN), async (_req, res, next) => {
  try {
    const data = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
    res.json({ status: "success", data });
  } catch (error) { next(error); }
});

router.get("/admin/blogs/:id", authenticate, requireRole(UserRole.SUPER_ADMIN), validate({ params: idParams }), async (req, res, next) => {
  try {
    const post = await prisma.blogPost.findUnique({ where: { id: String(req.params.id) } });
    if (!post) throw ApiError.notFound("Blog post not found");
    res.json({ status: "success", data: post });
  } catch (error) { next(error); }
});

router.get("/admin/blogs/:id/cover", authenticate, requireRole(UserRole.SUPER_ADMIN), validate({ params: idParams }), async (req, res, next) => {
  try {
    const post = await prisma.blogPost.findUnique({
      where: { id: String(req.params.id) },
      select: { coverImageUrl: true },
    });
    if (!post || !isStoredAsset(post.coverImageUrl)) throw ApiError.notFound("Blog cover not found");
    sendImage(res, await getStoredAssetObject({ key: post.coverImageUrl }), "private, no-store");
  } catch (error) { next(error); }
});

router.post("/admin/blogs/assets/presign", authenticate, requireRole(UserRole.SUPER_ADMIN), validate({ body: imageUploadSchema }), async (req, res, next) => {
  try {
    const safeFilename = String(req.body.filename)
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(-120);
    const result = await createPresignedUploadUrl({
      key: `blog-assets/${randomUUID()}-${safeFilename || "cover"}`,
      contentType: req.body.contentType,
    });
    res.json({
      status: "success",
      data: { ...result, storageKey: `r2://${result.key}` },
    });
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

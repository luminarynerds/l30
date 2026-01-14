import { MetadataRoute } from "next";
import { db } from "@/db";
import { courses, learningPaths } from "@/db/schema";
import { eq } from "drizzle-orm";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://liblearn.example.com";

  let publishedCourses: { slug: string; updatedAt: Date | null }[] = [];
  let publishedPaths: { id: string; updatedAt: Date | null }[] = [];

  try {
    publishedCourses = await db
      .select({ slug: courses.slug, updatedAt: courses.updatedAt })
      .from(courses)
      .where(eq(courses.isPublished, true));

    publishedPaths = await db
      .select({ id: learningPaths.id, updatedAt: learningPaths.updatedAt })
      .from(learningPaths)
      .where(eq(learningPaths.isPublished, true));
  } catch (error) {
    console.warn("[sitemap] Falling back to static routes", error);
  }

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/courses`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/learning-paths`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  const coursePages: MetadataRoute.Sitemap = publishedCourses.map((course) => ({
    url: `${baseUrl}/courses/${course.slug}`,
    lastModified: course.updatedAt || new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const pathPages: MetadataRoute.Sitemap = publishedPaths.map((path) => ({
    url: `${baseUrl}/learning-paths/${path.id}`,
    lastModified: path.updatedAt || new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [...staticPages, ...coursePages, ...pathPages];
}

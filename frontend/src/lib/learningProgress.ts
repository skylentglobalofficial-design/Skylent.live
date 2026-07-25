import type { DBCourse } from "@/hooks/useCourses";

export type LessonPointer = {
  moduleIndex: number;
  lessonIndex: number;
  moduleTitle: string;
  lessonTitle: string;
  lessonId: string;
};

export function getNextIncompleteLesson(
  course: Pick<DBCourse, "modules">,
  completedLessons: string[] = [],
): LessonPointer | null {
  const completed = new Set(completedLessons.filter((key) => key.startsWith("lesson:")));

  for (let moduleIndex = 0; moduleIndex < course.modules.length; moduleIndex += 1) {
    const module = course.modules[moduleIndex];
    for (let lessonIndex = 0; lessonIndex < module.lessons.length; lessonIndex += 1) {
      const lesson = module.lessons[lessonIndex];
      if (!completed.has(`lesson:${lesson.id}`)) {
        return {
          moduleIndex,
          lessonIndex,
          moduleTitle: module.title,
          lessonTitle: lesson.title,
          lessonId: lesson.id,
        };
      }
    }
  }

  const lastModuleIndex = Math.max(0, course.modules.length - 1);
  const lastModule = course.modules[lastModuleIndex];
  const lastLessonIndex = Math.max(0, (lastModule?.lessons.length ?? 1) - 1);
  const lastLesson = lastModule?.lessons[lastLessonIndex];
  if (!lastModule || !lastLesson) return null;

  return {
    moduleIndex: lastModuleIndex,
    lessonIndex: lastLessonIndex,
    moduleTitle: lastModule.title,
    lessonTitle: lastLesson.title,
    lessonId: lastLesson.id,
  };
}

export function stableCompletionKeys(keys: string[] = []) {
  return Array.from(
    new Set(
      keys.filter(
        (key) =>
          key.startsWith("lesson:") ||
          key.startsWith("quiz:") ||
          key.startsWith("assignment:"),
      ),
    ),
  );
}

export function getCourseActivityCount(course: Pick<DBCourse, "modules">) {
  return course.modules.reduce(
    (total, module) =>
      total +
      module.lessons.length +
      module.lessons.reduce((sum, lesson) => sum + lesson.quizzes.length, 0) +
      module.assignments.length,
    0,
  );
}

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api/api";
import { BookOpen, ArrowRight, Loader2 } from "lucide-react";
import {
  COURSE_TEMPLATES,
  LESSON_TYPE_ICONS,
  getDifficultyColor,
  type CourseTemplate,
} from "./course-templates-data";

export default function AdminCourseTemplatesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate();
  const [creating, setCreating] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<CourseTemplate | null>(null);
  const [courseTitle, setCourseTitle] = useState("");

  const handleCreateFromTemplate = async (template: CourseTemplate) => {
    if (!courseTitle.trim()) {
      toast.error(t('admin.adminCourseTemplates.pleaseEnterACourseTitle'));
      return;
    }

    setCreating(template.id);
    try {
      // Create the course
      const courseResponse = await api.post("/learning/courses", {
        title: courseTitle,
        description: `Created from "${template.name}" template`,
        access_level: template.accessLevel,
        difficulty: template.difficulty,
        estimated_minutes: template.estimatedMinutes,
        xp_reward: Math.round(template.estimatedMinutes * 1.5),
      });

      const courseId = courseResponse.data.id;

      // Create modules and lessons
      for (let i = 0; i < template.modules.length; i++) {
        const moduleTemplate = template.modules[i];

        const moduleResponse = await api.post(`/learning/courses/${courseId}/modules`, {
          title: moduleTemplate.title,
          description: moduleTemplate.description,
          sort_order: i,
        });

        const moduleId = moduleResponse.data.id;

        // Create lessons
        for (let j = 0; j < moduleTemplate.lessons.length; j++) {
          const lessonTemplate = moduleTemplate.lessons[j];

          await api.post(`/learning/modules/${moduleId}/lessons`, {
            title: lessonTemplate.title,
            lesson_type: lessonTemplate.type,
            content: { body: `# ${lessonTemplate.title}\\Add your content here...` },
            estimated_minutes: lessonTemplate.estimatedMinutes,
            xp_reward: Math.round(lessonTemplate.estimatedMinutes * 0.5),
            sort_order: j,
          });
        }
      }

      toast.success(t('admin.adminCourseTemplates.courseCreatedFromTemplate'));
      navigate(`/admin/courses/${courseId}/edit`);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      toast.error(error.response?.data?.detail || "Failed to create course");
    } finally {
      setCreating(null);
      setSelectedTemplate(null);
      setCourseTitle("");
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream">Course Templates</h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/70 mt-1">
          Start with a pre-built structure and customize to your needs
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {COURSE_TEMPLATES.map((template) => (
          <div
            key={template.id}
            className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 overflow-hidden hover:shadow-lg transition-shadow"
          >
            <div className="p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className="p-3 bg-brand-cream dark:bg-earth-700 rounded-lg text-brand-accent">
                  {template.icon}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                    {template.name}
                  </h3>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                    {template.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(template.difficulty)}`}>
                  {template.difficulty}
                </span>
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light">
                  {template.accessLevel}
                </span>
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-earth-100 text-earth-800 dark:bg-earth-700 dark:text-earth-300">
                  ~{template.estimatedMinutes} min
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <p className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                  Structure
                </p>
                {template.modules.map((module, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-sm">
                    <BookOpen className="w-4 h-4 text-brand-accent mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-brand-dark dark:text-brand-cream">{module.title}</span>
                      <div className="flex gap-1 mt-1">
                        {module.lessons.map((lesson, lIdx) => (
                          <span
                            key={lIdx}
                            className="p-1 bg-brand-cream dark:bg-earth-700 rounded"
                            title={`${lesson.title} (${lesson.type})`}
                          >
                            {LESSON_TYPE_ICONS[lesson.type]}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setSelectedTemplate(template)}
                className="w-full flex items-center justify-center gap-2 bg-brand-accent text-white px-4 py-2 rounded-lg hover:bg-brand-accent/90 transition-colors"
              >
                Use Template
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create from Template Modal */}
      {selectedTemplate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-lg shadow-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream mb-4">
              Create from "{selectedTemplate.name}"
import { useTranslation } from '@/i18n'
            </h2>

            <div className="mb-6">
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                Course Title *
              </label>
              <input
                type="text"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder={t('admin.adminCourseTemplates.enterYourCourseTitle')}
                className="w-full border border-brand-border dark:border-earth-500 rounded-lg px-4 py-2 bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                autoFocus
              />
            </div>

            <div className="bg-brand-cream/50 dark:bg-earth-700/50 rounded-lg p-4 mb-6">
              <p className="text-sm text-brand-dark dark:text-brand-cream mb-2">
                This will create:
              </p>
              <ul className="text-sm text-brand-dark/70 dark:text-brand-cream/70 space-y-1">
                <li>• {selectedTemplate.modules.length} modules</li>
                <li>• {selectedTemplate.modules.reduce((acc, m) => acc + m.lessons.length, 0)} lessons</li>
                <li>• ~{selectedTemplate.estimatedMinutes} minutes of content structure</li>
              </ul>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setSelectedTemplate(null);
                  setCourseTitle("");
                }}
                className="flex-1 px-4 py-2 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleCreateFromTemplate(selectedTemplate)}
                disabled={creating === selectedTemplate.id || !courseTitle.trim()}
                className="flex-1 flex items-center justify-center gap-2 bg-brand-accent text-white px-4 py-2 rounded-lg hover:bg-brand-accent/90 disabled:opacity-50 transition-colors"
              >
                {creating === selectedTemplate.id ? (
                  <>
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    Create Course
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api/api";
import {
  BookOpen, FileText, Video, HelpCircle, Beaker, FlaskConical,
  ArrowRight, Loader2, Users, Clock, Award
} from "lucide-react";

interface CourseTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedMinutes: number;
  accessLevel: 'patron' | 'staff' | 'admin';
  modules: {
    title: string;
    description: string;
    lessons: {
      title: string;
      type: 'article' | 'video' | 'quiz' | 'sandbox' | 'lab';
      estimatedMinutes: number;
    }[];
  }[];
}

const COURSE_TEMPLATES: CourseTemplate[] = [
  {
    id: 'digital-literacy',
    name: 'Digital Literacy Basics',
    description: 'A foundational course template for teaching digital skills to patrons',
    icon: <FileText className="w-8 h-8" />,
    difficulty: 'beginner',
    estimatedMinutes: 90,
    accessLevel: 'patron',
    modules: [
      {
        title: 'Getting Started',
        description: 'Introduction and basic concepts',
        lessons: [
          { title: 'Welcome & Overview', type: 'article', estimatedMinutes: 5 },
          { title: 'Understanding the Basics', type: 'article', estimatedMinutes: 10 },
          { title: 'Knowledge Check', type: 'quiz', estimatedMinutes: 5 },
        ]
      },
      {
        title: 'Core Skills',
        description: 'Essential skills and techniques',
        lessons: [
          { title: 'Key Concepts', type: 'article', estimatedMinutes: 15 },
          { title: 'Step-by-Step Tutorial', type: 'video', estimatedMinutes: 10 },
          { title: 'Hands-On Practice', type: 'sandbox', estimatedMinutes: 20 },
          { title: 'Skills Assessment', type: 'quiz', estimatedMinutes: 10 },
        ]
      },
      {
        title: 'Putting It Together',
        description: 'Application and review',
        lessons: [
          { title: 'Real-World Applications', type: 'article', estimatedMinutes: 10 },
          { title: 'Final Project', type: 'lab', estimatedMinutes: 20 },
          { title: 'Course Summary', type: 'article', estimatedMinutes: 5 },
        ]
      }
    ]
  },
  {
    id: 'staff-training',
    name: 'Staff Training Module',
    description: 'Standard template for staff onboarding and training courses',
    icon: <Users className="w-8 h-8" />,
    difficulty: 'intermediate',
    estimatedMinutes: 120,
    accessLevel: 'staff',
    modules: [
      {
        title: 'Introduction',
        description: 'Course overview and objectives',
        lessons: [
          { title: 'Course Overview', type: 'article', estimatedMinutes: 5 },
          { title: 'Learning Objectives', type: 'article', estimatedMinutes: 5 },
          { title: 'Pre-Assessment', type: 'quiz', estimatedMinutes: 10 },
        ]
      },
      {
        title: 'Core Content',
        description: 'Main training content',
        lessons: [
          { title: 'Key Policies & Procedures', type: 'article', estimatedMinutes: 20 },
          { title: 'Video Walkthrough', type: 'video', estimatedMinutes: 15 },
          { title: 'Case Studies', type: 'article', estimatedMinutes: 15 },
          { title: 'Practice Scenarios', type: 'sandbox', estimatedMinutes: 20 },
        ]
      },
      {
        title: 'Assessment & Certification',
        description: 'Final evaluation',
        lessons: [
          { title: 'Review Session', type: 'article', estimatedMinutes: 10 },
          { title: 'Practical Exercise', type: 'lab', estimatedMinutes: 25 },
          { title: 'Final Assessment', type: 'quiz', estimatedMinutes: 15 },
        ]
      }
    ]
  },
  {
    id: 'ai-literacy',
    name: 'AI Literacy Course',
    description: 'Template for teaching AI concepts and responsible usage',
    icon: <Beaker className="w-8 h-8" />,
    difficulty: 'intermediate',
    estimatedMinutes: 150,
    accessLevel: 'patron',
    modules: [
      {
        title: 'What is AI?',
        description: 'Understanding artificial intelligence basics',
        lessons: [
          { title: 'Introduction to AI', type: 'article', estimatedMinutes: 10 },
          { title: 'How AI Works', type: 'video', estimatedMinutes: 15 },
          { title: 'AI in Everyday Life', type: 'article', estimatedMinutes: 10 },
          { title: 'Knowledge Check', type: 'quiz', estimatedMinutes: 5 },
        ]
      },
      {
        title: 'Using AI Tools',
        description: 'Practical AI applications',
        lessons: [
          { title: 'AI Assistants Overview', type: 'article', estimatedMinutes: 10 },
          { title: 'Writing Effective Prompts', type: 'article', estimatedMinutes: 15 },
          { title: 'Prompt Practice Lab', type: 'sandbox', estimatedMinutes: 20 },
          { title: 'AI Image & Media Tools', type: 'video', estimatedMinutes: 10 },
        ]
      },
      {
        title: 'Critical Thinking with AI',
        description: 'Evaluating AI outputs and responsible usage',
        lessons: [
          { title: 'Spotting AI Limitations', type: 'article', estimatedMinutes: 10 },
          { title: 'Fact-Checking AI Content', type: 'lab', estimatedMinutes: 15 },
          { title: 'Ethical Considerations', type: 'article', estimatedMinutes: 10 },
          { title: 'Final Assessment', type: 'quiz', estimatedMinutes: 15 },
        ]
      }
    ]
  },
  {
    id: 'quick-guide',
    name: 'Quick Guide',
    description: 'Short, focused tutorial for a single topic or skill',
    icon: <Clock className="w-8 h-8" />,
    difficulty: 'beginner',
    estimatedMinutes: 30,
    accessLevel: 'patron',
    modules: [
      {
        title: 'Quick Guide',
        description: 'Complete guide in one module',
        lessons: [
          { title: 'Introduction', type: 'article', estimatedMinutes: 5 },
          { title: 'Step-by-Step Guide', type: 'article', estimatedMinutes: 10 },
          { title: 'Try It Yourself', type: 'sandbox', estimatedMinutes: 10 },
          { title: 'Quick Quiz', type: 'quiz', estimatedMinutes: 5 },
        ]
      }
    ]
  },
  {
    id: 'workshop',
    name: 'Workshop Series',
    description: 'Multi-session workshop with hands-on activities',
    icon: <FlaskConical className="w-8 h-8" />,
    difficulty: 'intermediate',
    estimatedMinutes: 180,
    accessLevel: 'patron',
    modules: [
      {
        title: 'Session 1: Foundation',
        description: 'Building the basics',
        lessons: [
          { title: 'Welcome & Introductions', type: 'article', estimatedMinutes: 5 },
          { title: 'Core Concepts', type: 'article', estimatedMinutes: 15 },
          { title: 'Hands-On Activity 1', type: 'lab', estimatedMinutes: 25 },
          { title: 'Session Review', type: 'quiz', estimatedMinutes: 5 },
        ]
      },
      {
        title: 'Session 2: Building Skills',
        description: 'Developing proficiency',
        lessons: [
          { title: 'Review & Warm-Up', type: 'article', estimatedMinutes: 10 },
          { title: 'Advanced Concepts', type: 'video', estimatedMinutes: 15 },
          { title: 'Hands-On Activity 2', type: 'lab', estimatedMinutes: 30 },
          { title: 'Progress Check', type: 'quiz', estimatedMinutes: 5 },
        ]
      },
      {
        title: 'Session 3: Mastery Project',
        description: 'Applying all skills',
        lessons: [
          { title: 'Project Introduction', type: 'article', estimatedMinutes: 10 },
          { title: 'Capstone Project', type: 'lab', estimatedMinutes: 45 },
          { title: 'Showcase & Feedback', type: 'article', estimatedMinutes: 10 },
          { title: 'Final Assessment', type: 'quiz', estimatedMinutes: 10 },
        ]
      }
    ]
  },
  {
    id: 'certification',
    name: 'Certification Course',
    description: 'Comprehensive course with certification upon completion',
    icon: <Award className="w-8 h-8" />,
    difficulty: 'advanced',
    estimatedMinutes: 240,
    accessLevel: 'staff',
    modules: [
      {
        title: 'Module 1: Foundations',
        description: 'Core knowledge and concepts',
        lessons: [
          { title: 'Course Overview', type: 'article', estimatedMinutes: 10 },
          { title: 'Foundational Concepts', type: 'article', estimatedMinutes: 20 },
          { title: 'Video Lecture 1', type: 'video', estimatedMinutes: 20 },
          { title: 'Module 1 Quiz', type: 'quiz', estimatedMinutes: 15 },
        ]
      },
      {
        title: 'Module 2: Intermediate Skills',
        description: 'Building on the basics',
        lessons: [
          { title: 'Intermediate Concepts', type: 'article', estimatedMinutes: 20 },
          { title: 'Video Lecture 2', type: 'video', estimatedMinutes: 20 },
          { title: 'Practice Lab', type: 'lab', estimatedMinutes: 30 },
          { title: 'Module 2 Quiz', type: 'quiz', estimatedMinutes: 15 },
        ]
      },
      {
        title: 'Module 3: Advanced Application',
        description: 'Advanced topics and real-world application',
        lessons: [
          { title: 'Advanced Topics', type: 'article', estimatedMinutes: 25 },
          { title: 'Case Study Analysis', type: 'article', estimatedMinutes: 20 },
          { title: 'Advanced Lab', type: 'lab', estimatedMinutes: 30 },
          { title: 'Module 3 Quiz', type: 'quiz', estimatedMinutes: 15 },
        ]
      },
      {
        title: 'Final Certification',
        description: 'Comprehensive assessment',
        lessons: [
          { title: 'Review Session', type: 'article', estimatedMinutes: 15 },
          { title: 'Certification Exam', type: 'quiz', estimatedMinutes: 30 },
        ]
      }
    ]
  },
];

const LESSON_TYPE_ICONS: Record<string, React.ReactNode> = {
  article: <FileText className="w-4 h-4" />,
  video: <Video className="w-4 h-4" />,
  quiz: <HelpCircle className="w-4 h-4" />,
  sandbox: <Beaker className="w-4 h-4" />,
  lab: <FlaskConical className="w-4 h-4" />,
};

const getDifficultyColor = (difficulty: string) => {
  switch (difficulty) {
    case 'beginner': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    case 'intermediate': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
    case 'advanced': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
    default: return 'bg-earth-100 text-earth-800 dark:bg-earth-700 dark:text-earth-300';
  }
};

export default function AdminCourseTemplatesPage() {
  const navigate = useNavigate();
  const [creating, setCreating] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<CourseTemplate | null>(null);
  const [courseTitle, setCourseTitle] = useState("");

  const handleCreateFromTemplate = async (template: CourseTemplate) => {
    if (!courseTitle.trim()) {
      toast.error("Please enter a course title");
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
            content: { body: `# ${lessonTemplate.title}\n\nAdd your content here...` },
            estimated_minutes: lessonTemplate.estimatedMinutes,
            xp_reward: Math.round(lessonTemplate.estimatedMinutes * 0.5),
            sort_order: j,
          });
        }
      }

      toast.success("Course created from template");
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
        <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">Course Templates</h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
          Start with a pre-built structure and customize to your needs
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {COURSE_TEMPLATES.map((template) => (
          <div
            key={template.id}
            className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 overflow-hidden hover:shadow-lg transition-shadow"
          >
            <div className="p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className="p-3 bg-lsc-cream dark:bg-earth-700 rounded-lg text-lsc-orange">
                  {template.icon}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                    {template.name}
                  </h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    {template.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(template.difficulty)}`}>
                  {template.difficulty}
                </span>
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                  {template.accessLevel}
                </span>
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-earth-100 text-earth-800 dark:bg-earth-700 dark:text-earth-300">
                  ~{template.estimatedMinutes} min
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                  Structure
                </p>
                {template.modules.map((module, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-sm">
                    <BookOpen className="w-4 h-4 text-lsc-orange mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-lsc-dark dark:text-lsc-cream">{module.title}</span>
                      <div className="flex gap-1 mt-1">
                        {module.lessons.map((lesson, lIdx) => (
                          <span
                            key={lIdx}
                            className="p-1 bg-lsc-cream dark:bg-earth-700 rounded"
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
                className="w-full flex items-center justify-center gap-2 bg-lsc-orange text-white px-4 py-2 rounded-lg hover:bg-lsc-orange/90 transition-colors"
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
          <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              Create from "{selectedTemplate.name}"
            </h2>

            <div className="mb-6">
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Course Title *
              </label>
              <input
                type="text"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="Enter your course title"
                className="w-full border border-lsc-border dark:border-earth-600 rounded-lg px-4 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                autoFocus
              />
            </div>

            <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-4 mb-6">
              <p className="text-sm text-lsc-dark dark:text-lsc-cream mb-2">
                This will create:
              </p>
              <ul className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1">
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
                className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-600 rounded-lg text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleCreateFromTemplate(selectedTemplate)}
                disabled={creating === selectedTemplate.id || !courseTitle.trim()}
                className="flex-1 flex items-center justify-center gap-2 bg-lsc-orange text-white px-4 py-2 rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 transition-colors"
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

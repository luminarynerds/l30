import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { BookOpen, Clock, ChevronDown, ChevronRight, FileText, CheckCircle, AlertTriangle, Lock, ArrowLeft, Download } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

interface Lesson { id: number; title: string; lesson_type: string; estimated_minutes: number | null; sensory_notes: string | null; }
interface Module { id: number; title: string; description: string | null; lessons: Lesson[]; }
interface Course { id: number; title: string; description: string | null; estimated_minutes: number | null; sensory_warning: string | null; modules: Module[]; }

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, token } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set());
  const [hasCertificate, setHasCertificate] = useState(false);

  useEffect(() => {
    if (id && isAuthenticated) {
      api.get(`/api/v1/learning/courses/${id}`).then(data => { setCourse(data); if (data.modules.length > 0) setExpandedModules(new Set([data.modules[0].id])); }).catch(err => setError(err.status === 404 ? 'Course not found' : 'Unable to load course')).finally(() => setLoading(false));
      api.get('/api/v1/learning/my-courses').then(courses => {
        const myCourse = courses.find((c: any) => c.course.id === Number(id));
        setIsEnrolled(!!myCourse);
        if (myCourse?.enrollment?.completed_at) {
          setHasCertificate(true);
        }
      }).catch(() => {});
    } else { setLoading(false); }
  }, [id, isAuthenticated]);

  const handleEnroll = async () => {
    setEnrolling(true);
    try { await api.post(`/api/v1/learning/courses/${id}/enroll`); setIsEnrolled(true); } catch (err: any) { if (err.status === 400) setIsEnrolled(true); }
    setEnrolling(false);
  };

  const handleDownloadCertificate = async () => {
    if (!token) {
      return;
    }
    try {
      const response = await fetch(`/api/v1/learning/certificates/${id}/download`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to download certificate');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `certificate-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Certificate download failed:', err);
    }
  };

  const toggleModule = (moduleId: number) => setExpandedModules(prev => { const next = new Set(prev); next.has(moduleId) ? next.delete(moduleId) : next.add(moduleId); return next; });
  const totalLessons = course?.modules.reduce((sum, m) => sum + m.lessons.length, 0) || 0;

  if (loading) return <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4"><div className="max-w-4xl mx-auto animate-pulse"><div className="h-64 bg-lsc-cream dark:bg-lsc-brown rounded-xl"></div></div></div>;

  if (error || !course) return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <Link to="/learn/catalog" className="inline-flex items-center gap-2 text-lsc-orange dark:text-lsc-orange hover:underline mb-6"><ArrowLeft aria-hidden="true" className="w-4 h-4" />Back to Catalog</Link>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-lg p-12 text-center"><Lock aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-dark/70 dark:text-lsc-cream/80 mb-4" /><h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">{error || 'Course not found'}</h2></div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <Link to="/learn/catalog" className="inline-flex items-center gap-2 text-lsc-orange dark:text-lsc-orange hover:underline mb-6"><ArrowLeft aria-hidden="true" className="w-4 h-4" />Back to Catalog</Link>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-lg overflow-hidden mb-8">
          <div className="h-48 bg-gradient-to-br from-lsc-orange to-lsc-orange flex items-center justify-center"><BookOpen aria-hidden="true" className="w-20 h-20 text-white/80" /></div>
          <div className="p-6 md:p-8">
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">{course.title}</h1>
            {course.description && <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">{course.description}</p>}
            {course.sensory_warning && <div className="flex items-start gap-3 bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-200 dark:border-lsc-800 text-lsc-orange dark:text-lsc-orange px-4 py-3 rounded-2xl mb-4"><AlertTriangle aria-hidden="true" className="w-5 h-5 mt-0.5" /><div><strong>Sensory Note:</strong> {course.sensory_warning}</div></div>}
            <div className="flex flex-wrap items-center gap-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-6"><span className="flex items-center gap-1"><BookOpen aria-hidden="true" className="w-4 h-4" />{course.modules.length} modules</span><span className="flex items-center gap-1"><FileText aria-hidden="true" className="w-4 h-4" />{totalLessons} lessons</span>{course.estimated_minutes && <span className="flex items-center gap-1"><Clock aria-hidden="true" className="w-4 h-4" />~{course.estimated_minutes} min</span>}</div>
            {isEnrolled ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 text-green-600 dark:text-green-400"><CheckCircle aria-hidden="true" className="w-5 h-5" />You're enrolled</span>
                {course.modules[0]?.lessons[0] && <Link to={`/learn/course/${course.id}/lesson/${course.modules[0].lessons[0].id}`} className="inline-flex items-center gap-2 bg-lsc-orange hover:bg-lsc-orange text-white px-6 py-2.5 rounded-2xl font-medium">Start Learning<ChevronRight aria-hidden="true" className="w-5 h-5" /></Link>}
                {hasCertificate && (
                  <button onClick={handleDownloadCertificate} className="inline-flex items-center gap-2 bg-lsc-orange hover:bg-lsc-orange text-white px-5 py-2.5 rounded-2xl font-medium">
                    <Download aria-hidden="true" className="w-4 h-4" />Download Certificate
                  </button>
                )}
              </div>
            ) : <button onClick={handleEnroll} disabled={enrolling} className="bg-lsc-orange hover:bg-lsc-orange disabled:bg-earth-400 text-white px-8 py-3 rounded-2xl font-medium">{enrolling ? 'Enrolling...' : 'Enroll Now - Free'}</button>}
          </div>
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-lg overflow-hidden">
          <div className="p-6 border-b border-lsc-border dark:border-earth-700"><h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Course Content</h2></div>
          <div className="divide-y divide-lsc-border dark:divide-earth-700">
            {course.modules.map(module => (
              <div key={module.id}>
                <button onClick={() => toggleModule(module.id)} aria-expanded={expandedModules.has(module.id)} aria-label={`Toggle ${module.title} module`} className="w-full px-6 py-4 flex items-center justify-between hover:bg-lsc-cream dark:hover:bg-lsc-brown/50">
                  <div className="flex items-center gap-3">{expandedModules.has(module.id) ? <ChevronDown aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" /> : <ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />}<div className="text-left"><h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{module.title}</h3><p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{module.lessons.length} lessons</p></div></div>
                </button>
                {expandedModules.has(module.id) && (
                  <div className="bg-lsc-cream dark:bg-lsc-dark/50 px-6 py-2">
                    {module.lessons.map((lesson, idx) => (
                      <div key={lesson.id}>
                        {isEnrolled ? (
                          <Link to={`/learn/course/${course.id}/lesson/${lesson.id}`} className="flex items-center gap-3 py-3 hover:bg-white dark:hover:bg-lsc-brown rounded-2xl px-3 -mx-3 group">
                            <span className="w-6 h-6 rounded-full bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center text-xs">{idx + 1}</span>
                            <FileText aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/80" />
                            <span className="flex-1 text-lsc-dark dark:text-lsc-border group-hover:text-lsc-orange dark:text-lsc-orange">{lesson.title}</span>
                            {lesson.estimated_minutes && <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">{lesson.estimated_minutes} min</span>}
                          </Link>
                        ) : (
                          <div className="flex items-center gap-3 py-3 px-3 -mx-3 opacity-60"><span className="w-6 h-6 rounded-full bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center text-xs">{idx + 1}</span><FileText aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/80" /><span className="flex-1 text-lsc-dark dark:text-lsc-border">{lesson.title}</span><Lock aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/80" /></div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

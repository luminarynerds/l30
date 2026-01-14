import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, Users, Search, GraduationCap, Briefcase, Shield } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

interface Course {
  id: number;
  title: string;
  description: string;
  access_level: 'patron' | 'staff' | 'admin';
  estimated_minutes: number | null;
  module_count: number;
  lesson_count: number;
}

const ACCESS_BADGES = {
  patron: { label: 'Public', icon: Users, color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  staff: { label: 'Staff Only', icon: Briefcase, color: 'bg-lsc-cream text-lsc-orange dark:bg-lsc-dark/30 dark:text-lsc-orange' },
  admin: { label: 'Admin Only', icon: Shield, color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
};

export default function LearnCatalogPage() {
  const { isAuthenticated } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      api.get('/api/v1/learning/courses').then(setCourses).catch(() => {}).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const filteredCourses = courses.filter(c => c.title.toLowerCase().includes(searchTerm.toLowerCase()) || c.description?.toLowerCase().includes(searchTerm.toLowerCase()));

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-12 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-lg p-12">
            <GraduationCap aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-orange dark:text-lsc-orange mb-4" />
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Sign in to browse courses</h2>
            <Link to="/account" className="inline-flex items-center gap-2 bg-lsc-orange text-white px-8 py-3 rounded-2xl font-medium mt-4">Sign In or Register</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Course Catalog</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Explore our neurodivergent-friendly courses with flexible pacing and multiple formats.</p>
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-md p-4 mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
            <input type="text" placeholder="Search courses..." aria-label="Search courses" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" />
          </div>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">{[1,2,3].map(i => <div key={i} className="animate-pulse bg-lsc-white dark:bg-earth-800 rounded-xl h-72"></div>)}</div>
        ) : filteredCourses.length === 0 ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-lg p-12 text-center"><BookOpen aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-dark/70 dark:text-lsc-cream/80 mb-4" /><h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">No courses found</h2></div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map(course => {
              const badge = ACCESS_BADGES[course.access_level];
              const BadgeIcon = badge.icon;
              return (
                <Link key={course.id} to={`/learn/course/${course.id}`} className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-md hover:shadow-lg hover:-translate-y-1 transition-all overflow-hidden group">
                  <div className="h-36 bg-gradient-to-br from-lsc-orange to-lsc-orange flex items-center justify-center relative">
                    <BookOpen aria-hidden="true" className="w-12 h-12 text-white/80" />
                    <div className={`absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${badge.color}`}><BadgeIcon aria-hidden="true" className="w-3 h-3" />{badge.label}</div>
                  </div>
                  <div className="p-5">
                    <h3 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange dark:text-lsc-orange">{course.title}</h3>
                    <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mt-2 line-clamp-2">{course.description}</p>
                    <div className="mt-4 flex items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                      <span className="flex items-center gap-1"><BookOpen aria-hidden="true" className="w-4 h-4" />{course.lesson_count} lessons</span>
                      {course.estimated_minutes && <span className="flex items-center gap-1"><Clock aria-hidden="true" className="w-4 h-4" />{course.estimated_minutes} min</span>}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

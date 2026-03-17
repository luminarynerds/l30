/**
 * Micro Tasks Component
 * Breaks lessons into small, manageable steps for executive function support
 */
import { CheckCircle2, Circle } from 'lucide-react';

interface MicroTask {
  id: string;
  label: string;
  completed: boolean;
}

interface MicroTasksProps {
  tasks: MicroTask[];
  onTaskComplete?: (taskId: string) => void;
  showProgress?: boolean;
}

export function MicroTasks({ tasks, onTaskComplete, showProgress = true }: MicroTasksProps) {
  const completedCount = tasks.filter((t) => t.completed).length;
  const totalCount = tasks.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="bg-brand-white dark:bg-earth-800 border border-earth-300 dark:border-earth-700 rounded-xl p-4 mb-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Your Progress</h3>
        {showProgress && (
          <span className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
            {completedCount} of {totalCount} steps
          </span>
        )}
      </div>

      {showProgress && (
        <div className="w-full bg-brand-cream dark:bg-brand-surface rounded-full h-2 mb-4">
          <div
            className="bg-brand-accent h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      <ul className="space-y-2">
        {tasks.map((task) => (
          <li
            key={task.id}
            className={`flex items-start gap-3 p-2 rounded-xl ${
              task.completed ? 'bg-brand-cream dark:bg-brand-surface/30' : 'bg-white dark:bg-brand-surface'
            }`}
          >
            <button
              onClick={() => !task.completed && onTaskComplete?.(task.id)}
              className="mt-0.5 flex-shrink-0"
              aria-label={task.completed ? 'Completed' : 'Mark as complete'}
            >
              {task.completed ? (
                <CheckCircle2 className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
              ) : (
                <Circle aria-hidden="true" className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-accent dark:hover:text-brand-accent transition-colors" />
              )}
            </button>
            <span className={`flex-1 ${task.completed ? 'text-brand-accent dark:text-brand-cream/70 line-through' : 'text-brand-dark dark:text-brand-cream'}`}>
              {task.label}
            </span>
          </li>
        ))}
      </ul>

      {completedCount === totalCount && totalCount > 0 && (
        <div className="mt-4 p-3 bg-brand-cream dark:bg-brand-surface/40 border border-earth-300 dark:border-earth-700 rounded-xl text-brand-dark dark:text-earth-300 text-sm">
          Great job! You've completed all the steps!
        </div>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, User } from 'lucide-react';

interface PTORequest {
  id: number;
  user_id: number;
  start_date: string;
  end_date: string;
  status: string;
  pto_type: string;
  reason?: string;
}

interface Props {
  requests: PTORequest[];
  userName?: string;
  isTeamView?: boolean;
}

export const PTOCalendarView: React.FC<Props> = ({ requests, userName, isTeamView = false }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const isDateInRange = (date: Date, startDate: Date, endDate: Date) => {
    return date >= startDate && date <= endDate;
  };

  const getRequestsForDate = (date: Date) => {
    return requests.filter(req => {
      if (req.status !== 'approved') return false;
      const start = new Date(req.start_date);
      const end = new Date(req.end_date);
      return isDateInRange(date, start, end);
    });
  };

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);
  const days = [];

  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(currentDate.getFullYear(), currentDate.getMonth(), i));
  }

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const getTypeColor = (pto_type: string) => {
    const colors: Record<string, string> = {
      vacation: 'bg-blue-500',
      sick: 'bg-orange-500',
      personal: 'bg-purple-500',
      bereavement: 'bg-earth-600',
      medical: 'bg-red-500',
    };
    return colors[pto_type] || 'bg-indigo-500';
  };

  const getTypeLabel = (pto_type: string) => {
    const labels: Record<string, string> = {
      vacation: '🏖️',
      sick: '🤒',
      personal: '⏰',
      bereavement: '🕊️',
      medical: '⚕️',
    };
    return labels[pto_type] || '📅';
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-earth-900">
            {isTeamView ? 'Team PTO Calendar' : 'Your PTO Calendar'}
          </h2>
          {userName && <p className="text-sm text-earth-600">{userName}</p>}
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-earth-900">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </p>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-between items-center mb-6">
        <button
          onClick={prevMonth}
          className="p-2 hover:bg-earth-100 rounded-lg transition-colors"
        >
          <ChevronLeft className="w-5 h-5 text-earth-600" />
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => setCurrentDate(new Date())}
            className="px-3 py-1 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Today
          </button>
        </div>
        <button
          onClick={nextMonth}
          className="p-2 hover:bg-earth-100 rounded-lg transition-colors"
        >
          <ChevronRight className="w-5 h-5 text-earth-600" />
        </button>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-6 text-xs">
        {['vacation', 'sick', 'personal', 'bereavement', 'medical'].map(type => (
          <div key={type} className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded ${getTypeColor(type)}`}></div>
            <span className="text-earth-700 capitalize">{type}</span>
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="border border-earth-200 rounded-lg overflow-hidden">
        {/* Day Headers */}
        <div className="grid grid-cols-7 gap-0 bg-earth-100">
          {dayNames.map(day => (
            <div key={day} className="p-2 text-center font-semibold text-earth-700 text-sm border-r border-b border-earth-200 last:border-r-0">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-0 bg-white">
          {days.map((day, index) => {
            const dayRequests = day ? getRequestsForDate(day) : [];
            const isToday = day && day.toDateString() === new Date().toDateString();
            const isCurrentMonth = day && day.getMonth() === currentDate.getMonth();

            return (
              <div
                key={index}
                className={`
                  min-h-20 p-2 border border-earth-200 text-sm
                  ${!day ? 'bg-earth-50' : 'bg-white'}
                  ${isToday ? 'bg-yellow-50' : ''}
                  ${!isCurrentMonth ? 'text-earth-500' : 'text-earth-900'}
                `}
              >
                {day && (
                  <>
                    <p className={`font-medium mb-1 ${isToday ? 'text-yellow-700' : ''}`}>
                      {day.getDate()}
                    </p>
                    <div className="space-y-1">
                      {dayRequests.slice(0, 2).map(req => (
                        <div
                          key={req.id}
                          className={`px-2 py-1 rounded text-xs font-medium text-white truncate ${getTypeColor(req.pto_type)}`}
                          title={`${req.reason || ''}`}
                        >
                          {getTypeLabel(req.pto_type)}
                        </div>
                      ))}
                      {dayRequests.length > 2 && (
                        <p className="text-xs text-earth-600 px-1">+{dayRequests.length - 2} more</p>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Stats */}
      {requests.length > 0 && (
        <div className="mt-6 grid grid-cols-4 gap-4">
          <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-xs text-blue-600 font-medium">Total Approved</p>
            <p className="text-lg font-bold text-blue-700">{requests.filter(r => r.status === 'approved').length}</p>
          </div>
          <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
            <p className="text-xs text-purple-600 font-medium">Pending</p>
            <p className="text-lg font-bold text-purple-700">{requests.filter(r => r.status === 'submitted').length}</p>
          </div>
          <div className="p-3 bg-green-50 rounded-lg border border-green-200">
            <p className="text-xs text-green-600 font-medium">Total Days</p>
            <p className="text-lg font-bold text-green-700">
              {requests.reduce((sum, r) => {
                const start = new Date(r.start_date);
                const end = new Date(r.end_date);
                return sum + Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
              }, 0)}
            </p>
          </div>
          <div className="p-3 bg-orange-50 rounded-lg border border-orange-200">
            <p className="text-xs text-orange-600 font-medium">This Year</p>
            <p className="text-lg font-bold text-orange-700">{new Date().getFullYear()}</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {requests.length === 0 && (
        <div className="mt-6 p-8 text-center bg-earth-50 rounded-lg">
          <p className="text-earth-600">No PTO requests scheduled yet</p>
        </div>
      )}
    </div>
  );
};

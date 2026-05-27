import React, { useRef } from "react";
import { motion, useMotionValue, useTransform } from "motion/react";
import { Trash2, Check, Flame, ChevronLeft, Calendar } from "lucide-react";
import { Task, ColorTheme } from "../types";

interface TodoItemProps {
  task: Task;
  theme: ColorTheme;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onSyncToCalendar?: (task: Task) => void;
  isSyncSupported?: boolean;
  isSyncing?: boolean;
}

export const TodoItem: React.FC<TodoItemProps> = ({
  task,
  theme,
  onToggle,
  onDelete,
  onSyncToCalendar,
  isSyncSupported = false,
  isSyncing = false,
}) => {
  const itemRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);

  // Map drag distance to background color opacities or icon scales
  const deleteOpacity = useTransform(x, [-100, -20], [1, 0]);
  const deleteScale = useTransform(x, [-100, -30], [1, 0.7]);
  const contentX = useTransform(x, (value) => (value > 0 ? 0 : value)); // Prevent dragging right

  const handleDragEnd = (_event: any, info: any) => {
    // If swiped left beyond threshold (e.g., -80px), trigger delete
    if (info.offset.x < -70 || info.velocity.x < -300) {
      onDelete(task.id);
    } else {
      // Bounce back
      x.set(0);
    }
  };

  // Setup priority indicator values
  const priorityConfig = {
    high: { bg: "bg-rose-500/10 text-rose-500 border-rose-500/20", text: "High" },
    medium: { bg: "bg-amber-500/10 text-amber-500 border-amber-500/20", text: "Medium" },
    low: { bg: "bg-slate-500/10 text-slate-400 border-slate-500/20", text: "Low" },
  };

  const priorityStyle = priorityConfig[task.priority] || priorityConfig.medium;

  return (
    <div
      ref={itemRef}
      id={`todo-item-container-${task.id}`}
      className="relative overflow-hidden rounded-xl border border-transparent select-none mb-3"
    >
      {/* Background Swipe Actions Indicator */}
      <div
        id={`swipe-bg-${task.id}`}
        className="absolute inset-0 bg-red-500 text-white flex items-center justify-end px-5 rounded-xl pointer-events-none"
      >
        <motion.div
          style={{ opacity: deleteOpacity, scale: deleteScale }}
          className="flex items-center gap-2 font-display text-sm font-semibold tracking-wider uppercase"
        >
          <span>Delete</span>
          <Trash2 size={18} className="animate-pulse" />
        </motion.div>
      </div>

      {/* Foreground Swipeable Body */}
      <motion.div
        id={`todo-item-slide-${task.id}`}
        style={{ x: contentX }}
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -120, right: 0 }}
        dragElastic={{ left: 0.15, right: 0 }}
        onDragEnd={handleDragEnd}
        className={`relative z-10 flex items-center justify-between p-4 rounded-xl border transition-all duration-300 ${theme.cardClass} ${
          task.completed ? "opacity-75" : ""
        }`}
      >
        {/* Left Checkbox & Text Input */}
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          <button
            id={`toggle-btn-${task.id}`}
            onClick={() => onToggle(task.id)}
            className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all shrink-0 cursor-pointer ${
              task.completed
                ? `${theme.accentClass} ${theme.accentBorderClass} border-transparent scale-102`
                : "border-slate-300 hover:border-slate-500"
            }`}
          >
            {task.completed && <Check size={14} className={theme.accentTextClass} />}
          </button>

          <div className="flex-1 min-w-0 pr-2">
            <span
              onClick={() => onToggle(task.id)}
              className={`block font-sans text-sm font-medium tracking-normal cursor-pointer break-all ${
                task.completed ? "line-through text-slate-400 font-light" : theme.textClass
              }`}
            >
              {task.title}
            </span>

            {/* Info tags */}
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              {/* Priority badge */}
              <span
                className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-mono border uppercase tracking-widest ${priorityStyle.bg}`}
              >
                <Flame size={10} className="shrink-0" />
                {priorityStyle.text}
              </span>

              {/* Category indicator */}
              {task.category && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono tracking-wide border uppercase ${
                    task.id === "task-1"
                      ? "bg-[#e5eaf3] text-indigo-950 border-indigo-200/50"
                      : task.id === "task-2"
                      ? "bg-[#eaedf1] text-slate-700 border-slate-300/50"
                      : task.id === "task-3"
                      ? "bg-[#f4f6f8] text-slate-700 border-slate-200/50"
                      : task.id === "task-4"
                      ? "bg-[#edf1f8] text-slate-700 border-slate-300/50"
                      : task.completed
                      ? "bg-slate-100 text-slate-400 border-slate-200"
                      : "bg-slate-100/30 text-slate-500 border-slate-200/40"
                  }`}
                >
                  {task.category}
                </span>
              )}

              {/* Due Date tracking indicator */}
              {task.dueDate && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono tracking-wide border uppercase ${
                    task.completed
                      ? "bg-slate-100/30 text-slate-400/50 border-slate-200/20"
                      : (() => {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          const due = new Date(task.dueDate + "T00:00:00");
                          due.setHours(0, 0, 0, 0);
                          if (due < today) {
                            return "bg-rose-500/15 text-rose-400 border-rose-500/30 font-semibold animate-pulse";
                          } else if (due.getTime() === today.getTime()) {
                            return "bg-amber-500/15 text-amber-400 border-amber-500/30 font-semibold";
                          }
                          return "bg-white/5 text-slate-400 border-white/10";
                        })()
                  }`}
                >
                  ⏳ {(() => {
                    const d = new Date(task.dueDate + "T00:00:00");
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const diffDays = Math.round((d.getTime() - today.getTime()) / (3600 * 24 * 1000));
                    
                    if (diffDays === 0) return "Today";
                    if (diffDays === 1) return "Tomorrow";
                    if (diffDays === -1) return "Yesterday (Overdue)";
                    if (diffDays < -1) return `${Math.abs(diffDays)}d Overdue`;
                    
                    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
                  })()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action icons trigger region */}
        <div className="flex items-center gap-2.5 text-slate-300 md:flex shrink-0">
          {!task.completed && isSyncSupported && onSyncToCalendar && (
            <button
              id={`sync-calendar-btn-${task.id}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSyncToCalendar(task);
              }}
              title="Schedule on Google Calendar"
              disabled={isSyncing}
              className={`p-1 rounded-lg border border-transparent hover:border-white/10 hover:bg-white/5 text-slate-400 hover:text-violet-400 transition-all cursor-pointer pointer-events-auto ${
                isSyncing ? "opacity-40 animate-pulse" : ""
              }`}
            >
              <Calendar size={14} />
            </button>
          )}

          <div className="flex items-center gap-1 select-none pointer-events-none md:flex shrink-0">
            <ChevronLeft size={16} className="opacity-40 animate-pulse" />
            <Trash2
              id={`delete-btn-${task.id}`}
              size={14}
              className="text-slate-300 hover:text-red-400 transition-colors pointer-events-auto cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(task.id);
              }}
            />
          </div>
        </div>
      </motion.div>
    </div>
  );
};

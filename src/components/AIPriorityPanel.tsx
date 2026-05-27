import React, { useState, useEffect } from "react";
import { Sparkles, ArrowRight, CornerDownRight, Activity, Plus, AlertCircle } from "lucide-react";
import { Task, ColorTheme, AIInsight } from "../types";

interface AIPriorityPanelProps {
  tasks: Task[];
  theme: ColorTheme;
  onAddTask: (title: string, priority: "high" | "medium" | "low", category: string) => void;
}

export const AIPriorityPanel: React.FC<AIPriorityPanelProps> = ({
  tasks,
  theme,
  onAddTask,
}) => {
  const [insight, setInsight] = useState<AIInsight | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Auto load or manually trigger AI review
  const fetchPriorityInsight = async () => {
    setIsLoading(true);
    setErrorText(null);
    try {
      // Fetch time of day context
      const curHour = new Date().getHours();
      let timeOfDay = "Morning Focus Campaign";
      if (curHour >= 12 && curHour < 17) {
        timeOfDay = "Afternoon Midday Hustle";
      } else if (curHour >= 17 && curHour < 22) {
        timeOfDay = "Evening Review & Wrap-up";
      } else if (curHour >= 22 || curHour < 5) {
        timeOfDay = "Late Night Rest & Clarity Prep";
      }

      const res = await fetch("/api/ai-reminders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tasks: tasks,
          timeOfDay: timeOfDay,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned error status: ${res.status}`);
      }

      const data = await res.json();
      setInsight(data);
    } catch (err: any) {
      console.error("Failed to generate AI reminders:", err);
      setErrorText("Check Settings or connections to verify Gemini configuration.");
      // Fallback
      setInsight({
        focusTaskId: "",
        reasoning: "Prioritizing your tasks guarantees you finish what matters.",
        reminder: "Power through your checklist. Take it one singular focus at a time.",
        actionableTip: "Pick the item you've been avoiding most and work on it for just 5 minutes right now.",
        suggestedBreakTime: "After any completed task, treat yourself to 2 minutes of deliberate breathing."
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Automatically trigger priority update when tasks finish or load initially
  useEffect(() => {
    fetchPriorityInsight();
  }, [tasks.length]); // Refresh on length changes

  const getFocusedTaskName = () => {
    if (!insight?.focusTaskId) return null;
    const t = tasks.find((item) => item.id === insight.focusTaskId);
    return t ? t.title : null;
  };

  const focusedTaskTitle = getFocusedTaskName();

  return (
    <div
      id="ai-priority-panel"
      className={`p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden ${theme.cardClass}`}
    >
      {/* Decorative subtle ambient lights */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/10 rounded-full blur-2xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between mb-4 border-b pb-3.5 border-dashed border-slate-200/40">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-violet-100 text-violet-700">
            <Sparkles size={16} className="animate-spin-slow" />
          </div>
          <div>
            <h3 className={`font-display text-sm font-semibold tracking-wide uppercase ${theme.textClass}`}>
              AI Focus Assistant
            </h3>
            <p className="text-[10px] uppercase font-mono tracking-wider opacity-60 text-[#f3e9e9]">
              {isLoading ? "Running priorities..." : "Active intelligence"}
            </p>
          </div>
        </div>

        <button
          id="recalc-insight-btn"
          onClick={fetchPriorityInsight}
          disabled={isLoading}
          className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium tracking-wide uppercase cursor-pointer border hover:shadow-xs transition-all active:scale-[0.98] ${
            isLoading
              ? "opacity-55 cursor-wait"
              : `${theme.accentClass} ${theme.accentTextClass} border-transparent`
          }`}
        >
          {isLoading ? "Analyzing..." : "Sync AI"}
        </button>
      </div>

      {/* Main Insight body */}
      {isLoading ? (
        <div className="py-6 flex flex-col items-center justify-center text-center">
          <div className="w-6 h-6 border-2 border-slate-200 border-t-violet-600 rounded-full animate-spin mb-2" />
          <p className="text-xs font-sans text-slate-400 capitalize animate-pulse">
            Consulting Gemini for the optimal work sequence...
          </p>
        </div>
      ) : errorText && !insight ? (
        <div className="py-2 flex items-start gap-2.5 text-xs text-rose-500">
          <AlertCircle size={14} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">AI Insights offline</p>
            <p className="text-[10px] opacity-80">{errorText}</p>
          </div>
        </div>
      ) : (
        insight && (
          <div className="space-y-4">
            {/* Highlighted Smart Reminder Display */}
            <div>
              <p className="text-[10px] font-mono tracking-widest text-violet-500 uppercase font-semibold mb-1">
                Priority Reminder
              </p>
              <h4 className="font-display font-medium text-base tracking-tight leading-relaxed italic opacity-95 text-[#f7f0f0]">
                " {insight.reminder} "
              </h4>
            </div>

            {/* Targeted Task Focus */}
            {focusedTaskTitle && (
              <div className="p-3.5 rounded-xl bg-violet-50/10 border border-violet-100/10 flex items-start gap-2.5">
                <CornerDownRight size={16} className="text-violet-500 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] uppercase font-mono tracking-wider text-slate-400">
                    Recommended First Strike
                  </p>
                  <p className={`text-sm font-semibold tracking-tight truncate ${theme.textClass}`}>
                    {focusedTaskTitle}
                  </p>
                  <p className="text-xs text-slate-400 font-sans mt-0.5">
                    {insight.reasoning}
                  </p>
                </div>
              </div>
            )}

            {/* Bite-sized actionable info grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Productive tip */}
              <div className="p-3 rounded-xl bg-slate-500/5 border border-slate-200/10">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-mono font-bold">
                    Tactical Hack
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-500 font-sans">
                  {insight.actionableTip}
                </p>
              </div>

              {/* Sugested break time */}
              <div className="p-3 rounded-xl bg-slate-500/5 border border-slate-200/10">
                <div className="flex items-center gap-1.5 mb-1">
                  <Activity size={12} className="text-sky-500 shrink-0" />
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-mono font-bold">
                    Break Rhythm
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-500 font-sans">
                  {insight.suggestedBreakTime}
                </p>
              </div>
            </div>

            {/* Bootstrapped AI dynamic starters for a low-task checklist */}
            {insight.suggestedTasks && insight.suggestedTasks.length > 0 && tasks.length <= 1 && (
              <div className="pt-3 border-t border-slate-200/40">
                <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                  Recommended Starter Checklist:
                </p>
                <div className="space-y-1.5">
                  {insight.suggestedTasks.map((sTask, idx) => (
                    <div
                      key={`suggested-task-${idx}`}
                      className="flex items-center justify-between p-2 rounded-lg bg-slate-200/10 hover:bg-slate-200/20 border border-slate-200/20 transition-all group"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md font-mono bg-violet-100 text-violet-700 capitalize shrink-0 scale-90">
                          {sTask.priority}
                        </span>
                        <p className="text-xs font-sans text-slate-500 truncate">
                          {sTask.title}
                        </p>
                      </div>
                      <button
                        id={`add-suggestion-btn-${idx}`}
                        onClick={() => onAddTask(sTask.title, sTask.priority, sTask.category || "General")}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-200/40 transition-all shrink-0 cursor-pointer"
                        title="Add to daily list"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};

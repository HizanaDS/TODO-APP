import React, { useState, useEffect, useMemo } from "react";
import { Plus, Trash2, Palette, Sparkles, Volume2, RotateCcw, Flame, Calendar, LogIn, LogOut, RefreshCw, Layers, ExternalLink, HelpCircle, CheckCircle2 } from "lucide-react";
import { Task, ColorTheme, ThemeId } from "./types";
import { COLOR_THEMES } from "./themes";
import { TodoItem } from "./components/TodoItem";
import { VoiceInput } from "./components/VoiceInput";
import { AIPriorityPanel } from "./components/AIPriorityPanel";
import { initAuth, googleSignIn, logout, getAccessToken } from "./lib/auth";
import { fetchTodayEvents, createCalendarEvent, CalendarEvent } from "./lib/calendar";
import { User } from "firebase/auth";

// Pre-populate with high quality starter items if local storage is blank
const STARTER_TASKS: Task[] = [
  {
    id: "task-1",
    title: "Finalize Q3 Strategy Board Deck",
    completed: false,
    priority: "high",
    category: "Urgent",
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: "task-2",
    title: "Book Flight to Tokyo Design Week",
    completed: false,
    priority: "medium",
    category: "Travel",
    createdAt: new Date(Date.now() - 360000 * 8).toISOString(),
  },
  {
    id: "task-3",
    title: "Research Generative UI Patterns",
    completed: false,
    priority: "low",
    category: "Exploration",
    createdAt: new Date(Date.now() - 360000 * 12).toISOString(),
  },
  {
    id: "task-4",
    title: "Call Architect for Studio renos",
    completed: true,
    priority: "medium",
    category: "Overdue",
    createdAt: new Date(Date.now() - 360000 * 24).toISOString(),
  }
];

export default function App() {
  // Theme state
  const [selectedThemeId, setSelectedThemeId] = useState<ThemeId>(() => {
    const saved = localStorage.getItem("widget-theme");
    return (saved as ThemeId) || "mono-charcoal";
  });

  // Load active theme details
  const activeTheme = useMemo(() => {
    return COLOR_THEMES.find((t) => t.id === selectedThemeId) || COLOR_THEMES[0];
  }, [selectedThemeId]);

  // Tasks state
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem("widget-tasks");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (err) {
        console.error("Failed to parse tasks storage:", err);
      }
    }
    return STARTER_TASKS;
  });

  // Auth States
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);

  // Calendar States
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [isLoadingCalendar, setIsLoadingCalendar] = useState<boolean>(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  // Grid / popup scheduling overlays
  const [taskToSync, setTaskToSync] = useState<Task | null>(null);
  const [syncMinutes, setSyncMinutes] = useState<number>(30);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState<boolean>(false);
  const [syncingTaskId, setSyncingTaskId] = useState<string | null>(null);

  // Form input state
  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState<"high" | "medium" | "low">("medium");
  const [newCategory, setNewCategory] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [isAddingOpen, setIsAddingOpen] = useState(false);

  // Live time-date feedback
  const [timeState, setTimeState] = useState(new Date());

  // Listen to Auth State
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, token) => {
        setUser(currentUser);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch Calendar Events when accessToken changes
  useEffect(() => {
    if (accessToken) {
      loadCalendarEvents();
    } else {
      setCalendarEvents([]);
    }
  }, [accessToken]);

  const loadCalendarEvents = async () => {
    if (!accessToken) return;
    setIsLoadingCalendar(true);
    setCalendarError(null);
    try {
      const events = await fetchTodayEvents(accessToken);
      setCalendarEvents(events);
    } catch (err: any) {
      console.error("Calendar fetch error:", err);
      setCalendarError("Syncing interrupted. Access token expired or scopes rejected.");
    } finally {
      setIsLoadingCalendar(false);
    }
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setCalendarError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setAccessToken(result.accessToken);
        setNeedsAuth(false);
      }
    } catch (err) {
      console.error("Login failed:", err);
      setCalendarError("Sign-in cancelled or authentication failed.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
  };

  useEffect(() => {
    const timer = setInterval(() => setTimeState(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem("widget-tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("widget-theme", selectedThemeId);
  }, [selectedThemeId]);

  // Handle task callbacks
  const handleToggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddNewTask = (
    title: string,
    priority: "high" | "medium" | "low" = "medium",
    category: string = "General",
    dueDate: string = ""
  ) => {
    if (!title.trim()) return;
    const newTask: Task = {
      id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: title.trim(),
      completed: false,
      priority,
      category: category.trim() || "General",
      createdAt: new Date().toISOString(),
      dueDate: dueDate || undefined,
    };
    setTasks((prev) => [newTask, ...prev]);
    setNewTitle("");
    setNewCategory("");
    setNewDueDate("");
    setIsAddingOpen(false);
  };

  const handleClearCompleted = () => {
    setTasks((prev) => prev.filter((t) => !t.completed));
  };

  const handleResetToStarters = () => {
    if (window.confirm("Restore the demo default checklist? Current items will be replaced.")) {
      setTasks(STARTER_TASKS);
    }
  };

  // Voice transcript receiver
  const handleVoiceTranscript = (text: string) => {
    if (!text.trim()) return;
    // Auto populate form and open it so user can preview/edit or just hit add!
    setNewTitle(text);
    setIsAddingOpen(true);

    // Smart heuristic: if it contains "high priority", set high.
    const lowerText = text.toLowerCase();
    if (lowerText.includes("urgent") || lowerText.includes("high priority") || lowerText.includes("important")) {
      setNewPriority("high");
    } else if (lowerText.includes("low") || lowerText.includes("easy")) {
      setNewPriority("low");
    }

    // Auto extract possible categories
    const categoriesSet = ["Travel", "Exploration", "Work", "Urgent", "Personal", "Health", "Home"];
    for (const cat of categoriesSet) {
      if (lowerText.includes(cat.toLowerCase())) {
        setNewCategory(cat);
        break;
      }
    }
  };

  // Import calendar event into to-do checklist
  const handleImportEventAsTask = (event: CalendarEvent) => {
    if (!event.summary) return;
    const lowerSummary = event.summary.toLowerCase();
    let priority: "high" | "medium" | "low" = "medium";
    
    if (
      lowerSummary.includes("urgent") ||
      lowerSummary.includes("important") ||
      lowerSummary.includes("board") ||
      lowerSummary.includes("review") ||
      lowerSummary.includes("client")
    ) {
      priority = "high";
    } else if (lowerSummary.includes("break") || lowerSummary.includes("coffee") || lowerSummary.includes("lunch")) {
      priority = "low";
    }

    // Determine category based on keywords
    let category = "Calendar Event";
    if (lowerSummary.includes("design") || lowerSummary.includes("ui") || lowerSummary.includes("ux")) {
      category = "Design";
    } else if (lowerSummary.includes("flight") || lowerSummary.includes("trip") || lowerSummary.includes("travel")) {
      category = "Travel";
    } else if (lowerSummary.includes("sync") || lowerSummary.includes("meeting") || lowerSummary.includes("call")) {
      category = "Meeting";
    }

    handleAddNewTask(event.summary, priority, category);
  };

  // Trigger calendar scheduling details modal
  const handleOpenSyncModal = (task: Task) => {
    setTaskToSync(task);
    setSyncMinutes(30);
    setIsSyncModalOpen(true);
  };

  const handleConfirmSyncToCalendar = async () => {
    if (!accessToken || !taskToSync) return;
    
    setSyncingTaskId(taskToSync.id);
    setIsSyncModalOpen(false);
    try {
      const gcalTitle = `Schedule Focus: ${taskToSync.title}`;
      const gcalDesc = `Synchronized checklist item:\n\n- Task: ${taskToSync.title}\n- Priority: ${taskToSync.priority.toUpperCase()}\n- Category: ${taskToSync.category}\n\nManaged via Minimalist Todo Widget applet.`;
      
      await createCalendarEvent(accessToken, gcalTitle, gcalDesc, new Date().toISOString(), syncMinutes);
      
      // Update task category indicator with standard Calendar emoji
      setTasks((prev) =>
        prev.map((t) => (t.id === taskToSync.id ? { ...t, category: `${t.category || "General"} 🗓️` } : t))
      );
      
      // Reload schedule feed
      await loadCalendarEvents();
    } catch (err: any) {
      console.error(err);
      alert(`Could not export calendar event: ${err.message || err}`);
    } finally {
      setSyncingTaskId(null);
      setTaskToSync(null);
    }
  };

  // Calculate Metrics
  const pendingTasks = useMemo(() => tasks.filter((t) => !t.completed), [tasks]);
  const completedCount = tasks.length - pendingTasks.length;
  const momentumPercent = useMemo(() => {
    if (tasks.length === 0) return 100;
    return Math.round((completedCount / tasks.length) * 100);
  }, [tasks.length, completedCount]);

  // Formatted display values matching Artistic style
  const formattedDay = timeState.toLocaleDateString("en-US", { weekday: "long" });
  const formattedDate = timeState.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const formattedTime = timeState.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  return (
    <div
      id="root-widget-layout"
      className={`min-h-screen ${activeTheme.bgClass} flex items-center justify-center p-2 sm:p-6 transition-all duration-300 font-sans`}
    >
      {/* Heavy Artistic Outer Framed Design (12px outer border wrapper) */}
      <div
        id="widget-container"
        className={`w-full max-w-5xl aspect-auto min-h-[680px] rounded-3xl border-[12px] ${activeTheme.containerClass} flex flex-col md:flex-row overflow-hidden transition-all duration-300`}
      >
        
        {/* Left ASIDE Panel (Widget Sidebar) */}
        <aside
          id="widget-sidebar"
          className="w-full md:w-[380px] p-8 md:p-10 border-b md:border-b-0 md:border-r border-white/10 flex flex-col justify-between gap-8 shrink-0 bg-black/10"
        >
          {/* Section 1: Massive pending tasks indicator + Title */}
          <div className="space-y-6">
            <div className="relative group">
              {/* Giant abstract numbering from layout */}
              <h1
                id="pending-count-giant"
                className={`text-[110px] sm:text-[130px] font-black leading-none tracking-tighter opacity-10 select-none ${activeTheme.textClass}`}
              >
                {String(pendingTasks.length).padStart(2, "0")}
              </h1>
              <p
                id="pending-text-banner"
                className={`text-3xl font-light tracking-tight mt-[-28px] sm:mt-[-35px] leading-tight ${activeTheme.textClass}`}
              >
                Tasks
                <br />
                Pending.
              </p>
            </div>

            {/* Smart dynamic reminder panel (Gemini integration status) */}
            <AIPriorityPanel
              tasks={tasks}
              theme={activeTheme}
              onAddTask={(title, priority, category) => handleAddNewTask(title, priority, category)}
            />

            {/* Google Calendar sync sidebar widget block */}
            <div
              id="gcal-sidebar-card"
              className={`p-4 rounded-2xl border ${activeTheme.cardClass} space-y-3`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Calendar size={13} className="text-violet-500 shrink-0" />
                  <span className={`text-[10px] uppercase tracking-[0.25em] font-mono opacity-50 font-bold ${activeTheme.textClass}`}>
                    Google Calendar
                  </span>
                </div>
                {user && (
                  <div className="flex items-center gap-1.5 font-mono text-[9px]">
                    <button
                      id="refresh-gcal-btn"
                      onClick={loadCalendarEvents}
                      disabled={isLoadingCalendar}
                      className="text-slate-400 hover:text-violet-400 cursor-pointer p-0.5"
                      title="Sync events"
                    >
                      <RefreshCw size={11} className={isLoadingCalendar ? "animate-spin" : ""} />
                    </button>
                    <button
                      id="logout-gcal-btn"
                      onClick={handleLogout}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer p-0.5"
                      title="Disconnect calendar"
                    >
                      <LogOut size={11} />
                    </button>
                  </div>
                )}
              </div>

              {!user ? (
                <div className="space-y-2.5">
                  <p className="text-xs leading-relaxed text-slate-400 font-sans">
                    Connect your primary calendar to pull today's events, import meetings, or sync task focus time slots.
                  </p>
                  
                  {/* Google material compliance auth button */}
                  <button
                    id="signin-gcal-btn"
                    onClick={handleLogin}
                    disabled={isLoggingIn}
                    className="w-full flex items-center justify-center gap-2 h-9 px-3 py-2 rounded-xl border border-white/10 hover:border-violet-500/30 bg-black/35 hover:bg-black/55 text-xs text-slate-200 transition-all cursor-pointer font-medium active:scale-[0.98]"
                  >
                    <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-[14px] h-[14px] shrink-0">
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                      <path fill="none" d="M0 0h48v48H0z"></path>
                    </svg>
                    <span>{isLoggingIn ? "Authorizing..." : "Sign in with Google"}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {/* Google profile card info */}
                  <div className="flex items-center gap-2 border-b border-white/5 pb-1.5 cursor-default">
                    {user.photoURL && (
                      <img referrerPolicy="no-referrer" src={user.photoURL} className="w-5 h-5 rounded-full border border-white/10" alt="profile" />
                    )}
                    <div className="min-w-0">
                      <p className={`text-[10px] font-semibold leading-none truncate ${activeTheme.textClass}`}>{user.displayName}</p>
                      <p className="text-[8.5px] text-slate-500 leading-none mt-0.5">Online schedule synced</p>
                    </div>
                  </div>

                  {/* Today's Schedule events list */}
                  <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-0.5">
                    {isLoadingCalendar ? (
                      <div className="py-4 flex flex-col items-center justify-center">
                        <div className="w-4 h-4 border border-violet-500 border-t-transparent rounded-full animate-spin" />
                        <span className="text-[9px] text-slate-500 font-mono mt-2 uppercase tracking-wider">Syncing Schedule...</span>
                      </div>
                    ) : calendarError ? (
                      <p className="text-[9px] text-rose-400 font-mono italic leading-normal">{calendarError}</p>
                    ) : calendarEvents.length === 0 ? (
                      <p className="text-[9px] text-slate-500 leading-normal italic text-center py-2">
                        No events found on today's calendar.
                      </p>
                    ) : (
                      calendarEvents.map((event) => {
                        // Extract start times
                        const startStr = event.start.dateTime
                          ? new Date(event.start.dateTime).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })
                          : "All Day";
                        const endStr = event.end.dateTime
                          ? new Date(event.end.dateTime).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })
                          : "";
                        return (
                          <div
                            key={event.id}
                            className="flex items-start justify-between gap-1.5 p-1.5 rounded-xl bg-black/15 hover:bg-black/35 border border-white/5 hover:border-white/10 group transition-all"
                          >
                            <div className="min-w-0 flex-1">
                              <span className="text-[8px] opacity-50 font-mono block">
                                {startStr} {endStr ? ` - ${endStr}` : ""}
                              </span>
                              <p className={`text-[10px] font-medium leading-tight truncate ${activeTheme.textClass}`}>
                                {event.summary}
                              </p>
                            </div>

                            <button
                              id={`import-event-btn-${event.id}`}
                              onClick={() => handleImportEventAsTask(event)}
                              title="Import appointment, add focus checklist task"
                              className="p-1 rounded-md bg-white/5 hover:bg-violet-600/35 hover:text-violet-300 text-slate-400 transition-all cursor-pointer select-none opacity-0 group-hover:opacity-100"
                            >
                              <Plus size={10} />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Momentum Tracking Widget */}
          <div className="space-y-4">
            <div className="flex items-end justify-between font-mono">
              <div className="space-y-1">
                <span className={`text-[10px] uppercase tracking-[0.3em] font-medium opacity-50 block ${activeTheme.textClass}`}>
                  Momentum
                </span>
                <span className={`text-xs opacity-75 sm:block hidden ${activeTheme.textClass}`}>
                  {completedCount} of {tasks.length} done
                </span>
              </div>
              <span className={`text-2xl font-semibold tracking-tight pb-0.5 ${activeTheme.textClass}`}>
                {momentumPercent}%
              </span>
            </div>

            {/* Micro customized indicator bar */}
            <div id="momentum-progress-container" className="h-[2px] w-full bg-white/15 relative rounded-full overflow-hidden">
              <div
                id="momentum-progress"
                className={`absolute top-0 left-0 h-full transition-all duration-500 ease-out ${
                  selectedThemeId === "cyber-amber"
                    ? "bg-amber-500"
                    : selectedThemeId === "warm-clay"
                    ? "bg-orange-600"
                    : selectedThemeId === "cosmic-indigo"
                    ? "bg-violet-500"
                    : selectedThemeId === "sage-forest"
                    ? "bg-emerald-600"
                    : "bg-white"
                }`}
                style={{ width: `${momentumPercent}%` }}
              />
            </div>

            {/* Tiny theme customization panel widget line */}
            <div className="pt-4 border-t border-white/5 flex items-center justify-between gap-2 flex-wrap">
              <span className={`text-[10px] uppercase tracking-[0.2em] font-mono opacity-50 ${activeTheme.textClass}`}>
                Themes
              </span>
              <div className="flex items-center gap-1.5 bg-black/20 p-1 rounded-lg">
                {COLOR_THEMES.map((t) => (
                  <button
                    id={`theme-btn-${t.id}`}
                    key={t.id}
                    onClick={() => setSelectedThemeId(t.id)}
                    title={t.name}
                    className={`w-3.5 h-3.5 rounded-full border transition-all cursor-pointer ${
                      selectedThemeId === t.id
                        ? "border-violet-500 scale-120 ring-1 ring-violet-500/50"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                    style={{
                      backgroundColor:
                        t.id === "mono-charcoal"
                          ? "#0F0F0F"
                          : t.id === "cyber-amber"
                          ? "#f59e0b"
                          : t.id === "warm-clay"
                          ? "#ea580c"
                          : t.id === "cosmic-indigo"
                          ? "#4f46e5"
                          : "#047857",
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Right MAIN Content Panel */}
        <main
          id="widget-main-stream"
          className="flex-1 min-w-0 flex flex-col justify-between bg-black/20"
        >
          {/* Header */}
          <header className="p-6 sm:p-10 pb-4 flex flex-wrap justify-between items-start gap-4">
            <div className="space-y-1">
              <h2 className={`text-4.5xl font-serif italic font-medium leading-none tracking-tight ${activeTheme.textClass}`}>
                {formattedDay}
              </h2>
              <div className="flex items-center gap-2">
                <p className={`text-[10px] font-mono tracking-wider uppercase opacity-40 ${activeTheme.textClass}`}>
                  {formattedDate}
                </p>
                <span className="text-white/20 font-mono text-[9px]">&bull;</span>
                <p className="text-[10px] font-mono text-violet-500 uppercase font-semibold">
                  {formattedTime}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Reset to starter items shortcut */}
              <button
                id="reset-starter-btn"
                onClick={handleResetToStarters}
                title="Restore default list"
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${activeTheme.cardClass} ${activeTheme.textClass}`}
              >
                <RotateCcw size={15} />
              </button>

              {/* Toggle Manual Add Task Form button */}
              <button
                id="new-task-toggle-btn"
                onClick={() => setIsAddingOpen(!isAddingOpen)}
                className={`px-5 py-2.5 rounded-xl font-display font-medium text-xs tracking-wider uppercase transition-all duration-300 active:scale-97 cursor-pointer border ${
                  isAddingOpen
                    ? "bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30"
                    : `${activeTheme.accentClass} ${activeTheme.accentTextClass} border-transparent hover:shadow-md`
                }`}
              >
                {isAddingOpen ? "Cancel" : "New Task"}
              </button>
            </div>
          </header>

          {/* New Task Entry Expandable Area */}
          {isAddingOpen && (
            <div
              id="new-task-form-panel"
              className="px-6 sm:px-10 py-4 border-b border-white/5 bg-black/40 animate-fade-in"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddNewTask(newTitle, newPriority, newCategory, newDueDate);
                }}
                className="space-y-3.5"
              >
                <div>
                  <label className={`block text-[10px] uppercase tracking-wider opacity-60 font-mono mb-1 ${activeTheme.textClass}`}>
                    Task Description
                  </label>
                  <input
                    id="new-task-title-input"
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Design app widget layout mockups"
                    className={`w-full h-11 px-3.5 rounded-xl text-sm border bg-black/35 ${activeTheme.borderColorClass} focus:outline-none focus:border-violet-500/80 ${activeTheme.textClass}`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className={`block text-[10px] uppercase tracking-wider opacity-60 font-mono mb-1 ${activeTheme.textClass}`}>
                      Priority Level
                    </label>
                    <div className="grid grid-cols-3 gap-1 bg-black/30 p-1 rounded-xl">
                      {(["low", "medium", "high"] as const).map((pri) => (
                        <button
                          id={`priority-toggle-${pri}`}
                          key={pri}
                          type="button"
                          onClick={() => setNewPriority(pri)}
                          className={`py-1 text-[10px] font-mono rounded-lg transition-all capitalize cursor-pointer ${
                            newPriority === pri
                              ? pri === "high"
                                ? "bg-rose-600/30 text-rose-300 border border-rose-500/30 font-medium"
                                : pri === "medium"
                                ? "bg-amber-600/30 text-amber-300 border border-amber-500/30 font-medium"
                                : "bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-semibold"
                              : `text-slate-400 hover:text-white border border-transparent`
                          }`}
                        >
                          {pri}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={`block text-[10px] uppercase tracking-wider opacity-60 font-mono mb-1 ${activeTheme.textClass}`}>
                      Category/Tag
                    </label>
                    <input
                      id="new-task-category-input"
                      type="text"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      placeholder="e.g. Work, General"
                      className={`w-full h-9 px-3 rounded-xl text-xs border bg-black/35 ${activeTheme.borderColorClass} focus:outline-none focus:border-violet-500/80 ${activeTheme.textClass}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-[10px] uppercase tracking-wider opacity-60 font-mono mb-1 ${activeTheme.textClass}`}>
                      Due Date
                    </label>
                    <input
                      id="new-task-duedate-input"
                      type="date"
                      value={newDueDate}
                      onChange={(e) => setNewDueDate(e.target.value)}
                      className={`w-full h-9 px-3 rounded-xl text-xs border bg-black/35 ${activeTheme.borderColorClass} focus:outline-none focus:border-violet-500/80 ${activeTheme.textClass}`}
                    />
                  </div>
                </div>

                <button
                  id="submit-new-task-btn"
                  type="submit"
                  className="w-full h-10 mt-1 bg-violet-600 hover:bg-violet-700 text-white font-medium text-xs tracking-wider uppercase rounded-xl transition-all cursor-pointer shadow-lg shadow-violet-950/20"
                >
                  Create Task
                </button>
              </form>
            </div>
          )}

          {/* Checklist Area */}
          <section
            id="checklist-scroll-container"
            className="flex-1 px-6 sm:px-10 py-4 overflow-y-auto space-y-1 max-h-[380px] min-h-[300px]"
          >
            {tasks.length === 0 ? (
              <div id="empty-state-notice" className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className={`p-4 rounded-full bg-white/5 opacity-50`}>
                  <Sparkles size={28} className="text-violet-500" />
                </div>
                <div>
                  <h4 className={`text-sm font-semibold uppercase font-mono tracking-wider ${activeTheme.textClass}`}>
                    No Active Tasks
                  </h4>
                  <p className={`text-xs opacity-50 mt-1 max-w-[280px] mx-auto ${activeTheme.mutedTextClass}`}>
                    Type an item below, click "New Task" or use voice-to-text to kickstart your daily hustle.
                  </p>
                </div>
              </div>
            ) : (
              tasks.map((task) => (
                <TodoItem
                  key={task.id}
                  task={task}
                  theme={activeTheme}
                  onToggle={handleToggleTask}
                  onDelete={handleDeleteTask}
                  onSyncToCalendar={handleOpenSyncModal}
                  isSyncSupported={!!user}
                  isSyncing={syncingTaskId === task.id}
                />
              ))
            )}
          </section>

          {/* Footer controls & Instant Quick Add Bar */}
          <footer
            id="widget-footer-entry"
            className="p-6 sm:p-10 pt-2 border-t border-dashed border-white/5 flex flex-col sm:flex-row items-center gap-4 bg-black/5"
          >
            {/* Minimal quick append task input field */}
            <div id="quick-add-form" className="flex-1 w-full flex items-center gap-3">
              <div className="flex-1 h-14 bg-white/5 rounded-2xl flex items-center px-4.5 gap-3 border border-white/10 hover:border-violet-500/20 group transition-all">
                <Plus size={18} className="text-white/40 group-focus-within:text-violet-500 transition-colors shrink-0" />
                <input
                  id="quick-add-input"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleAddNewTask(newTitle, "medium", "General");
                    }
                  }}
                  placeholder="Start typing to quick-add task..."
                  className={`flex-1 bg-transparent text-sm font-light border-0 focus:outline-none outline-none caret-violet-500 h-full ${activeTheme.textClass}`}
                />
              </div>

              {/* Voice-to-text input widget button */}
              <VoiceInput
                theme={activeTheme}
                onTranscript={handleVoiceTranscript}
              />
            </div>

            {/* Bottom Actions Row to Clear Logs */}
            {completedCount > 0 && (
              <button
                id="clear-completed-btn"
                onClick={handleClearCompleted}
                className={`text-[9px] uppercase tracking-widest font-mono select-none px-3 py-2 rounded-lg bg-white/5 border border-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer`}
              >
                Clear Done ({completedCount})
              </button>
            )}
          </footer>
        </main>
      </div>

      {/* Dynamic Modal for Calendar Event Scheduling Duration Selection */}
      {isSyncModalOpen && taskToSync && (
        <div
          id="sync-calendar-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-fade-in"
        >
          <div
            id="sync-calendar-modal-container"
            className={`w-full max-w-sm rounded-3xl p-6 border shadow-2xl relative overflow-hidden bg-zinc-900 border-zinc-800 text-white`}
          >
            {/* Ambient visual background glow */}
            <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="text-[9px] uppercase tracking-wider font-mono text-violet-400 font-bold">
                  Schedule Event Slot
                </span>
                <h3 className="text-base font-serif italic font-medium leading-tight mt-0.5 max-w-[240px] truncate">
                  {taskToSync.title}
                </h3>
              </div>
              <button
                id="close-sync-modal-btn"
                onClick={() => {
                  setIsSyncModalOpen(false);
                  setTaskToSync(null);
                }}
                className="p-1 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                &times;
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-5 leading-relaxed">
              Plan this task as a dedicated, concentrated block of time. This will schedule a placeholder event in Google Calendar starting immediately.
            </p>

            <div className="space-y-4">
              {/* Duration picker buttons */}
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-mono mb-2">
                  Block Duration (Minutes)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {([15, 30, 45, 60] as const).map((mins) => (
                    <button
                      id={`duration-btn-${mins}`}
                      key={`duration-${mins}`}
                      type="button"
                      onClick={() => setSyncMinutes(mins)}
                      className={`py-2 rounded-xl text-xs font-mono font-medium tracking-wide transition-all cursor-pointer ${
                        syncMinutes === mins
                          ? "bg-violet-600 text-white shadow-md shadow-violet-950/20 scale-102"
                          : "bg-white/5 border border-white/5 text-slate-400 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>

              {/* Action row */}
              <div className="pt-2 flex items-center gap-3">
                <button
                  id="cancel-sync-modal-btn"
                  onClick={() => {
                    setIsSyncModalOpen(false);
                    setTaskToSync(null);
                  }}
                  className="flex-1 h-10 rounded-xl text-xs font-medium tracking-wider uppercase bg-white/5 hover:bg-white/10 text-slate-300 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="confirm-sync-modal-btn"
                  onClick={handleConfirmSyncToCalendar}
                  className="flex-1 h-10 rounded-xl text-xs font-medium tracking-wider uppercase bg-violet-600 hover:bg-violet-700 text-white transition-all cursor-pointer shadow-lg shadow-violet-950/20"
                >
                  Schedule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  app.use(express.json());

  const PORT = 3000;

  // Lazy initialize GoogleGenAI to prevent crashing at startup if the key is missing or blank
  let aiClient: GoogleGenAI | null = null;
  function getAI(): GoogleGenAI {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY environment variable is required but missing.");
      }
      aiClient = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
    return aiClient;
  }

  // API endpoint for smart AI-driven priority reminders
  app.post("/api/ai-reminders", async (req, res) => {
    try {
      const { tasks, timeOfDay } = req.body;
      const ai = getAI();

      const taskString = Array.isArray(tasks) && tasks.length > 0
        ? tasks.map((t: any) => `- [${t.completed ? "x" : " "}] ${t.title} (Priority: ${t.priority || "medium"}, Category: ${t.category || "General"}, CreateDate: ${t.createdAt || "N/A"}, DueDate: ${t.dueDate || "None"}, ID: ${t.id})`).join("\n")
        : "No tasks currently logged.";

      const systemPrompt = `You are a productivity widget assistant. Analyze the user's checklist. 
Analyze the task priorities, their due dates (compare with the active date), and guess productive habits to proactively remind the user of upcoming or overdue tasks.
Identify the single most high-impact unfinished task to focus on first (especially if overdue or high priority).
Generate a concise priority reminder, reasoning, daily micro-productivity tip suggesting the optimal time for completion (e.g. 'morning', 'after lunch', 'late clockout'), and suggested break schedule.
If there are no tasks, recommend 3 starter, high-quality focus items for the user, and generate empty values or placeholders for the focusTaskId.
Be high-impact, minimalist, motivational, and extremely brief (max 1-2 short sentences per section).`;

      const prompt = `Current Local Time Context / Day Period: ${timeOfDay || "Morning"}
List of current to-do items:
${taskString}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              focusTaskId: {
                type: Type.STRING,
                description: "The ID of the task that the user should focus on first, or empty if none matches."
              },
              reasoning: {
                type: Type.STRING,
                description: "Short, impactful phrase explaining why this task is the current focal point."
              },
              reminder: {
                type: Type.STRING,
                description: "A highly striking, brief motivational message (max 80 chars) for a widgets display board."
              },
              actionableTip: {
                type: Type.STRING,
                description: "A tailored, bite-sized productivity tip (max 100 chars)."
              },
              suggestedBreakTime: {
                type: Type.STRING,
                description: "A micro-break suggestion based on task list (e.g., 'Take a deep breath and stretch for 2m after this task')."
              },
              suggestedTasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    category: { type: Type.STRING }
                  },
                  required: ["title", "priority"]
                },
                description: "If the list has 0 or 1 item, suggest 3 elegant, high-impact minimalist starters (e.g., plan day, hydrate, review goal)."
              }
            },
            required: ["focusTaskId", "reasoning", "reminder", "actionableTip", "suggestedBreakTime"]
          }
        }
      });

      const resultText = response.text || "{}";
      const cleanJson = JSON.parse(resultText.trim());
      res.json(cleanJson);
    } catch (error: any) {
      console.error("AI Reminders API Error: ", error);
      res.status(500).json({
        error: error.message || "Failed to generate priority insights",
        fallback: true,
        reminder: "Power through your checklist. Take it one singular focus at a time.",
        actionableTip: "Pick the item you've been avoiding most and work on it for just 5 minutes right now.",
        reasoning: "Action cures hesitation.",
        suggestedBreakTime: "After any completed task, treat yourself to 2 minutes of deliberate breathing."
      });
    }
  });

  // Serve static assets in production or mount Vite middleware in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening at http://0.0.0.0:${PORT}`);
  });
}

startServer();

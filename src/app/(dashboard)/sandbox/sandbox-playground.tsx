"use client";

import { useState, useRef, useEffect } from "react";
import {
  SandpackProvider,
  SandpackLayout,
  SandpackCodeEditor,
  SandpackPreview,
  SandpackConsole,
  SandpackFileExplorer,
  useSandpack,
} from "@codesandbox/sandpack-react";
import {
  RotateCcw,
  Maximize2,
  Minimize2,
  Terminal,
  Eye,
  FolderTree,
  Bot,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type Template = "vanilla" | "vanilla-ts" | "react" | "react-ts" | "static";

const dracula = {
  colors: {
    surface1: "#282a36",
    surface2: "#21222c",
    surface3: "#44475a",
    clickable: "#6272a4",
    base: "#f8f8f2",
    disabled: "#6272a4",
    hover: "#f8f8f2",
    accent: "#bd93f9",
    error: "#ff5555",
    errorSurface: "#44475a",
  },
  syntax: {
    plain: "#f8f8f2",
    comment: { color: "#6272a4", fontStyle: "italic" as const },
    keyword: "#ff79c6",
    tag: "#ff79c6",
    punctuation: "#f8f8f2",
    definition: "#50fa7b",
    property: "#66d9ef",
    static: "#bd93f9",
    string: "#f1fa8c",
  },
  font: {
    body: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"Fira Mono", Menlo, Consolas, monospace',
    size: "13px",
    lineHeight: "20px",
  },
};

const TEMPLATES: Record<Template, { name: string; icon: string; template: string; files: Record<string, string> }> = {
  vanilla: {
    name: "Vanilla JS",
    icon: "🟨",
    template: "vanilla",
    files: {
      "/index.js": `let count = 0;
const btn = document.getElementById('btn');
const output = document.getElementById('output');

btn.addEventListener('click', () => {
  count++;
  output.textContent = 'Clicked ' + count + ' times!';
});

console.log('Sandbox ready!');`,
      "/index.html": `<!DOCTYPE html>
<html>
<head>
  <title>Sandbox</title>
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <div id="app">
    <h1>Hello Sandbox!</h1>
    <p>Start experimenting below.</p>
    <button id="btn">Click me</button>
    <div id="output"></div>
  </div>
  <script src="/index.js"></script>
</body>
</html>`,
      "/styles.css": `body {
  font-family: system-ui, sans-serif;
  padding: 2rem;
  background: linear-gradient(135deg, #667eea, #764ba2);
  min-height: 100vh;
  margin: 0;
}
#app {
  background: white;
  padding: 2rem;
  border-radius: 1rem;
  max-width: 500px;
  margin: 0 auto;
}
button {
  background: #667eea;
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 0.5rem;
  cursor: pointer;
}
#output {
  margin-top: 1rem;
  padding: 1rem;
  background: #f5f5f5;
  border-radius: 0.5rem;
  min-height: 40px;
}`,
    },
  },
  "vanilla-ts": {
    name: "TypeScript",
    icon: "🔷",
    template: "vanilla-ts",
    files: {
      "/index.ts": `interface User {
  name: string;
  age: number;
}

function greet(user: User): string {
  return 'Hello, ' + user.name + '!';
}

const user: User = { name: "Developer", age: 25 };
console.log(greet(user));

const app = document.getElementById("app");
if (app) {
  app.textContent = greet(user);
}`,
    },
  },
  react: {
    name: "React",
    icon: "⚛️",
    template: "react",
    files: {
      "/App.js": `import { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <div style={{ padding: '2rem', textAlign: 'center', fontFamily: 'system-ui' }}>
      <h1 style={{ color: '#61dafb' }}>React Sandbox</h1>
      <p style={{ fontSize: '3rem', margin: '1rem 0' }}>{count}</p>
      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
        <button
          onClick={() => setCount(c => c - 1)}
          style={{ padding: '0.5rem 1rem', fontSize: '1.5rem', cursor: 'pointer' }}
        >
          -
        </button>
        <button
          onClick={() => setCount(c => c + 1)}
          style={{ padding: '0.5rem 1rem', fontSize: '1.5rem', cursor: 'pointer' }}
        >
          +
        </button>
      </div>
    </div>
  );
}`,
    },
  },
  "react-ts": {
    name: "React + TS",
    icon: "⚛️🔷",
    template: "react-ts",
    files: {
      "/App.tsx": `import { useState } from 'react';

interface Todo {
  id: number;
  text: string;
  done: boolean;
}

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [input, setInput] = useState('');

  const addTodo = () => {
    if (!input.trim()) return;
    setTodos([...todos, { id: Date.now(), text: input, done: false }]);
    setInput('');
  };

  const toggle = (id: number) => {
    setTodos(todos.map(t => t.id === id ? { ...t, done: !t.done } : t));
  };

  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui', maxWidth: 400, margin: '0 auto' }}>
      <h1>Todo App</h1>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addTodo()}
          placeholder="What needs to be done?"
          style={{ flex: 1, padding: '0.5rem' }}
        />
        <button onClick={addTodo} style={{ padding: '0.5rem 1rem' }}>Add</button>
      </div>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {todos.map(t => (
          <li
            key={t.id}
            onClick={() => toggle(t.id)}
            style={{
              padding: '0.75rem',
              marginBottom: '0.5rem',
              background: '#f5f5f5',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              textDecoration: t.done ? 'line-through' : 'none',
              opacity: t.done ? 0.6 : 1
            }}
          >
            {t.done ? '✅' : '⬜'} {t.text}
          </li>
        ))}
      </ul>
      {todos.length === 0 && <p style={{ color: '#999', textAlign: 'center' }}>No todos yet!</p>}
    </div>
  );
}`,
    },
  },
  static: {
    name: "HTML/CSS",
    icon: "🎨",
    template: "static",
    files: {
      "/index.html": `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Creative Sandbox</title>
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <div class="container">
    <h1 class="title">
      <span>Design</span>
      <span>Something</span>
      <span>Beautiful</span>
    </h1>
    <div class="cards">
      <div class="card">
        <div class="icon">🎨</div>
        <h3>Create</h3>
      </div>
      <div class="card">
        <div class="icon">✨</div>
        <h3>Style</h3>
      </div>
      <div class="card">
        <div class="icon">🚀</div>
        <h3>Launch</h3>
      </div>
    </div>
  </div>
</body>
</html>`,
      "/styles.css": `* { margin: 0; padding: 0; box-sizing: border-box; }

body {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1a1a2e, #16213e);
  font-family: system-ui, sans-serif;
}

.container { text-align: center; padding: 2rem; }

.title span {
  display: block;
  font-size: 3rem;
  font-weight: bold;
  background: linear-gradient(45deg, #ff6b6b, #feca57, #48dbfb, #ff9ff3);
  background-size: 300% 300%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: gradient 5s ease infinite;
}

@keyframes gradient {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.cards {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin-top: 2rem;
}

.card {
  background: rgba(255,255,255,0.1);
  padding: 2rem;
  border-radius: 1rem;
  color: white;
  transition: transform 0.3s;
  cursor: pointer;
}

.card:hover { transform: translateY(-5px); }
.icon { font-size: 2rem; margin-bottom: 0.5rem; }`,
    },
  },
};

// AI Chat Panel Component
function AIChatPanel({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([
    { role: "assistant", content: "Hi! I'm here to help you code. Ask me to explain something, generate code, or help debug!" }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { sandpack } = useSandpack();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const getCodeContext = () => {
    const files = sandpack.files;
    let context = "Current code:\n";
    Object.entries(files).forEach(([path, file]) => {
      if (typeof file === 'object' && 'code' in file) {
        context += `\n--- ${path} ---\n${file.code}\n`;
      }
    });
    return context;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      const codeContext = getCodeContext();
      const response = await fetch("/api/sandbox/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, { role: "user", content: userMessage }],
          codeContext,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response");
      }

      const data = await response.json();
      setMessages(prev => [...prev, { role: "assistant", content: data.message }]);
    } catch {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "Sorry, I couldn't process that. Make sure you have an AI API configured in `/api/sandbox/chat`."
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickPrompts = [
    "Explain this code",
    "How can I improve this?",
    "Add a new feature",
    "Help me debug",
  ];

  return (
    <div className="flex flex-col h-full bg-card border-l">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-primary" />
          <span className="font-medium">AI Assistant</span>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={cn(
              "flex gap-3",
              msg.role === "user" ? "justify-end" : "justify-start"
            )}
          >
            {msg.role === "assistant" && (
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Sparkles className="h-4 w-4 text-primary" />
              </div>
            )}
            <div
              className={cn(
                "rounded-lg px-4 py-2 max-w-[85%]",
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted"
              )}
            >
              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-primary animate-pulse" />
            </div>
            <div className="bg-muted rounded-lg px-4 py-2">
              <p className="text-sm text-muted-foreground">Thinking...</p>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick prompts */}
      <div className="px-4 py-2 border-t flex gap-2 flex-wrap">
        {quickPrompts.map((prompt) => (
          <button
            key={prompt}
            onClick={() => setInput(prompt)}
            className="text-xs px-2 py-1 rounded-full bg-muted hover:bg-muted/80 text-muted-foreground"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about your code..."
            className="flex-1 px-3 py-2 rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            disabled={isLoading}
          />
          <Button type="submit" size="sm" disabled={isLoading || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}

// Wrapper to access Sandpack context
function SandboxWithAI({
  showAI,
  onCloseAI,
}: {
  showAI: boolean;
  onCloseAI: () => void;
}) {
  return (
    <SandpackLayout className="!rounded-none !border-0 h-full">
      <SandpackCodeEditor
        showLineNumbers
        showInlineErrors
        style={{ flex: 1 }}
      />
      <SandpackPreview showRefreshButton style={{ flex: 1 }} />
      {showAI && (
        <div style={{ width: 350, minWidth: 300 }}>
          <AIChatPanel onClose={onCloseAI} />
        </div>
      )}
    </SandpackLayout>
  );
}

type SandboxPlaygroundProps = {
  initialTemplate?: Template;
  simple?: boolean;
};

export function SandboxPlayground({
  initialTemplate = "react",
  simple = false,
}: SandboxPlaygroundProps) {
  const [template, setTemplate] = useState<Template>(initialTemplate);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFiles, setShowFiles] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [key, setKey] = useState(0);

  const config = TEMPLATES[template];

  const handleTemplateChange = (value: Template) => {
    setTemplate(value);
    setKey((k) => k + 1);
  };

  // Simple mode: no template picker, no AI toggle, no fullscreen.
  if (simple) {
    return (
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/30">
          <div className="space-y-0.5">
            <p className="text-sm font-medium">Play with this tiny page</p>
            <p className="text-xs text-muted-foreground max-w-xl">
              Try changing one word or colour in the code. The preview will
              update on its own. If it feels messy, press Reset.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setKey((k) => k + 1)}
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
            Reset
          </Button>
        </div>
        <div style={{ height: 420 }}>
          <SandpackProvider
            key={`${template}-${key}`}
            template={
              config.template as
                | "vanilla"
                | "vanilla-ts"
                | "react"
                | "react-ts"
                | "static"
            }
            files={config.files}
            theme={dracula}
            options={{
              autorun: true,
              autoReload: true,
              recompileMode: "delayed",
              recompileDelay: 500,
            }}
          >
            <SandpackLayout className="!rounded-none !border-0 h-full">
              <SandpackCodeEditor
                showLineNumbers
                showInlineErrors
                style={{ flex: 1 }}
              />
              <SandpackPreview showRefreshButton style={{ flex: 1 }} />
            </SandpackLayout>
          </SandpackProvider>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-xl border bg-card overflow-hidden",
        isFullscreen && "fixed inset-4 z-50 shadow-2xl"
      )}
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/30">
        <div className="flex items-center gap-3">
          <Select
            value={template}
            onValueChange={(v) => handleTemplateChange(v as Template)}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TEMPLATES).map(([k, cfg]) => (
                <SelectItem key={k} value={k}>
                  <span className="flex items-center gap-2">
                    <span>{cfg.icon}</span>
                    <span>{cfg.name}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="ghost" size="sm" onClick={() => setKey((k) => k + 1)}>
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
            Reset
          </Button>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant={showAI ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setShowAI(!showAI)}
            className="gap-1.5"
          >
            <Bot className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">AI Help</span>
          </Button>
          <div className="w-px h-4 bg-border mx-1" />
          <Button
            variant={showFiles ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setShowFiles(!showFiles)}
          >
            <FolderTree className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsFullscreen(!isFullscreen)}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Editor */}
      <div style={{ height: isFullscreen ? "calc(100vh - 8rem)" : 500 }}>
        <SandpackProvider
          key={`${template}-${key}`}
          template={
            config.template as
              | "vanilla"
              | "vanilla-ts"
              | "react"
              | "react-ts"
              | "static"
          }
          files={config.files}
          theme={dracula}
          options={{
            autorun: true,
            autoReload: true,
            recompileMode: "delayed",
            recompileDelay: 500,
          }}
        >
          <SandboxWithAI showAI={showAI} onCloseAI={() => setShowAI(false)} />
        </SandpackProvider>
      </div>
    </div>
  );
}

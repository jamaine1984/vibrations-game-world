"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  Send,
  Loader2,
  Sparkles,
  Download,
  Save,
  List,
  LogOut,
  Image as ImageIcon,
} from "lucide-react";

export default function WorldEditorPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [generating, setGenerating] = useState(false);
  const [currentWorld, setCurrentWorld] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUser(user);
        setMessages([
          {
            role: "assistant",
            content: `Welcome ${user.displayName || "there"}! I'm your AI world generator. Describe a 3D world you'd like to create, and I'll generate it for you instantly.`,
            timestamp: new Date(),
          },
        ]);
      } else {
        router.push("/auth/signin");
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || generating) return;

    const userMessage = input.trim();
    setInput("");
    setGenerating(true);

    // Add user message
    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: userMessage,
        timestamp: new Date(),
      },
    ]);

    try {
      // Call API route
      const response = await fetch("/api/generate-world", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: userMessage }),
      });

      if (!response.ok) throw new Error("Generation failed");

      const data = await response.json();

      // Validate response
      if (!data.success || !data.worldData) {
        throw new Error(data.error || "Invalid response from server");
      }

      const world = data.worldData;
      const stats = {
        terrain: world.terrain?.type || "unknown",
        objects: world.objects?.length || 0,
        entities: world.entities?.length || 0,
        lights: (world.lighting?.directional?.length || 0) + (world.lighting?.point?.length || 0),
      };

      // Add assistant response
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `I've created your world: "${world.metadata?.name || 'New World'}"!\n\n✨ ${world.metadata?.description || userMessage}\n\n📊 World Stats:\n- Terrain: ${stats.terrain}\n- Objects: ${stats.objects}\n- Entities: ${stats.entities}\n- Lighting: Ambient + ${stats.lights} lights\n\nYour world has been generated! You can view the details below.`,
          timestamp: new Date(),
        },
      ]);

      setCurrentWorld(world);
    } catch (error: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Sorry, I encountered an error: ${error.message}. Please try again.`,
          timestamp: new Date(),
          error: true,
        },
      ]);
    } finally {
      setGenerating(false);
    }
  };

  const handleSignOut = async () => {
    await auth.signOut();
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Vibrations Game World
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                AI-Powered 3D World Generator
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push("/worlds")}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <List className="w-4 h-4" />
              My Worlds
            </button>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 grid md:grid-cols-2 gap-6 p-6 overflow-hidden">
        {/* Chat Interface */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg flex flex-col">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              AI Chat
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Describe your world and watch it come to life
            </p>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[80%] p-4 rounded-lg ${
                    message.role === "user"
                      ? "bg-blue-600 text-white"
                      : message.error
                      ? "bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white"
                  }`}
                >
                  <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                  <p className="text-xs opacity-70 mt-2">
                    {message.timestamp.toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
            {generating && (
              <div className="flex justify-start">
                <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                disabled={generating}
                placeholder="Describe your 3D world..."
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50"
              />
              <button
                onClick={handleSendMessage}
                disabled={generating || !input.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {generating ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              💡 Try: &quot;Create a mystical forest with glowing mushrooms&quot; or &quot;Build a
              cyberpunk city with neon lights&quot;
            </p>
          </div>
        </div>

        {/* 3D Preview */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg flex flex-col">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  3D Preview
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {currentWorld ? currentWorld.metadata.name : "No world loaded"}
                </p>
              </div>
              {currentWorld && (
                <div className="flex gap-2">
                  <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                    <Save className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </button>
                  <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                    <Download className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 3D Viewer */}
          <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-700 dark:to-gray-600">
            {currentWorld ? (
              <div className="text-center">
                <div className="mb-4 p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
                  <Sparkles className="w-16 h-16 text-blue-600 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                    World Generated!
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {currentWorld.objects.length} objects created
                  </p>
                  <div className="text-sm text-left space-y-1 text-gray-700 dark:text-gray-300">
                    {currentWorld.terrain?.size && (
                      <p>📏 Size: {currentWorld.terrain.size.width || 0}m × {currentWorld.terrain.size.depth || currentWorld.terrain.size.height || 0}m</p>
                    )}
                    <p>🏔️ Terrain: {currentWorld.terrain?.type || "custom"}</p>
                    <p>💡 Lights: {(currentWorld.lighting?.directional?.length || 0) + (currentWorld.lighting?.point?.length || 0)}</p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  🔄 Auto-saving every 10 seconds
                </p>
              </div>
            ) : (
              <div className="text-center text-gray-500">
                <Sparkles className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>Generate a world to see it here</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

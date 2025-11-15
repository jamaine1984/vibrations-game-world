"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, Box, Download, Save } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-purple-900 dark:to-gray-900">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <header className="text-center mb-16">
          <div className="flex items-center justify-center mb-4">
            <Box className="w-16 h-16 text-blue-600 animate-pulse" />
          </div>
          <h1 className="text-6xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Vibrations Game World
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Generate stunning 3D game worlds with AI. Save automatically. Download instantly.
          </p>
        </header>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          <FeatureCard
            icon={<Sparkles className="w-8 h-8" />}
            title="AI-Powered Generation"
            description="Describe your world in natural language and watch it come to life instantly"
          />
          <FeatureCard
            icon={<Save className="w-8 h-8" />}
            title="Auto-Save System"
            description="Never lose progress with automatic saves every 10 seconds to Firebase"
          />
          <FeatureCard
            icon={<Download className="w-8 h-8" />}
            title="Instant Download"
            description="Download your complete 3D world as GLB, JSON, or packaged ZIP"
          />
        </div>

        {/* CTA Buttons */}
        <div className="flex justify-center gap-4 mb-12">
          <Link
            href="/auth/signin"
            className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-lg transition-colors shadow-lg"
          >
            Get Started
          </Link>
          <Link
            href="/world-editor"
            className="px-8 py-4 bg-white hover:bg-gray-50 text-blue-600 border-2 border-blue-600 rounded-lg font-semibold text-lg transition-colors shadow-lg"
          >
            Try Demo
          </Link>
        </div>

        {/* Example Prompt */}
        <div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8">
          <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">
            Try a prompt like:
          </h3>
          <div className="space-y-3">
            <PromptExample text="Create a mystical forest with glowing mushrooms and ancient ruins" />
            <PromptExample text="Generate a cyberpunk city with neon lights and flying vehicles" />
            <PromptExample text="Build a desert oasis with palm trees and ancient pyramids" />
            <PromptExample text="Design an underwater world with coral reefs and sunken treasure" />
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow">
      <div className="text-blue-600 mb-4">{icon}</div>
      <h3 className="text-xl font-bold mb-2 text-gray-800 dark:text-white">{title}</h3>
      <p className="text-gray-600 dark:text-gray-300">{description}</p>
    </div>
  );
}

function PromptExample({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors cursor-pointer">
      <Sparkles className="w-5 h-5 text-purple-500 flex-shrink-0" />
      <p className="text-gray-700 dark:text-gray-200">{text}</p>
    </div>
  );
}

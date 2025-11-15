"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  deleteDoc,
} from "firebase/firestore";
import {
  Sparkles,
  Download,
  Trash2,
  ArrowLeft,
  Loader2,
  Eye,
  Calendar,
  Layers,
} from "lucide-react";
import Link from "next/link";

export default function WorldsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [worlds, setWorlds] = useState<any[]>([]);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user);
        await loadWorlds(user.uid);
      } else {
        router.push("/auth/signin");
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  const loadWorlds = async (userId: string) => {
    try {
      const worldsQuery = query(
        collection(db, "worlds"),
        where("ownerId", "==", userId),
        orderBy("lastUpdated", "desc")
      );

      const snapshot = await getDocs(worldsQuery);
      const worldsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setWorlds(worldsData);
    } catch (error) {
      console.error("Failed to load worlds:", error);
    }
  };

  const handleDelete = async (worldId: string) => {
    if (!confirm("Are you sure you want to delete this world?")) return;

    setDeleting(worldId);
    try {
      await deleteDoc(doc(db, "worlds", worldId));
      setWorlds(worlds.filter((w) => w.id !== worldId));
    } catch (error) {
      console.error("Failed to delete world:", error);
      alert("Failed to delete world");
    } finally {
      setDeleting(null);
    }
  };

  const handleDownload = async (worldId: string) => {
    try {
      alert("Download functionality will be implemented with Cloud Functions");
    } catch (error) {
      console.error("Download failed:", error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/world-editor"
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  My Worlds
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {worlds.length} world{worlds.length !== 1 ? "s" : ""} created
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Worlds Grid */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {worlds.length === 0 ? (
          <div className="text-center py-20">
            <Sparkles className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              No worlds yet
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Start creating amazing 3D worlds with AI
            </p>
            <Link
              href="/world-editor"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
            >
              <Sparkles className="w-5 h-5" />
              Create Your First World
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {worlds.map((world) => (
              <div
                key={world.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow"
              >
                {/* Preview */}
                <div className="h-48 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 flex items-center justify-center">
                  <Layers className="w-16 h-16 text-blue-600 dark:text-blue-400" />
                </div>

                {/* Info */}
                <div className="p-4">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 truncate">
                    {world.name}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
                    {world.description}
                  </p>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 mb-4">
                    <div className="flex items-center gap-1">
                      <Layers className="w-4 h-4" />
                      {world.worldData?.objects?.length || 0} objects
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {world.lastUpdated?.toDate
                        ? new Date(world.lastUpdated.toDate()).toLocaleDateString()
                        : "Recently"}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => router.push(`/world-editor?worldId=${world.id}`)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-semibold"
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </button>
                    <button
                      onClick={() => handleDownload(world.id)}
                      className="p-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(world.id)}
                      disabled={deleting === world.id}
                      className="p-2 border border-red-300 dark:border-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 text-red-600 rounded-lg transition-colors disabled:opacity-50"
                    >
                      {deleting === world.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

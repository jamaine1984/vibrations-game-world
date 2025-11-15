/**
 * World Generation Cloud Functions
 * Handles AI-powered world generation via Groq
 */

const functions = require('firebase-functions');
const admin = require('firebase-admin');
const WorldGenerator = require('../../backend/worldGenerator');
const MLKit = require('../../backend/mlKit');

/**
 * Generate world from prompt (callable)
 */
exports.generateWorld = functions
  .runWith({ timeoutSeconds: 300, memory: '1GB' })
  .https.onCall(async (data, context) => {
    // Check authentication
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { prompt, worldName, useMLEnhancement, referenceImageURL } = data;
    const userId = context.auth.uid;

    if (!prompt) {
      throw new functions.https.HttpsError('invalid-argument', 'Prompt is required');
    }

    try {
      console.log(`Generating world for user ${userId}: ${prompt}`);

      // Initialize generator
      const groqApiKey = process.env.GROQ_API_KEY;
      if (!groqApiKey) {
        throw new Error('GROQ_API_KEY not configured');
      }

      const generator = new WorldGenerator(groqApiKey);

      // ML enhancement if requested
      let enhancedPrompt = prompt;
      if (useMLEnhancement && referenceImageURL) {
        const mlKit = new MLKit();
        const analysis = await mlKit.analyzeImage(referenceImageURL, userId);
        enhancedPrompt = mlKit.enhanceWorldPrompt(prompt, analysis);
      }

      // Get user info
      const userDoc = await admin.firestore().collection('users').doc(userId).get();
      const displayName = userDoc.exists ? userDoc.data().displayName : 'Anonymous';

      // Generate world
      const worldData = await generator.generate(enhancedPrompt, {
        worldName: worldName || 'Untitled World',
        author: displayName,
      });

      // Save to Firestore
      const worldId = `world_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      const worldDoc = {
        id: worldId,
        ownerId: userId,
        name: worldData.metadata.name,
        description: prompt,
        worldData,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
        saveHistory: [],
        isPublic: false,
      };

      await admin.firestore().collection('worlds').doc(worldId).set(worldDoc);

      // Save to Storage
      const bucket = admin.storage().bucket();
      const filePath = `worlds/${userId}/${worldId}/world.json`;
      const file = bucket.file(filePath);

      await file.save(JSON.stringify(worldData, null, 2), {
        contentType: 'application/json',
        metadata: {
          cacheControl: 'public, max-age=3600',
          metadata: {
            worldId,
            userId,
            createdAt: new Date().toISOString(),
          },
        },
      });

      await file.makePublic();
      const worldDataURL = `https://storage.googleapis.com/${bucket.name}/${filePath}`;

      // Update Firestore with storage URL
      await admin.firestore().collection('worlds').doc(worldId).update({
        worldDataURL,
      });

      console.log(`World generated successfully: ${worldId}`);

      return {
        success: true,
        worldId,
        worldData,
        worldDataURL,
        metadata: worldData.metadata,
      };
    } catch (error) {
      console.error('World generation failed:', error);
      throw new functions.https.HttpsError('internal', `Failed to generate world: ${error.message}`);
    }
  });

/**
 * Modify existing world (callable)
 */
exports.modifyWorld = functions
  .runWith({ timeoutSeconds: 180, memory: '512MB' })
  .https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { worldId, modifications } = data;
    const userId = context.auth.uid;

    try {
      // Get world
      const worldDoc = await admin.firestore().collection('worlds').doc(worldId).get();

      if (!worldDoc.exists) {
        throw new functions.https.HttpsError('not-found', 'World not found');
      }

      const worldData = worldDoc.data();

      // Verify ownership
      if (worldData.ownerId !== userId) {
        throw new functions.https.HttpsError('permission-denied', 'Not authorized to modify this world');
      }

      // Initialize generator
      const groqApiKey = process.env.GROQ_API_KEY;
      const generator = new WorldGenerator(groqApiKey);

      // Modify world
      const updatedWorldData = await generator.modify(worldData.worldData, modifications);

      // Update Firestore
      await worldDoc.ref.update({
        worldData: updatedWorldData,
        lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
      });

      console.log(`World modified: ${worldId}`);

      return {
        success: true,
        worldData: updatedWorldData,
      };
    } catch (error) {
      console.error('World modification failed:', error);
      throw new functions.https.HttpsError('internal', error.message);
    }
  });

/**
 * Delete world (callable)
 */
exports.deleteWorld = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { worldId } = data;
  const userId = context.auth.uid;

  try {
    // Get world
    const worldDoc = await admin.firestore().collection('worlds').doc(worldId).get();

    if (!worldDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'World not found');
    }

    const worldData = worldDoc.data();

    // Verify ownership
    if (worldData.ownerId !== userId) {
      throw new functions.https.HttpsError('permission-denied', 'Not authorized to delete this world');
    }

    // Delete from Firestore
    await worldDoc.ref.delete();

    // Delete saves
    const saves = await admin.firestore().collection('saves').where('worldId', '==', worldId).get();

    const batch = admin.firestore().batch();
    saves.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();

    // Delete from Storage
    const bucket = admin.storage().bucket();
    const worldPath = `worlds/${userId}/${worldId}/`;
    const savesPath = `saves/${userId}/${worldId}/`;

    await bucket.deleteFiles({ prefix: worldPath });
    await bucket.deleteFiles({ prefix: savesPath });

    console.log(`World deleted: ${worldId}`);

    return { success: true };
  } catch (error) {
    console.error('World deletion failed:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

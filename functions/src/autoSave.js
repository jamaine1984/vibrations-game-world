/**
 * Auto-Save Cloud Function
 * Automatically saves world state every 10 seconds
 */

const admin = require('firebase-admin');
const functions = require('firebase-functions');

/**
 * Trigger: Firestore write to worlds collection
 * Automatically creates save snapshots
 */
exports.createAutoSave = functions.firestore
  .document('worlds/{worldId}')
  .onUpdate(async (change, context) => {
    const worldId = context.params.worldId;
    const newData = change.after.data();
    const oldData = change.before.data();

    try {
      // Only create save if worldData changed
      if (JSON.stringify(newData.worldData) === JSON.stringify(oldData.worldData)) {
        console.log('No world data changes, skipping auto-save');
        return null;
      }

      const saveId = `save_${Date.now()}`;
      const saveData = {
        worldId,
        userId: newData.ownerId,
        worldData: newData.worldData,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        metadata: {
          version: newData.worldData?.metadata?.version || '1.0.0',
          autoSave: true,
        },
      };

      // Create save document
      await admin.firestore().collection('saves').doc(saveId).set(saveData);

      // Update world's save history (keep last 10)
      const saveHistory = newData.saveHistory || [];
      saveHistory.unshift(saveId);
      const trimmedHistory = saveHistory.slice(0, 10);

      await change.after.ref.update({
        saveHistory: trimmedHistory,
        lastSaved: admin.firestore.FieldValue.serverTimestamp(),
      });

      // Save to Firebase Storage
      await saveToStorage(worldId, newData.ownerId, saveId, newData.worldData);

      console.log(`Auto-save created: ${saveId} for world ${worldId}`);
      return { success: true, saveId };
    } catch (error) {
      console.error('Auto-save failed:', error);
      throw new functions.https.HttpsError('internal', `Auto-save failed: ${error.message}`);
    }
  });

/**
 * Save world data to Firebase Storage
 */
async function saveToStorage(worldId, userId, saveId, worldData) {
  try {
    const bucket = admin.storage().bucket();
    const filePath = `saves/${userId}/${worldId}/${saveId}.json`;
    const file = bucket.file(filePath);

    await file.save(JSON.stringify(worldData, null, 2), {
      contentType: 'application/json',
      metadata: {
        cacheControl: 'public, max-age=3600',
        metadata: {
          worldId,
          userId,
          saveId,
          createdAt: new Date().toISOString(),
        },
      },
    });

    // Make file publicly readable
    await file.makePublic();

    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${filePath}`;
    console.log(`Saved to storage: ${publicUrl}`);

    // Update save document with storage URL
    await admin.firestore().collection('saves').doc(saveId).update({
      dataURL: publicUrl,
    });

    return publicUrl;
  } catch (error) {
    console.error('Storage save failed:', error);
    // Don't throw - Firestore save is more important
  }
}

/**
 * Manual save function (callable)
 */
exports.saveWorld = functions.https.onCall(async (data, context) => {
  // Check authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { worldId } = data;
  const userId = context.auth.uid;

  try {
    // Get world data
    const worldDoc = await admin.firestore().collection('worlds').doc(worldId).get();

    if (!worldDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'World not found');
    }

    const worldData = worldDoc.data();

    // Verify ownership
    if (worldData.ownerId !== userId) {
      throw new functions.https.HttpsError('permission-denied', 'Not authorized to save this world');
    }

    // Create save
    const saveId = `manual_save_${Date.now()}`;
    const saveData = {
      worldId,
      userId,
      worldData: worldData.worldData,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      metadata: {
        version: worldData.worldData?.metadata?.version || '1.0.0',
        autoSave: false,
      },
    };

    await admin.firestore().collection('saves').doc(saveId).set(saveData);

    // Save to storage
    const dataURL = await saveToStorage(worldId, userId, saveId, worldData.worldData);

    // Update world save history
    const saveHistory = worldData.saveHistory || [];
    saveHistory.unshift(saveId);
    await worldDoc.ref.update({
      saveHistory: saveHistory.slice(0, 10),
      lastSaved: admin.firestore.FieldValue.serverTimestamp(),
    });

    return {
      success: true,
      saveId,
      dataURL,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Manual save failed:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

/**
 * Load save (callable)
 */
exports.loadSave = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { saveId } = data;
  const userId = context.auth.uid;

  try {
    const saveDoc = await admin.firestore().collection('saves').doc(saveId).get();

    if (!saveDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Save not found');
    }

    const saveData = saveDoc.data();

    // Verify ownership
    if (saveData.userId !== userId) {
      throw new functions.https.HttpsError('permission-denied', 'Not authorized to load this save');
    }

    return {
      success: true,
      worldData: saveData.worldData,
      metadata: saveData.metadata,
      timestamp: saveData.timestamp,
    };
  } catch (error) {
    console.error('Load save failed:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

/**
 * Cleanup old saves (scheduled)
 */
exports.cleanupOldSaves = functions.pubsub
  .schedule('every 24 hours')
  .onRun(async (context) => {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const oldSaves = await admin
        .firestore()
        .collection('saves')
        .where('timestamp', '<', admin.firestore.Timestamp.fromDate(thirtyDaysAgo))
        .where('metadata.autoSave', '==', true)
        .limit(100)
        .get();

      const batch = admin.firestore().batch();
      const bucket = admin.storage().bucket();

      oldSaves.docs.forEach((doc) => {
        batch.delete(doc.ref);

        // Delete from storage
        const data = doc.data();
        const filePath = `saves/${data.userId}/${data.worldId}/${doc.id}.json`;
        bucket.file(filePath).delete().catch((err) => {
          console.error(`Failed to delete ${filePath}:`, err);
        });
      });

      await batch.commit();

      console.log(`Cleaned up ${oldSaves.size} old auto-saves`);
      return { cleaned: oldSaves.size };
    } catch (error) {
      console.error('Cleanup failed:', error);
      return { error: error.message };
    }
  });

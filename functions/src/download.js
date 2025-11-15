/**
 * Download Cloud Functions
 */

const functions = require('firebase-functions');
const WorldDownloader = require('../../backend/download');

/**
 * Download world as ZIP (callable)
 */
exports.downloadWorld = functions
  .runWith({ timeoutSeconds: 300, memory: '1GB' })
  .https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { worldId } = data;
    const userId = context.auth.uid;

    try {
      const downloader = new WorldDownloader();
      const result = await downloader.createPackage(worldId, userId);

      return {
        success: true,
        downloadURL: result.downloadURL,
        fileName: result.fileName,
        size: result.size,
      };
    } catch (error) {
      console.error('Download failed:', error);
      throw new functions.https.HttpsError('internal', error.message);
    }
  });

/**
 * Generate world package (HTTP)
 */
exports.generateWorldPackage = functions
  .runWith({ timeoutSeconds: 300, memory: '1GB' })
  .https.onRequest(async (req, res) => {
    // Enable CORS
    res.set('Access-Control-Allow-Origin', '*');

    if (req.method === 'OPTIONS') {
      res.set('Access-Control-Allow-Methods', 'GET, POST');
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.status(204).send('');
      return;
    }

    try {
      const { worldId } = req.body;

      if (!worldId) {
        res.status(400).json({ error: 'worldId is required' });
        return;
      }

      // This endpoint could be used for public downloads
      // For now, it requires authentication via callable function

      res.status(400).json({
        error: 'Please use the callable function "downloadWorld" instead',
      });
    } catch (error) {
      console.error('Package generation failed:', error);
      res.status(500).json({ error: error.message });
    }
  });

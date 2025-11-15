/**
 * ML Kit Cloud Functions
 */

const functions = require('firebase-functions');
const admin = require('firebase-admin');
const MLKit = require('../../backend/mlKit');

/**
 * Analyze image with ML Kit (callable)
 */
exports.analyzeImage = functions
  .runWith({ timeoutSeconds: 60, memory: '512MB' })
  .https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { imageURL } = data;
    const userId = context.auth.uid;

    if (!imageURL) {
      throw new functions.https.HttpsError('invalid-argument', 'imageURL is required');
    }

    try {
      const mlKit = new MLKit();
      const analysis = await mlKit.analyzeImage(imageURL, userId);

      return {
        success: true,
        analysis,
      };
    } catch (error) {
      console.error('Image analysis failed:', error);
      throw new functions.https.HttpsError('internal', error.message);
    }
  });

/**
 * Clear ML cache (scheduled)
 */
exports.clearMLCache = functions.pubsub
  .schedule('every 24 hours')
  .onRun(async (context) => {
    try {
      const mlKit = new MLKit();
      await mlKit.clearExpiredCache();

      console.log('ML cache cleanup completed');
      return { success: true };
    } catch (error) {
      console.error('ML cache cleanup failed:', error);
      return { error: error.message };
    }
  });

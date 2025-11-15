/**
 * Firebase ML Kit Integration
 * Provides image analysis, object detection, and semantic understanding
 * to enhance world generation
 */

const admin = require('firebase-admin');

class MLKit {
  constructor() {
    this.storage = admin.storage();
    this.firestore = admin.firestore();
  }

  /**
   * Analyze image for world generation enhancement
   * @param {string} imageURL - URL or path to image
   * @param {string} userId - User ID for caching
   * @returns {Promise<Object>} Analysis results
   */
  async analyzeImage(imageURL, userId) {
    try {
      // Check cache first
      const cached = await this.getCachedAnalysis(imageURL);
      if (cached) {
        console.log('Using cached ML analysis');
        return cached;
      }

      console.log('Analyzing image:', imageURL);

      // Download image from Firebase Storage or URL
      const imageBuffer = await this.downloadImage(imageURL);

      // Perform ML analysis
      const analysis = {
        labels: await this.detectLabels(imageBuffer),
        objects: await this.detectObjects(imageBuffer),
        colors: await this.extractColors(imageBuffer),
        semanticDescription: await this.generateSemanticDescription(imageBuffer),
        timestamp: new Date().toISOString(),
      };

      // Cache results
      await this.cacheAnalysis(imageURL, analysis, userId);

      return analysis;
    } catch (error) {
      console.error('ML analysis failed:', error);
      throw new Error(`Image analysis failed: ${error.message}`);
    }
  }

  /**
   * Detect labels/tags in image
   * @param {Buffer} imageBuffer - Image data
   * @returns {Promise<string[]>} Detected labels
   */
  async detectLabels(imageBuffer) {
    // In production, this would use Firebase ML Kit Vision API
    // For now, return mock data
    // TODO: Integrate actual ML Kit Vision API
    return [
      'landscape',
      'nature',
      'outdoor',
      'scenery',
      'environment',
    ];
  }

  /**
   * Detect objects in image
   * @param {Buffer} imageBuffer - Image data
   * @returns {Promise<Object[]>} Detected objects
   */
  async detectObjects(imageBuffer) {
    // In production, this would use Firebase ML Kit Object Detection
    // For now, return mock data
    // TODO: Integrate actual ML Kit Object Detection API
    return [
      {
        label: 'tree',
        confidence: 0.95,
        boundingBox: { x: 100, y: 50, width: 200, height: 400 },
      },
      {
        label: 'building',
        confidence: 0.88,
        boundingBox: { x: 400, y: 100, width: 300, height: 350 },
      },
      {
        label: 'person',
        confidence: 0.92,
        boundingBox: { x: 200, y: 300, width: 80, height: 150 },
      },
    ];
  }

  /**
   * Extract dominant colors from image
   * @param {Buffer} imageBuffer - Image data
   * @returns {Promise<string[]>} Hex color codes
   */
  async extractColors(imageBuffer) {
    // In production, this would analyze actual image colors
    // For now, return common natural colors
    return [
      '#4a7c59', // Forest green
      '#87ceeb', // Sky blue
      '#8b7355', // Earth brown
      '#f0e68c', // Khaki
      '#2f4f4f', // Dark slate gray
    ];
  }

  /**
   * Generate semantic description of image content
   * @param {Buffer} imageBuffer - Image data
   * @returns {Promise<string>} Semantic description
   */
  async generateSemanticDescription(imageBuffer) {
    // In production, this would use ML Kit + LLM for rich descriptions
    // For now, return generic description
    return 'A natural outdoor scene with vegetation, structures, and open sky. Suitable for creating an immersive game environment with natural and built elements.';
  }

  /**
   * Enhance world generation with ML insights
   * @param {string} userPrompt - User's world description
   * @param {Object} mlAnalysis - ML analysis results
   * @returns {string} Enhanced prompt
   */
  enhanceWorldPrompt(userPrompt, mlAnalysis) {
    const { labels, objects, colors, semanticDescription } = mlAnalysis;

    const colorPalette = colors.slice(0, 3).join(', ');
    const objectList = objects.map((obj) => obj.label).join(', ');
    const themeList = labels.slice(0, 5).join(', ');

    return `${userPrompt}

VISUAL REFERENCE ANALYSIS:
- Color palette: ${colorPalette}
- Key elements: ${objectList}
- Themes: ${themeList}
- Scene description: ${semanticDescription}

Incorporate these visual elements and color schemes into the world design.`;
  }

  /**
   * Download image from URL or Firebase Storage
   * @param {string} imageURL - Image URL
   * @returns {Promise<Buffer>} Image buffer
   */
  async downloadImage(imageURL) {
    try {
      if (imageURL.startsWith('gs://') || imageURL.includes('firebasestorage')) {
        // Download from Firebase Storage
        const bucket = this.storage.bucket();
        const fileName = imageURL.split('/').pop();
        const file = bucket.file(fileName);
        const [buffer] = await file.download();
        return buffer;
      } else {
        // Download from external URL
        const axios = require('axios');
        const response = await axios.get(imageURL, { responseType: 'arraybuffer' });
        return Buffer.from(response.data);
      }
    } catch (error) {
      throw new Error(`Failed to download image: ${error.message}`);
    }
  }

  /**
   * Cache ML analysis results
   * @param {string} imageURL - Image URL
   * @param {Object} analysis - Analysis results
   * @param {string} userId - User ID
   */
  async cacheAnalysis(imageURL, analysis, userId) {
    try {
      const cacheId = Buffer.from(imageURL).toString('base64').substring(0, 50);
      await this.firestore.collection('ml_cache').doc(cacheId).set({
        imageURL,
        userId,
        analysis,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        expiresAt: admin.firestore.Timestamp.fromDate(
          new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
        ),
      });
    } catch (error) {
      console.error('Failed to cache ML analysis:', error);
      // Don't throw - caching is optional
    }
  }

  /**
   * Get cached ML analysis
   * @param {string} imageURL - Image URL
   * @returns {Promise<Object|null>} Cached analysis or null
   */
  async getCachedAnalysis(imageURL) {
    try {
      const cacheId = Buffer.from(imageURL).toString('base64').substring(0, 50);
      const doc = await this.firestore.collection('ml_cache').doc(cacheId).get();

      if (!doc.exists) {
        return null;
      }

      const data = doc.data();

      // Check if expired
      if (data.expiresAt && data.expiresAt.toDate() < new Date()) {
        await doc.ref.delete();
        return null;
      }

      return data.analysis;
    } catch (error) {
      console.error('Failed to get cached analysis:', error);
      return null;
    }
  }

  /**
   * Clear expired cache entries
   */
  async clearExpiredCache() {
    try {
      const now = admin.firestore.Timestamp.now();
      const expired = await this.firestore
        .collection('ml_cache')
        .where('expiresAt', '<', now)
        .limit(100)
        .get();

      const batch = this.firestore.batch();
      expired.docs.forEach((doc) => batch.delete(doc.ref));
      await batch.commit();

      console.log(`Cleared ${expired.size} expired ML cache entries`);
    } catch (error) {
      console.error('Failed to clear expired cache:', error);
    }
  }
}

module.exports = MLKit;

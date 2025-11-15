/**
 * Firebase Cloud Functions Index
 * Exports all cloud functions for Vibrations Game World
 */

const admin = require('firebase-admin');

// Initialize Firebase Admin
admin.initializeApp();

// Auto-save functions
const {
  createAutoSave,
  saveWorld,
  loadSave,
  cleanupOldSaves,
} = require('./autoSave');

// World generation functions
const {
  generateWorld,
  modifyWorld,
  deleteWorld,
} = require('./worldGen');

// Download functions
const {
  downloadWorld,
  generateWorldPackage,
} = require('./download');

// ML Kit functions
const {
  analyzeImage,
  clearMLCache,
} = require('./mlKitFunctions');

// Export all functions
exports.createAutoSave = createAutoSave;
exports.saveWorld = saveWorld;
exports.loadSave = loadSave;
exports.cleanupOldSaves = cleanupOldSaves;

exports.generateWorld = generateWorld;
exports.modifyWorld = modifyWorld;
exports.deleteWorld = deleteWorld;

exports.downloadWorld = downloadWorld;
exports.generateWorldPackage = generateWorldPackage;

exports.analyzeImage = analyzeImage;
exports.clearMLCache = clearMLCache;

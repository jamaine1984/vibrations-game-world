# Deployment Guide - Vibrations Game World

## 🚀 OPTION 1: Deploy to Vercel (RECOMMENDED - Easiest)

Vercel is built for Next.js and supports everything including API routes automatically.

### Quick Deploy:

```bash
# 1. Install Vercel CLI
npm install -g vercel

# 2. Navigate to frontend folder
cd frontend

# 3. Deploy (will prompt for login)
vercel

# 4. Set environment variables in Vercel dashboard:
# - NEXT_PUBLIC_FIREBASE_API_KEY
# - NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
# - NEXT_PUBLIC_FIREBASE_PROJECT_ID
# - NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
# - NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
# - NEXT_PUBLIC_FIREBASE_APP_ID
# - NEXT_PUBLIC_GROQ_API_KEY

# 5. Deploy to production
vercel --prod
```

### Features on Vercel:
✅ API Routes work automatically
✅ 3D rendering works
✅ World generation works
✅ Auto-scaling
✅ CDN included
✅ Free tier available

**URL:** You'll get a URL like `your-project.vercel.app`

---

## 🔥 OPTION 2: Firebase Hosting + Cloud Functions

Firebase Hosting doesn't support Next.js API routes directly, so we need Cloud Functions.

### Steps:

#### A. Deploy Frontend to Firebase Hosting

```bash
# 1. Build static export
cd frontend
npm run build

# 2. Deploy to Firebase
cd ..
firebase deploy --only hosting
```

#### B. Move API to Firebase Cloud Functions

The world generation API needs to be in Cloud Functions:

```bash
# Already set up in /functions folder

# Deploy functions
firebase deploy --only functions
```

#### C. Update Frontend API Calls

Change `app/api/generate-world/route.ts` calls to:
```typescript
const response = await fetch("https://YOUR_PROJECT.cloudfunctions.net/generateWorld", {
  // ... same body
});
```

### Limitations with Firebase:
⚠️ API routes don't work (need Cloud Functions)
⚠️ More complex setup
⚠️ May have cold starts
✅ Firebase integration
✅ Free tier available

---

## 🎯 RECOMMENDED APPROACH

**Use Vercel** for the easiest deployment with full Next.js support including:
- API routes
- 3D rendering
- Real-time world generation
- Automatic scaling

**URL after deployment:** `vibrations-game-world.vercel.app`

---

## 📊 Comparison Table

| Feature          | Local Dev | Firebase | Vercel |
|------------------|-----------|----------|--------|
| World Generation | ✅ WORKS  | ✅ WORKS* | ✅ WORKS |
| API Routes       | ✅ WORKS  | ❌ No support | ✅ WORKS |
| 3D Rendering     | ✅ WORKS  | ✅ WORKS  | ✅ WORKS |
| Setup Difficulty | Easy      | Hard**   | Easy   |
| Auto-scaling     | ❌        | ✅       | ✅     |

*Requires Cloud Functions
**Requires separating API logic

---

## 🔧 Local Development

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

---

## 🌐 Production URLs

- **Vercel:** `https://vibrations-game-world.vercel.app` (after deployment)
- **Firebase:** `https://vibrations-game-world.web.app` (current, limited)

---

## 💡 Next Steps

1. **Deploy to Vercel** (5 minutes)
2. Add environment variables in Vercel dashboard
3. Your 3D world generator will be live with full API support!

**Command:**
```bash
cd frontend && vercel --prod
```

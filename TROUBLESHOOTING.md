# Troubleshooting Guide - Climate AI Copilot

## Common Issues and Solutions

### 1. TypeScript Import Error: `Cannot find module 'ai/react'`

**Symptom:**
```
Cannot find module 'ai/react' or its corresponding type declarations.
```

**Cause:** TypeScript server hasn't indexed the newly installed package.

**Solutions:**

**Option A - Restart TypeScript Server (VS Code):**
1. Press `Cmd+Shift+P` (Mac) or `Ctrl+Shift+P` (Windows/Linux)
2. Type "TypeScript: Restart TS Server"
3. Press Enter

**Option B - Restart Dev Server:**
```bash
# Stop the dev server (Ctrl+C)
# Then restart
npm run dev
```

**Option C - Clear node_modules:**
```bash
rm -rf node_modules
rm package-lock.json
npm install
```

---

### 2. OpenAI API Error: "Incorrect API key provided"

**Symptom:**
```
Error: Incorrect API key provided
```

**Cause:** Missing or invalid OpenAI API key.

**Solution:**
1. Get your API key from https://platform.openai.com/api-keys
2. Create/update `.env.local`:
   ```bash
   OPENAI_API_KEY=sk-...your-actual-key...
   ```
3. Restart dev server:
   ```bash
   npm run dev
   ```

**Verify your key format:**
- Should start with `sk-`
- Should be ~50+ characters
- No spaces or quotes needed in `.env.local`

---

### 3. Map Not Loading

**Symptom:**
- Gray/blank map area
- Console error: "Mapbox access token required"

**Cause:** Missing Mapbox token.

**Solution:**
1. Get token from https://account.mapbox.com/
2. Add to `.env.local`:
   ```bash
   NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=pk.ey...your-token...
   ```
3. Restart dev server

**Note:** Token must start with `NEXT_PUBLIC_` to be available in browser.

---

### 4. No Data Returned from Climate TRACE API

**Symptom:**
- Actions created but no locations/data shown
- "No locations found" message

**Possible Causes & Solutions:**

**A. API Rate Limiting:**
- Wait a few minutes
- Check browser console for API errors

**B. Invalid Region Name:**
- Use full state names: "Louisiana" not "LA"
- Check spelling and capitalization

**C. No Data Available:**
- Some regions may have limited data
- Try different query: "Show power plants in Texas"

---

### 5. Actions Not Appearing in Sidebar

**Symptom:**
- Query submitted but no action card appears

**Debugging Steps:**

1. **Check Console:**
   - Open browser DevTools (F12)
   - Look for errors in Console tab

2. **Check Network:**
   - Go to Network tab
   - Look for `/api/copilot` request
   - Check response for errors

3. **Verify API Route:**
   - Navigate to: http://localhost:3000/api/copilot
   - Should see error about POST required (that's normal)

4. **Check State:**
   - Add console.log in `processToolResult` function
   - Verify tool results are being received

**Solution:** Most likely an API key issue or tool result parsing error.

---

### 6. Map Markers Not Showing

**Symptom:**
- Action appears in sidebar
- But no markers on map

**Debugging:**

1. **Check coordinates:**
   - Open browser console
   - Check if locations have valid coordinates
   - Should be `[longitude, latitude]`

2. **Verify Mapbox loaded:**
   - Map should be interactive (pan/zoom)
   - If map is frozen, Mapbox issue

3. **Check marker creation:**
   - Add console.log in `addMapMarkers`
   - Verify function is being called

**Common Fix:**
```typescript
// In addMapMarkers function
console.log('Adding markers for locations:', locations)
```

---

### 7. AI Not Calling Functions

**Symptom:**
- Query submitted
- Loading indicator shows
- But only text response, no data

**Cause:** Query not matching function descriptions.

**Solution:**

Use more specific queries:
- ❌ "Tell me about emissions"
- ✅ "Show me the top 5 polluted places in Texas"

- ❌ "What's the data?"
- ✅ "Get emissions statistics for California"

---

### 8. Chart Not Rendering

**Symptom:**
- Chart action created
- But chart area is blank

**Debugging:**

1. **Check data format:**
   ```typescript
   // Data should be:
   [
     { label: "2020", value: 1000 },
     { label: "2021", value: 1200 }
   ]
   ```

2. **Verify Recharts:**
   ```bash
   npm list recharts
   # Should show version 2.15.4
   ```

3. **Check chart type:**
   - Valid types: "bar", "line", "area"
   - Case-sensitive

---

### 9. Build Errors

**Symptom:**
```
Error: Build failed
```

**Solution:**

1. **Clear build cache:**
   ```bash
   rm -rf .next
   npm run build
   ```

2. **Check TypeScript errors:**
   ```bash
   npx tsc --noEmit
   ```

3. **Update dependencies:**
   ```bash
   npm update
   ```

---

### 10. Slow Performance

**Symptom:**
- Laggy UI
- Slow responses

**Solutions:**

1. **Limit actions:**
   - Implement auto-cleanup of old actions
   - Keep only last 10-20 actions

2. **Optimize markers:**
   ```typescript
   // In addMapMarkers, limit marker count
   locations.slice(0, 50).forEach(...)
   ```

3. **Debounce input:**
   - Add debounce to input handling
   - Prevent multiple simultaneous requests

---

## Verification Checklist

### ✅ Pre-Flight Check

Before reporting an issue, verify:

- [ ] `.env.local` file exists with both API keys
- [ ] Dev server is running (`npm run dev`)
- [ ] Browser is on `http://localhost:3000/copilot`
- [ ] Browser console has no errors
- [ ] Node version is 18+ (`node --version`)
- [ ] npm dependencies are installed (`npm install`)

### ✅ API Keys Check

```bash
# Check if keys are loaded
node -e "console.log(process.env.OPENAI_API_KEY ? 'OpenAI ✓' : 'OpenAI ✗')"
```

### ✅ Network Check

1. Open DevTools → Network tab
2. Submit a query
3. Look for `/api/copilot` request
4. Check:
   - Status code (should be 200)
   - Response has data
   - No CORS errors

---

## Getting Help

### Information to Include

When asking for help, include:

1. **Error message** (exact text from console)
2. **Steps to reproduce** (what you did)
3. **Expected vs actual** (what should vs did happen)
4. **Environment:**
   - OS: (Mac/Windows/Linux)
   - Node version: `node --version`
   - Browser: (Chrome/Firefox/Safari)

### Console Logs

To get detailed logs:

```typescript
// Add to app/copilot/page.tsx
console.log('Actions:', actions)
console.log('Messages:', messages)
console.log('Input:', input)
```

---

## Quick Fixes

### Reset Everything

```bash
# Clear cache and reinstall
rm -rf .next node_modules package-lock.json
npm install
npm run dev
```

### Test API Connection

```bash
# Test OpenAI
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"

# Test Climate TRACE
curl https://api.climatetrace.org/v6/assets?limit=1
```

### Restart All Services

```bash
# Kill all node processes
killall node

# Restart
npm run dev
```

---

## Still Having Issues?

1. Check the [AI SDK Documentation](https://sdk.vercel.ai/docs)
2. Review [OpenAI API Docs](https://platform.openai.com/docs)
3. Check [Climate TRACE API](https://climatetrace.org/api)
4. Review code in `app/api/copilot/route.ts`
5. Check browser console for detailed errors

Most issues are related to:
- Missing/invalid API keys (80%)
- TypeScript cache (10%)
- Network/CORS issues (5%)
- Code errors (5%)


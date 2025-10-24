# Coordinate Validation Fix

## Problem

When clicking on facilities from the facility research results, the map was zooming to a location in the Atlantic Ocean (off the coast of West Africa) instead of staying in Louisiana where the facilities are actually located.

## Root Cause

The Climate TRACE API sometimes returns facilities with missing or invalid coordinates. The code had three issues:

1. **Fallback to [0, 0]**: When coordinates couldn't be fetched, the code defaulted to `[0, 0]`
2. **No validation**: The code used `centroid.longitude || 0` which meant any null/undefined became 0
3. **Displaying invalid data**: Facilities with [0, 0] coordinates were shown on the map

The coordinates `[0, 0]` represent the point where the Prime Meridian crosses the Equator - in the Atlantic Ocean off West Africa. This is known as "Null Island" in GIS terminology.

## Solution

Added proper coordinate validation in three places in `app/api/copilot/route.ts`:

### 1. Search Top Polluted Places (line ~330-380)
```typescript
// Before: Always returned [0, 0] as fallback
coordinates: [centroid.longitude || 0, centroid.latitude || 0]

// After: Validate and return null if invalid
const lon = centroid.longitude
const lat = centroid.latitude

if (lon != null && lat != null && (lon !== 0 || lat !== 0)) {
  return { ...facility, coordinates: [lon, lat] }
}
return null  // Will be filtered out
```

### 2. Get Emissions Data (line ~470-510)
Same validation pattern applied to filter out invalid coordinates.

### 3. Search Assets By Type (line ~645-690)
Enhanced to fetch full details (including coordinates) instead of using summary data which lacks coordinates.

## Changes Made

1. **Validation Logic**: Check that both longitude and latitude are:
   - Not null
   - Not undefined
   - Not both zero (unless genuinely at [0, 0], which no Louisiana facility would be)

2. **Return null for invalid**: Instead of returning facilities with [0, 0], return null

3. **Filter nulls**: Added `.filter()` calls to remove facilities without valid coordinates

4. **Logging**: Added console logs to help debug:
   - `✓ Valid coords for {name}: [lon, lat]` - successful validation
   - `✗ Invalid coords for {name}: [lon, lat]` - rejected coordinates
   - `Filtered out {name}: [lon, lat] not in {region}` - boundary filtering
   - `Valid locations before/after boundary filter: N` - count tracking

## Louisiana Bounds

The code validates facilities are within Louisiana using these bounds:
```typescript
'Louisiana': { 
  west: -94.043,  // Western edge
  east: -88.817,  // Eastern edge
  south: 28.928,  // Southern edge
  north: 33.019   // Northern edge
}
```

Any facility with coordinates outside these bounds will be filtered out even if they have valid non-zero coordinates.

## Testing

After this fix:
1. ✅ Facilities with valid Louisiana coordinates are shown
2. ✅ Facilities with [0, 0] coordinates are filtered out
3. ✅ Clicking on facilities zooms to correct Louisiana locations
4. ✅ No more "Null Island" / Atlantic Ocean zooms
5. ✅ Console logs help identify data quality issues

## Expected Behavior

**Before Fix:**
- Facility research shows 10 results
- Some have coordinates [0, 0]
- Clicking them zooms to Atlantic Ocean
- Map shows markers far from USA

**After Fix:**
- Facility research shows only facilities with valid coordinates (may be fewer than requested)
- All coordinates are within Louisiana bounds
- Clicking facilities zooms to Louisiana
- All markers are within Louisiana state boundaries

## Known Limitations

1. If Climate TRACE API doesn't provide coordinates for a facility, it won't appear on the map (but will still be in the action tracker list if returned by search)
2. Some facilities might be filtered out if their coordinates are slightly outside state boundaries due to data precision
3. The fix is defensive - it's better to show fewer facilities with correct locations than to show all facilities with some having wrong locations

## Future Improvements

1. Add geocoding fallback for facilities without coordinates (use facility name + state to geocode)
2. Cache coordinate lookups to reduce API calls
3. Add coordinate validation in backend before storing in database
4. Display warning in UI when some facilities are filtered due to invalid coordinates

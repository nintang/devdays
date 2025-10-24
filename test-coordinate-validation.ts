/**
 * Test script to validate coordinate filtering logic
 * Run with: npx tsx test-coordinate-validation.ts
 */

// Louisiana bounds from the app
const LOUISIANA_BOUNDS = {
  west: -94.043,
  east: -88.817,
  south: 28.928,
  north: 33.019
};

// Test data: various coordinate scenarios
const testCases = [
  {
    name: "Marathon Garyville Refinery",
    coords: [-90.83, 30.07],
    expected: true,
    reason: "Valid Louisiana coordinates"
  },
  {
    name: "Null Island Facility",
    coords: [0, 0],
    expected: false,
    reason: "Invalid [0,0] coordinates"
  },
  {
    name: "Texas Facility",
    coords: [-95.5, 29.7],
    expected: false,
    reason: "Outside Louisiana (in Texas)"
  },
  {
    name: "Exxon Baton Rouge",
    coords: [-91.15, 30.52],
    expected: true,
    reason: "Valid Louisiana coordinates"
  },
  {
    name: "Missing longitude",
    coords: [null, 30.5] as any,
    expected: false,
    reason: "Null longitude"
  },
  {
    name: "Missing latitude",
    coords: [-91.0, null] as any,
    expected: false,
    reason: "Null latitude"
  },
  {
    name: "European Facility",
    coords: [2.35, 48.86],
    expected: false,
    reason: "Outside Louisiana (Paris coordinates)"
  }
];

// Validation function from the fix
function isValidCoordinate(lon: number | null, lat: number | null): boolean {
  return lon != null && lat != null && (lon !== 0 || lat !== 0);
}

function isInLouisiana(coords: [number, number]): boolean {
  const [lon, lat] = coords;
  return lon >= LOUISIANA_BOUNDS.west && 
         lon <= LOUISIANA_BOUNDS.east && 
         lat >= LOUISIANA_BOUNDS.south && 
         lat <= LOUISIANA_BOUNDS.north;
}

function shouldKeepFacility(coords: [number | null, number | null]): boolean {
  const [lon, lat] = coords;
  
  // First check: Valid coordinates
  if (!isValidCoordinate(lon, lat)) {
    return false;
  }
  
  // Second check: Within Louisiana bounds
  return isInLouisiana([lon!, lat!]);
}

// Run tests
console.log("🧪 Testing Coordinate Validation Logic\n");
console.log("=" .repeat(70));

let passed = 0;
let failed = 0;

testCases.forEach((test, index) => {
  const result = shouldKeepFacility(test.coords as [number | null, number | null]);
  const status = result === test.expected ? "✅ PASS" : "❌ FAIL";
  
  if (result === test.expected) {
    passed++;
  } else {
    failed++;
  }
  
  console.log(`\nTest ${index + 1}: ${test.name}`);
  console.log(`  Coords: [${test.coords[0]}, ${test.coords[1]}]`);
  console.log(`  Expected: ${test.expected ? "Keep" : "Filter out"}`);
  console.log(`  Got: ${result ? "Keep" : "Filter out"}`);
  console.log(`  Reason: ${test.reason}`);
  console.log(`  ${status}`);
});

console.log("\n" + "=".repeat(70));
console.log(`\n📊 Results: ${passed} passed, ${failed} failed out of ${testCases.length} tests\n`);

if (failed === 0) {
  console.log("🎉 All tests passed! Coordinate validation is working correctly.\n");
  process.exit(0);
} else {
  console.log("⚠️  Some tests failed. Please review the validation logic.\n");
  process.exit(1);
}

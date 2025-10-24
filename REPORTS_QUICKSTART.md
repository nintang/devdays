# Reports Feature - Quick Start Guide

## 5-Minute Tutorial

### Option 1: Try with Sample Data (Fastest)

1. **Navigate to Reports**
   - Click "Reports" in the sidebar under Documents
   - Or go to http://localhost:3000/reports

2. **Generate Sample Data**
   - Go to the "Upload Data" tab
   - Click "Generate Sample Data" in the Researcher card
   - This creates 4 dummy Louisiana facilities

3. **Compare with Climate TRACE**
   - You'll be automatically taken to the "Compare & Analyze" tab
   - Click "Compare with Climate TRACE" button
   - Wait ~5-10 seconds for the comparison to complete

4. **View Results**
   - See summary statistics (Total, Verified, Discrepancies)
   - Review detailed comparison for each facility
   - Explore bar chart showing reported vs Climate TRACE data
   - Check scatter plot for overall transparency assessment

### Option 2: Upload Your Own Data

#### Step 1: Prepare Your Data

Download a template:
- Click "Sample Data" tab
- Download either CSV or JSON template
- Fill in your facility data

**Minimum Required Fields**:
```csv
facilityName,reportedEmissions,reportingPeriod
My Power Plant,1500000,2024
```

**Recommended Fields** (better matching):
```csv
facilityName,location,sector,reportedEmissions,reportingPeriod,latitude,longitude
My Power Plant,Louisiana,power,1500000,2024,30.5,-91.5
```

#### Step 2: Upload File

1. Go to "Upload Data" tab
2. Click "Upload Report (CSV or JSON)"
3. Select your file
4. Review the parsed data to ensure it loaded correctly

#### Step 3: Compare

1. Click "Compare & Analyze" tab
2. Click "Compare with Climate TRACE"
3. Review results

## Understanding Your Results

### Status Badges

| Badge | Meaning | Action Needed |
|-------|---------|---------------|
| ✅ **Verified** | Within 5% of Climate TRACE | None - excellent! |
| ⚠️ **Minor Discrepancy** | 5-20% difference | Review calculation methodology |
| 🚨 **Major Discrepancy** | >20% difference | Investigation required |
| ❓ **Not Found** | No Climate TRACE match | Check facility name/location |

### Interpreting Differences

**Higher Reported (+)**: Your report shows MORE emissions than Climate TRACE
- Could indicate: More complete reporting, different measurement period, or potential over-reporting

**Lower Reported (-)**: Your report shows LESS emissions than Climate TRACE  
- Could indicate: More efficient operations, different scope, or potential under-reporting

**Perfect Match (0%)**: Excellent agreement
- Strong indicator of accurate self-reporting

## Common Issues & Solutions

### Issue: All facilities show "Not Found"

**Cause**: Facility names don't match Climate TRACE database

**Solutions**:
1. Check facility name spelling
2. Try including company name (e.g., "ExxonMobil Baytown Refinery")
3. Include geographic coordinates for better matching
4. Verify facility is large enough to be in Climate TRACE (usually >25K tons/year)

### Issue: Large discrepancies (>50%)

**Causes**:
1. Different reporting periods (your report vs Climate TRACE data year)
2. Different scopes (Scope 1 only vs Scope 1+2)
3. Unit confusion (make sure emissions are in tons CO2e)
4. Wrong facility matched by algorithm

**Solutions**:
1. Verify your emissions are in tons CO2e (not kg or metric tonnes)
2. Check Climate TRACE facility details to confirm correct match
3. Review calculation methodology alignment

### Issue: File won't upload

**Causes**:
1. Invalid CSV/JSON format
2. Missing required fields
3. Corrupted file

**Solutions**:
1. Download and use the sample template
2. Ensure proper CSV format (comma-separated, no extra commas)
3. Validate JSON at jsonlint.com
4. Check for special characters in facility names

## Example CSV File

```csv
facilityName,facilityId,location,sector,reportedEmissions,reportingPeriod,latitude,longitude
Big Bend Power Station,BB-001,Florida,power,11500000,2024,27.92,-82.34
Baytown Refinery,BTR-002,Texas,mineral-extraction,5200000,2024,29.74,-94.98
Georgia Pacific Mill,GP-003,Louisiana,manufacturing,850000,2024,31.32,-92.44
Duke Energy Plant,DE-004,North Carolina,power,3400000,2024,35.41,-77.98
```

## Example JSON File

```json
{
  "reportMetadata": {
    "companyName": "Example Energy Corp",
    "reportingYear": 2024,
    "submittedBy": "Jane Smith, Environmental Manager",
    "submissionDate": "2024-12-31"
  },
  "facilities": [
    {
      "facilityName": "Big Bend Power Station",
      "facilityId": "BB-001",
      "location": "Florida",
      "sector": "power",
      "reportedEmissions": 11500000,
      "reportingPeriod": "2024",
      "coordinates": {
        "latitude": 27.92,
        "longitude": -82.34
      }
    },
    {
      "facilityName": "Baytown Refinery",
      "facilityId": "BTR-002",
      "location": "Texas",
      "sector": "mineral-extraction",
      "reportedEmissions": 5200000,
      "reportingPeriod": "2024",
      "coordinates": {
        "latitude": 29.74,
        "longitude": -94.98
      }
    }
  ]
}
```

## Best Practices

### For Companies
1. ✅ Include facility IDs for tracking
2. ✅ Use exact facility names as registered
3. ✅ Include precise coordinates
4. ✅ Specify sector clearly
5. ✅ Document calculation methodology
6. ✅ Compare annually to track progress

### For Researchers  
1. 🔬 Use consistent data format across studies
2. 🔬 Document data sources and dates
3. 🔬 Include metadata in JSON format
4. 🔬 Export results for further analysis
5. 🔬 Cross-reference with other datasets

## Tips for Better Matching

1. **Use Full Facility Names**: "ExxonMobil Baytown Refinery" instead of just "Baytown"
2. **Include Location**: Helps disambiguate facilities with similar names
3. **Add Coordinates**: Most accurate matching method
4. **Specify Sector**: Reduces false matches
5. **Check Climate TRACE First**: Search on climatetrace.org to see if your facility is listed

## Next Steps

After comparing your data:

1. **Document Discrepancies**: Note facilities with major differences
2. **Investigate Root Causes**: Review calculation methods, reporting periods
3. **Improve Data Quality**: Update facility names, add coordinates
4. **Track Over Time**: Re-upload updated reports quarterly/annually
5. **Share Results**: Use visualizations in reports/presentations

## Need Help?

- 📖 Read the full documentation: [REPORTS_FEATURE.md](./REPORTS_FEATURE.md)
- 🐛 Found a bug? File an issue in the repository
- 💡 Have a feature request? Let us know!

## Video Walkthrough (Coming Soon)

We're working on a video tutorial! In the meantime, the sample data generation provides an excellent interactive demo.

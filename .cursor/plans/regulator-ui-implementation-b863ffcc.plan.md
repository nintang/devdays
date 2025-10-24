<!-- b863ffcc-0f0b-4829-b92b-547833e69fc4 9708e6b7-7e2d-4d12-8be0-9f910adf2679 -->
# Regulator UI Implementation Plan

## 1. Auth System Extension

**Update auth context and types** (`lib/contexts/auth-context.tsx`, `lib/auth/mock-auth.ts`)

- Add `'regulator'` to `UserRole` type alongside `'public'` and `'company'`
- Add regulator mock credentials to `mock-auth.ts`
- Update `AuthGuard` component to support `requiredRole="regulator"`

## 2. Climate TRACE Type System & Service Layer

**Create comprehensive types** (`lib/types/climatetrace.ts`)

- `CtProvider` interface with provider metadata (WattTime, GEM, TransitionZero, etc.)
- `CtObservation` interface with all fields from prompt: asset metadata, emissions by gas, activity/capacity, ownership (owner/parent/grouping), provider linkage, versioning, data quality
- Support for both annual and monthly granularity

**Build service layer** (`lib/services/climatetrace.ts`)

- `CtQuery` interface for filtering (sectors, countries, owner, period, year/month, gases, provider)
- `fetchCtObservations()` function (Phase 1: returns mock data from JSON files)
- Design for easy API swap later (single boundary)

**Create mock data** (`lib/mockData/ct/`)

- `providers.json` - 5-6 providers (WattTime, GEM, TransitionZero, etc.) with methodology URLs
- `power-assets.json` - 20 power facilities with:
- Full metadata (asset_id, name, type, sector, location with lat/lon)
- Monthly emissions since 2021 + annual aggregates for multiple gases (CO2, CH4, N2O, CO2e-100, CO2e-20)
- Activity data (MWh), capacity (MW), capacity_factor, emission_factor
- Ownership data (owner_name, owner_parent, owner_grouping, owner_percent)
- Provider attribution, CT release version (v4.x), timestamps, data_quality flags
- Ensure variety: different providers, states, owner structures

## 3. Regulator Route Group & Pages

**Create route structure** (`app/(regulator)/`)

- `layout.tsx` - wrapper with regulator-specific metadata
- `dashboard/page.tsx` - landing page with KPI cards, filters, sector breakdown chart, trend chart
- `facilities/[facility_id]/page.tsx` - detailed facility view with side-by-side comparison
- `reports/page.tsx` - submissions table with filters and actions
- `calendar/page.tsx` - review calendar with deadlines and task lists
- `analytics/page.tsx` - policy-level aggregates and compliance metrics

All pages use `LayoutWrapper` with `AuthGuard requiredRole="regulator"`

## 4. Core Regulator Components

**Metadata & Attribution Components** (`components/regulator/`)

- `ProviderBadge.tsx` - displays provider name with tooltip linking to methodology
- `VersionTag.tsx` - shows Climate TRACE release version (e.g., "CT v4.x")
- `GranularityToggle.tsx` - switch between Annual/Monthly views
- `CoverageNote.tsx` - sector-specific coverage caveats (Alert component)

**Data Visualization Components**

- `FacilityComparisonCard.tsx` - side-by-side: Company Reported vs Climate TRACE with delta calculations
- `DiscrepancyChart.tsx` - bar/line chart showing deltas using ShadCN Charts (Recharts)
- `ReportStatusTable.tsx` - filterable table of submissions with status badges and action menus
- `CalendarView.tsx` - deadline/review calendar using ShadCN primitives

**Utility**

- `lib/utils/facility-matcher.ts` - join logic for matching company submissions to CT observations (by facility_name + geo + owner_grouping)

## 5. Sidebar Navigation Update

**Update `AppSidebar` component** (`components/app-sidebar.tsx`)

- Add regulator branch in `getNavMain()` function
- Regulator nav items: Dashboard, Facilities, Reports, Calendar, Analytics (with Tabler icons)
- Replace existing nav when `user.role === 'regulator'`

## 6. Page Implementations

**Dashboard** (`app/(regulator)/dashboard/page.tsx`)

- Top row: 4 KPI cards (Total Reported Emissions, Verified/Unverified counts, Mean Discrepancy, Reports Due)
- Filters: Year select, Sector multi-select, Provider chips, Granularity toggle
- Charts: Sector breakdown (bar chart - reported vs TRACE), Emissions trend (area chart)
- Footer: VersionTag + CC BY 4.0 attribution with link

**Facility Detail** (`app/(regulator)/facilities/[facility_id]/page.tsx`)

- Summary card: facility info, status badge (Under Review/Verified/Flagged)
- `FacilityComparisonCard`: two-column layout showing company data vs CT data
- Delta calculations by gas/year with warnings for granularity mismatches
- Ownership comparison box
- Notes textarea + action buttons (Verify/Request Clarification/Flag) - local state only

**Reports** (`app/(regulator)/reports/page.tsx`)

- `ReportStatusTable` with columns: Company, Sector, Year, Facilities, Status, Δ vs TRACE
- Filters: status, sector, year
- Row actions: View, Verify, Request Update, Export CSV (mock handlers)

**Calendar** (`app/(regulator)/calendar/page.tsx`)

- Calendar component showing review deadlines (mock dates)
- Side panel: "Upcoming Reviews", "Flagged Facilities", "Pending Responses" lists

**Analytics** (`app/(regulator)/analytics/page.tsx`)

- Top 10 emitting facilities table (filterable by year/sector)
- Average discrepancy by sector/provider chart
- Compliance health score card (verified/total ratio)
- Provider chips, VersionTag, CoverageNote

## 7. Visual & UX Requirements

- Use ShadCN Blocks patterns: `grid grid-cols-12 gap-4` layouts
- All tables use `components/ui/table.tsx`
- All charts use `components/ui/chart.tsx` (Recharts wrappers)
- ProviderBadge on every chart legend and table row
- GranularityToggle switches between annual/monthly datasets and re-renders
- Persistent footer with "Data © Climate TRACE, CC BY 4.0" link to climatetrace.org/terms
- Consistent use of Card, Badge, Select, Tooltip, Alert, Separator, ScrollArea, Skeleton

## 8. Mock Data Joining

**Create join utility** (`lib/utils/facility-matcher.ts`)

- Match company submissions (from `unifiedSchema`) to CT observations
- Matching logic: facility_name (fuzzy), lat/lon proximity, owner_grouping
- Return match confidence score
- Handle ambiguous matches with UI suggestion (not functional yet, just display)

## Acceptance Criteria

✓ All 5 regulator routes render with proper auth guards
✓ Dashboard filters (year/sector/provider/granularity) update charts/tables in real-time
✓ Facility page shows side-by-side comparison with delta calculations
✓ ProviderBadge, VersionTag, and CC BY 4.0 attribution present throughout
✓ Service layer (`climatetrace.ts`) returns mock data and is easily swappable
✓ 20 power assets in mock data with full metadata (monthly since 2021, ownership, multiple providers)
✓ Sidebar navigation switches to regulator items when logged in as regulator
✓ No LangChain/AI imports - purely UI and mock state

### To-dos

- [ ] Extend auth system with 'regulator' role and mock credentials
- [ ] Create Climate TRACE types (CtProvider, CtObservation) with full schema
- [ ] Build Climate TRACE service layer with query interface
- [ ] Generate 20 power assets with providers, monthly/annual data, ownership
- [ ] Create (regulator) route group with layout and 5 page stubs
- [ ] Build ProviderBadge, VersionTag, GranularityToggle, CoverageNote components
- [ ] Build FacilityComparisonCard, DiscrepancyChart, ReportStatusTable, CalendarView
- [ ] Update AppSidebar with regulator navigation items
- [ ] Implement dashboard with KPIs, filters, and charts
- [ ] Implement facility detail page with comparison and actions
- [ ] Implement reports table with filters and row actions
- [ ] Implement calendar view with review tasks
- [ ] Implement analytics page with aggregates and compliance metrics
- [ ] Create utility for joining company submissions to CT observations
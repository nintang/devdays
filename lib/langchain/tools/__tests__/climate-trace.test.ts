import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  SearchTopPollutedPlacesTool,
  GetEmissionsDataTool,
  CompareRegionsTool,
  SearchAssetsByTypeTool,
  GetClimateTimeSeriesDataTool,
} from '../climate-trace'

// Mock the API calls
vi.mock('@/lib/api', () => ({
  sourcesRanked: vi.fn(),
  adminAreaSearch: vi.fn(),
}))

vi.mock('../../utils/helpers', () => ({
  normalizeRegion: vi.fn((region: string) => region),
  isInState: vi.fn(() => true),
  getStateGadmId: vi.fn(() => Promise.resolve('USA.22')),
}))

describe('Climate TRACE Tools', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('SearchTopPollutedPlacesTool', () => {
    it('should have correct name and description', () => {
      const tool = new SearchTopPollutedPlacesTool()
      expect(tool.name).toBe('search_top_polluted_places')
      expect(tool.description).toContain('most polluted locations')
    })

    it('should validate input schema', async () => {
      const tool = new SearchTopPollutedPlacesTool()
      
      // Valid input
      const validInput = {
        region: 'Louisiana',
        limit: 10,
        sector: 'power',
      }
      
      const parsed = tool.schema.safeParse(validInput)
      expect(parsed.success).toBe(true)
    })

    it('should handle missing optional fields', () => {
      const tool = new SearchTopPollutedPlacesTool()
      
      const minimalInput = {
        region: 'Louisiana',
      }
      
      const parsed = tool.schema.safeParse(minimalInput)
      expect(parsed.success).toBe(true)
    })
  })

  describe('GetEmissionsDataTool', () => {
    it('should have correct name and description', () => {
      const tool = new GetEmissionsDataTool()
      expect(tool.name).toBe('get_emissions_data')
      expect(tool.description).toContain('emissions statistics')
    })

    it('should validate input schema with all fields', () => {
      const tool = new GetEmissionsDataTool()
      
      const input = {
        region: 'Texas',
        limit: 100,
        year: 2024,
        sector: 'manufacturing',
        gas: 'co2',
      }
      
      const parsed = tool.schema.safeParse(input)
      expect(parsed.success).toBe(true)
    })

    it('should use default limit of 100', () => {
      const tool = new GetEmissionsDataTool()
      
      const input = {
        region: 'California',
      }
      
      const parsed = tool.schema.safeParse(input)
      expect(parsed.success).toBe(true)
      if (parsed.success) {
        expect(parsed.data.limit).toBe(100)
      }
    })
  })

  describe('CompareRegionsTool', () => {
    it('should have correct name and description', () => {
      const tool = new CompareRegionsTool()
      expect(tool.name).toBe('compare_regions')
      expect(tool.description).toContain('Compare')
    })

    it('should validate array of regions', () => {
      const tool = new CompareRegionsTool()
      
      const input = {
        regions: ['Louisiana', 'Texas', 'California'],
        metric: 'total_emissions',
      }
      
      const parsed = tool.schema.safeParse(input)
      expect(parsed.success).toBe(true)
    })

    it('should reject invalid input', () => {
      const tool = new CompareRegionsTool()
      
      const input = {
        regions: 'Louisiana', // Should be an array
        metric: 'total_emissions',
      }
      
      const parsed = tool.schema.safeParse(input)
      expect(parsed.success).toBe(false)
    })
  })

  describe('SearchAssetsByTypeTool', () => {
    it('should have correct name and description', () => {
      const tool = new SearchAssetsByTypeTool()
      expect(tool.name).toBe('search_assets_by_type')
      expect(tool.description).toContain('specific types')
    })

    it('should validate input with asset type', () => {
      const tool = new SearchAssetsByTypeTool()
      
      const input = {
        region: 'Louisiana',
        assetType: 'power plants',
        limit: 5,
      }
      
      const parsed = tool.schema.safeParse(input)
      expect(parsed.success).toBe(true)
    })
  })

  describe('GetClimateTimeSeriesDataTool', () => {
    it('should have correct name and description', () => {
      const tool = new GetClimateTimeSeriesDataTool()
      expect(tool.name).toBe('get_climate_time_series')
      expect(tool.description).toContain('historical emissions')
    })

    it('should validate time range', () => {
      const tool = new GetClimateTimeSeriesDataTool()
      
      const input = {
        region: 'New York',
        startYear: 2020,
        endYear: 2024,
      }
      
      const parsed = tool.schema.safeParse(input)
      expect(parsed.success).toBe(true)
    })

    it('should require both startYear and endYear', () => {
      const tool = new GetClimateTimeSeriesDataTool()
      
      const input = {
        region: 'New York',
        startYear: 2020,
        // Missing endYear
      }
      
      const parsed = tool.schema.safeParse(input)
      expect(parsed.success).toBe(false)
    })
  })
})


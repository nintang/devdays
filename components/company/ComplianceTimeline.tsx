import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import {
  GanttCreateMarkerTrigger,
  GanttFeatureItem,
  GanttFeatureList,
  GanttFeatureListGroup,
  GanttHeader,
  GanttMarker,
  GanttProvider,
  GanttSidebar,
  GanttSidebarGroup,
  GanttSidebarItem,
  GanttTimeline,
  GanttToday,
} from "@/components/ui/gantt"
import { complianceDeadlines } from "@/lib/mockData/companyMetrics"
import { EyeIcon, LinkIcon, TrashIcon } from "lucide-react"
import { useState } from "react"
import {
  addMonths,
  endOfMonth,
  startOfMonth,
  subDays,
  subMonths,
} from "date-fns"

const today = new Date()

const complianceStatuses = [
  { id: '1', name: 'Upcoming', color: '#6B7280' },
  { id: '2', name: 'In Progress', color: '#F59E0B' }, 
  { id: '3', name: 'Completed', color: '#10B981' },
  { id: '4', name: 'Overdue', color: '#EF4444' },
]

// Convert compliance deadlines to Gantt features
const convertDeadlinesToFeatures = () => {
  return complianceDeadlines.map((deadline, index) => {
    const startDate = subMonths(new Date(deadline.deadline), 3) // Start 3 months before deadline
    const endDate = new Date(deadline.deadline)
    
    let status = complianceStatuses[0] // Default to 'Upcoming'
    if (deadline.priority === 'high') {
      status = complianceStatuses[1] // 'In Progress' for high priority
    }
    
    return {
      id: (index + 1).toString(),
      name: `${deadline.agency} - ${deadline.type}`,
      startAt: startDate,
      endAt: endDate,
      status: status,
      agency: deadline.agency,
      type: deadline.type,
      deadline: deadline.deadline,
      priority: deadline.priority,
    }
  })
}

const complianceMarkers = [
  {
    id: '1',
    date: startOfMonth(subMonths(today, 3)),
    label: 'Q1 Planning',
    className: 'bg-blue-100 text-blue-900',
  },
  {
    id: '2',
    date: startOfMonth(today),
    label: 'Q2 Reporting',
    className: 'bg-green-100 text-green-900',
  },
  {
    id: '3',
    date: startOfMonth(addMonths(today, 3)),
    label: 'Q3 Review',
    className: 'bg-purple-100 text-purple-900',
  },
]

export function ComplianceTimeline() {
  const [features, setFeatures] = useState(convertDeadlinesToFeatures())

  const groupedFeatures: Record<string, typeof features> = features.reduce<
    Record<string, typeof features>
  >((groups, feature) => {
    const groupName = feature.agency || 'Other'
    return {
        ...groups,
        [groupName]: [...(groups[groupName] || []), feature],
      }
    },
    {}
  )

  const sortedGroupedFeatures = Object.fromEntries(
    Object.entries(groupedFeatures).sort(([nameA], [nameB]) =>
      nameA.localeCompare(nameB)
    )
  )

  const handleViewFeature = (id: string) =>
    console.log(`Compliance item selected: ${id}`)

  const handleCopyLink = (id: string) => console.log(`Copy link: ${id}`)

  const handleRemoveFeature = (id: string) =>
    setFeatures((prev) => prev.filter((feature) => feature.id !== id))

  const handleRemoveMarker = (id: string) =>
    console.log(`Remove marker: ${id}`)

  const handleCreateMarker = (date: Date) =>
    console.log(`Create marker: ${date.toISOString()}`)

  const handleMoveFeature = (id: string, startAt: Date, endAt: Date | null) => {
    if (!endAt) {
      return
    }

    setFeatures((prev) =>
      prev.map((feature) =>
        feature.id === id ? { ...feature, startAt, endAt } : feature
      )
    )

    console.log(`Move compliance item: ${id} from ${startAt} to ${endAt}`)
  }

  const handleAddFeature = (date: Date) =>
    console.log(`Add compliance item: ${date.toISOString()}`)

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Compliance Timeline</CardTitle>
      </CardHeader>
      <CardContent>
        <GanttProvider onAddItem={handleAddFeature} range="monthly" zoom={100} className="h-[500px] border">
          <GanttSidebar>
            {Object.entries(sortedGroupedFeatures).map(([group, features]) => (
              <GanttSidebarGroup key={group} name={group}>
                {features.map((feature) => (
                  <GanttSidebarItem
                    key={feature.id}
                    feature={feature}
                    onSelectItem={handleViewFeature}
                  />
                ))}
              </GanttSidebarGroup>
            ))}
          </GanttSidebar>
          <GanttTimeline>
            <GanttHeader />
            <GanttFeatureList>
              {Object.entries(sortedGroupedFeatures).map(([group, features]) => (
                <GanttFeatureListGroup key={group}>
                  {features.map((feature) => (
                    <div className="flex" key={feature.id}>
                      <button
                        type="button"
                        onClick={() => handleViewFeature(feature.id)}
                      >
                        <GanttFeatureItem
                          onMove={handleMoveFeature}
                          {...feature}
                        />
                      </button>
                    </div>
                  ))}
                </GanttFeatureListGroup>
              ))}
            </GanttFeatureList>
            {complianceMarkers.map((marker) => (
              <GanttMarker
                key={marker.id}
                {...marker}
                onRemove={handleRemoveMarker}
              />
            ))}
            <GanttToday />
            <GanttCreateMarkerTrigger onCreateMarker={handleCreateMarker} />
          </GanttTimeline>
        </GanttProvider>
      </CardContent>
    </Card>
  )
}

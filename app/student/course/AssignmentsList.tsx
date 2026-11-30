'use client'

import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import Link from 'next/link'
import { isStudentUploadedResource } from '@/lib/student-uploaded-resource'
import { useSessionState } from '@/lib/use-session-state'

interface Assignment {
  id: string
  assignedAt: string
  resource: {
    id: string
    title: string
    estimatedHours: number
    type: string
    level: string
    skill?: string
    createdAt: string
    content?: string | null
  } | null
  progress: any[]
}

function formatSkill(skill: string | undefined): string {
  if (!skill) return 'Resource'
  // Convert ENUM-like values into readable labels (TRAVEL_ENGLISH -> Travel English)
  return skill
    .split('_')
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ')
}

interface Props {
  assignments: Assignment[]
  viewAs?: string
  storageKey: string
}

type SortOption = 'date' | 'level' | 'alphabetical'

type ProgressStatusKey = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'

const SKILL_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: 'All', label: 'All categories' },
  { value: 'GRAMMAR', label: 'Grammar' },
  { value: 'VOCABULARY', label: 'Vocabulary' },
  { value: 'READING', label: 'Reading' },
  { value: 'WRITING', label: 'Writing' },
  { value: 'SPEAKING', label: 'Speaking' },
  { value: 'LISTENING', label: 'Listening' },
  { value: 'TESTS', label: 'Tests' },
  { value: 'REFERENCE', label: 'Reference' },
  { value: 'TRAVEL_ENGLISH', label: 'Travel English' },
  { value: 'BUSINESS_ENGLISH', label: 'Business English' },
  { value: 'EVERYDAY_ENGLISH', label: 'Everyday English' },
]

type AssignmentListView = {
  sortBy: SortOption
  searchQuery: string
  selectedSkill: string
  showStatuses: Record<ProgressStatusKey, boolean>
}

const DEFAULT_ASSIGNMENT_LIST_VIEW: AssignmentListView = {
  sortBy: 'date',
  searchQuery: '',
  selectedSkill: 'All',
  showStatuses: {
    NOT_STARTED: true,
    IN_PROGRESS: true,
    COMPLETED: true,
  },
}

function parseAssignmentListView(value: unknown): AssignmentListView {
  const raw = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  const statuses =
    raw.showStatuses && typeof raw.showStatuses === 'object'
      ? (raw.showStatuses as Record<string, unknown>)
      : {}
  const skillValues = new Set(SKILL_FILTER_OPTIONS.map((option) => option.value))
  const sortBy = raw.sortBy === 'level' || raw.sortBy === 'alphabetical' || raw.sortBy === 'date'
    ? raw.sortBy
    : 'date'

  return {
    sortBy,
    searchQuery: typeof raw.searchQuery === 'string' ? raw.searchQuery : '',
    selectedSkill:
      typeof raw.selectedSkill === 'string' && skillValues.has(raw.selectedSkill)
        ? raw.selectedSkill
        : 'All',
    showStatuses: {
      NOT_STARTED: statuses.NOT_STARTED !== false,
      IN_PROGRESS: statuses.IN_PROGRESS !== false,
      COMPLETED: statuses.COMPLETED !== false,
    },
  }
}

function ReferenceDocumentsFolder({
  count,
  children,
}: {
  count: number
  children: ReactNode
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (detailsRef.current) detailsRef.current.open = true
  }, [])

  return (
    <details ref={detailsRef} className="rounded-lg border border-[#c5c9e4] bg-[#f4f6fb]">
      <summary className="cursor-pointer px-3 py-3 font-medium text-gray-900">
        Reference documents
        <span className="ml-2 text-sm font-normal text-gray-500">{count}</span>
      </summary>
      <div className="space-y-2 px-3 pb-3">{children}</div>
    </details>
  )
}

function isReferenceAssignment(assignment: Assignment): boolean {
  return assignment.resource?.skill === 'REFERENCE'
}

function AssignmentLink({ assignment, viewAs }: { assignment: Assignment; viewAs?: string }) {
  const progress = Array.isArray(assignment.progress) ? assignment.progress[0] : null
  const status = progress?.status || 'NOT_STARTED'
  const isNew = !(assignment.progress && assignment.progress.length > 0)

  return (
    <Link
      href={viewAs ? `/student/assignment/${assignment.id}?viewAs=${viewAs}` : `/student/assignment/${assignment.id}`}
      className="block p-3 border rounded-lg bg-white hover:bg-gray-50 transition"
    >
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          {isNew && (
            <span className="inline-flex items-center px-3 py-1 rounded-md text-xs font-bold text-white shadow-md" style={{ backgroundColor: '#ef4444' }}>
              NEW!
            </span>
          )}
          <div>
            <div className="font-medium text-gray-900">
              {assignment.resource?.title || 'Unknown Resource'}
            </div>
            {assignment.resource && (
              <div className="text-sm text-gray-500">
                {isStudentUploadedResource(assignment.resource.content) ? 'PDF' : `${assignment.resource.estimatedHours}h`} • {formatSkill(assignment.resource.skill)} • Level {assignment.resource.level}
              </div>
            )}
          </div>
        </div>
        <div className="text-sm">
          {status === 'COMPLETED' && (
            <span className="text-green-600 font-medium">✓ Completed</span>
          )}
          {status === 'IN_PROGRESS' && (
            <span className="font-medium" style={{ color: '#38438f' }}>In Progress</span>
          )}
          {status === 'NOT_STARTED' && (
            <span className="text-gray-500">Not Started</span>
          )}
        </div>
      </div>
    </Link>
  )
}

function getAssignmentStatus(assignment: Assignment): ProgressStatusKey {
  const progress = Array.isArray(assignment.progress) ? assignment.progress[0] : null
  const raw = progress?.status as string | undefined
  if (raw === 'IN_PROGRESS' || raw === 'COMPLETED') {
    return raw
  }
  return 'NOT_STARTED'
}

export default function AssignmentsList({ assignments, viewAs, storageKey }: Props) {
  const [view, setView] = useSessionState(
    storageKey,
    DEFAULT_ASSIGNMENT_LIST_VIEW,
    parseAssignmentListView,
  )
  const { sortBy, searchQuery, showStatuses } = view

  const skillsInAssignments = useMemo(() => {
    const skills = new Set<string>()
    assignments.forEach((assignment) => {
      if (assignment.resource?.skill) skills.add(assignment.resource.skill)
    })
    return skills
  }, [assignments])

  const categoryOptions = useMemo(
    () =>
      SKILL_FILTER_OPTIONS.filter(
        (option) => option.value === 'All' || skillsInAssignments.has(option.value),
      ),
    [skillsInAssignments],
  )

  const selectedSkill = categoryOptions.some((option) => option.value === view.selectedSkill)
    ? view.selectedSkill
    : 'All'

  const matchesSearch = (assignment: Assignment, query: string) => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return true

    const title = (assignment.resource?.title || '').toLowerCase()
    const skillLabel = formatSkill(assignment.resource?.skill).toLowerCase()
    const level = (assignment.resource?.level || '').toLowerCase()

    return title.includes(trimmed) || skillLabel.includes(trimmed) || level.includes(trimmed)
  }

  // Filter by status, search, and category; then sort
  const sortedAssignments = useMemo(() => {
    const anyStatusSelected =
      showStatuses.NOT_STARTED || showStatuses.IN_PROGRESS || showStatuses.COMPLETED
    const filtered = anyStatusSelected
      ? assignments.filter((assignment) => {
          if (!showStatuses[getAssignmentStatus(assignment)]) return false
          if (selectedSkill !== 'All' && assignment.resource?.skill !== selectedSkill) return false
          return matchesSearch(assignment, searchQuery)
        })
      : []

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'level': {
          // Sort by level: A1, A2, B1, B2, C1, C2
          const levelOrder: { [key: string]: number } = {
            'A1': 1, 'A2': 2, 'B1': 3, 'B2': 4, 'C1': 5, 'C2': 6
          }
          const aLevel = a.resource ? (levelOrder[a.resource.level] || 999) : 999
          const bLevel = b.resource ? (levelOrder[b.resource.level] || 999) : 999
          if (aLevel !== bLevel) {
            return aLevel - bLevel
          }
          // If same level, sort alphabetically by title
          const aTitle = a.resource?.title || ''
          const bTitle = b.resource?.title || ''
          return aTitle.localeCompare(bTitle)
        }
        case 'alphabetical': {
          const aTitle = a.resource?.title || ''
          const bTitle = b.resource?.title || ''
          return aTitle.localeCompare(bTitle)
        }
        case 'date':
        default: {
          // Sort by assignedAt date (newest first)
          const aDate = a.assignedAt ? new Date(a.assignedAt).getTime() : 0
          const bDate = b.assignedAt ? new Date(b.assignedAt).getTime() : 0
          return bDate - aDate
        }
      }
    })
  }, [assignments, sortBy, showStatuses, searchQuery, selectedSkill])

  const toggleStatus = (key: ProgressStatusKey) => {
    setView((prev) => ({
      ...prev,
      showStatuses: { ...prev.showStatuses, [key]: !prev.showStatuses[key] },
    }))
  }

  const worksheetAssignments = sortedAssignments.filter((assignment) => !isReferenceAssignment(assignment))
  const referenceAssignments = sortedAssignments.filter(isReferenceAssignment)

  const anyStatusSelected =
    showStatuses.NOT_STARTED || showStatuses.IN_PROGRESS || showStatuses.COMPLETED

  const hasActiveFilters = searchQuery.trim() !== '' || selectedSkill !== 'All'

  const emptyMessage = (() => {
    if (assignments.length === 0) {
      return 'No assignments yet.'
    }
    if (!anyStatusSelected) {
      return 'Tick at least one status under Show to see assignments.'
    }
    if (sortedAssignments.length === 0) {
      if (hasActiveFilters) {
        return 'No assignments match your search or category filter. Try different keywords or choose All categories.'
      }
      return 'No assignments match the statuses you selected. Try ticking another box.'
    }
    return null
  })()

  return (
    <div>
      <div className="flex flex-col gap-4 mb-4 sm:flex-row sm:justify-between sm:items-start">
        <h3 className="text-sm font-medium text-gray-700 shrink-0">Assignments</h3>
        <div className="flex flex-col gap-4 w-full sm:w-auto sm:items-end">
          <div className="w-full sm:w-80">
            <label htmlFor="assignment-search" className="block text-sm font-medium text-gray-700 mb-2">
              Search
            </label>
            <div className="relative">
              <input
                id="assignment-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  const searchQuery = e.target.value
                  setView((prev) => ({ ...prev, searchQuery }))
                }}
                placeholder="Search by title, category, or level…"
                className="w-full border border-gray-300 rounded-md pl-3 pr-9 py-2 text-sm focus:outline-none bg-white"
                onFocus={(e) => (e.currentTarget.style.borderColor = '#38438f')}
                onBlur={(e) => (e.currentTarget.style.borderColor = '#d1d5db')}
                autoComplete="off"
              />
              {searchQuery.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => setView((prev) => ({ ...prev, searchQuery: '' }))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                  aria-label="Clear search"
                  title="Clear search"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full sm:w-[36rem]">
            <div>
              <label htmlFor="category-filter" className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <select
                id="category-filter"
                value={selectedSkill}
                onChange={(e) => {
                  const selectedSkill = e.target.value
                  setView((prev) => ({ ...prev, selectedSkill }))
                }}
                className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none w-full text-sm"
                onFocus={(e) => (e.currentTarget.style.borderColor = '#38438f')}
                onBlur={(e) => (e.currentTarget.style.borderColor = '#d1d5db')}
              >
                {categoryOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sort-by" className="block text-sm font-medium text-gray-700 mb-2">
                Sort by
              </label>
              <select
                id="sort-by"
                value={sortBy}
                onChange={(e) => {
                  const sortBy = e.target.value as SortOption
                  setView((prev) => ({ ...prev, sortBy }))
                }}
                className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none w-full text-sm"
                onFocus={(e) => (e.currentTarget.style.borderColor = '#38438f')}
                onBlur={(e) => (e.currentTarget.style.borderColor = '#d1d5db')}
              >
                <option value="date">Date Added (Newest First)</option>
                <option value="level">Level</option>
                <option value="alphabetical">Alphabetically</option>
              </select>
            </div>
          </div>

          <fieldset className="w-full sm:min-w-[280px] border border-gray-200 rounded-md p-3 bg-gray-50/50">
            <legend className="text-sm font-medium text-gray-700 px-1">Show</legend>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-4 sm:gap-y-2">
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded border-gray-300 text-indigo-900 focus:ring-offset-0 focus:ring-[#38438f]"
                  checked={showStatuses.NOT_STARTED}
                  onChange={() => toggleStatus('NOT_STARTED')}
                />
                Not started
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded border-gray-300 text-indigo-900 focus:ring-offset-0 focus:ring-[#38438f]"
                  checked={showStatuses.IN_PROGRESS}
                  onChange={() => toggleStatus('IN_PROGRESS')}
                />
                In progress
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded border-gray-300 text-indigo-900 focus:ring-offset-0 focus:ring-[#38438f]"
                  checked={showStatuses.COMPLETED}
                  onChange={() => toggleStatus('COMPLETED')}
                />
                Completed
              </label>
            </div>
          </fieldset>
        </div>
      </div>
      {hasActiveFilters && sortedAssignments.length > 0 && (
        <p className="text-sm text-gray-500 mb-3">
          Showing {sortedAssignments.length} of {assignments.length} assignment
          {assignments.length === 1 ? '' : 's'}
        </p>
      )}
      <div className="space-y-2">
        {worksheetAssignments.length === 0 && referenceAssignments.length === 0 ? (
          <p className="text-sm text-gray-500">{emptyMessage}</p>
        ) : (
          <>
            {worksheetAssignments.map((assignment) => (
              <AssignmentLink key={assignment.id} assignment={assignment} viewAs={viewAs} />
            ))}
            {referenceAssignments.length > 0 && (
              <ReferenceDocumentsFolder count={referenceAssignments.length}>
                {referenceAssignments.map((assignment) => (
                  <AssignmentLink key={assignment.id} assignment={assignment} viewAs={viewAs} />
                ))}
              </ReferenceDocumentsFolder>
            )}
          </>
        )}
      </div>
    </div>
  )
}

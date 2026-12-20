/**
 * Admin Fee Management Page
 * Comprehensive fee management with tabs for structures, categories, discounts, collection, and reports
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { FeeStructureModal, FeeCategoryModal, FeeDiscountModal, CollectPaymentModal, StudentFeeDiscountsModal, FeeRemindersPanel, PaymentsPanel } from '../../components/admin/fees'
import { OnlinePaymentModal } from '../../components/admin/fees/OnlinePaymentModal'
import { ConfirmDialog, StatsCard, StatsGrid } from '../../components/shared'
import {
  Plus,
  RefreshCw,
  IndianRupee,
  Search,
  X,
  Layers,
  Tag,
  Percent,
  Receipt,
  BarChart3,
  BellRing,
  Edit2,
  Trash2,
  Users,
  AlertTriangle,
  CheckCircle,
  Clock,
  CreditCard,
  TrendingUp,
} from 'lucide-react'
import { toast } from 'sonner'
import { ErrorState } from '@/components/ui/error-state'
import { EmptyState } from '@/components/ui/empty-state'
import { TableSkeleton } from '@/components/ui/loading-skeleton'
import { formatMoney } from '@/lib/format'
import {
  useFeeCategories,
  useFeeStructures,
  useFeeDiscounts,
  useStudentFees,
  useFeeCollectionSummary,
  useCreateFeeCategory,
  useUpdateFeeCategory,
  useDeleteFeeCategory,
  useCreateFeeStructure,
  useUpdateFeeStructure,
  useDeleteFeeStructure,
  useCreateFeeDiscount,
  useUpdateFeeDiscount,
  useDeleteFeeDiscount,
  useCollectPayment,
} from '../../hooks/useFees'
import { useGrades, useAcademicYears } from '../../hooks/useAcademics'
import type {
  FeeCategory,
  FeeCategoryCreate,
  FeeStructureListItem,
  FeeStructureCreate,
  FeeDiscountListItem,
  FeeDiscountCreate,
  StudentFeeListItem,
  CollectPaymentData,
} from '../../types/fees.types'

type TabType = 'structures' | 'categories' | 'discounts' | 'collection' | 'payments' | 'reports' | 'reminders'

export const Route = createFileRoute('/admin/fees')({
  component: FeesManager,
})

function FeesManager() {
  // Active tab
  const [activeTab, setActiveTab] = useState<TabType>('structures')

  // Filters
  const [search, setSearch] = useState('')
  const [academicYearFilter, setAcademicYearFilter] = useState<string>('')
  const [gradeFilter, setGradeFilter] = useState<string>('')
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')

  // Modals
  const [isStructureModalOpen, setIsStructureModalOpen] = useState(false)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false)
  const [isCollectModalOpen, setIsCollectModalOpen] = useState(false)
  const [isDiscountsModalOpen, setIsDiscountsModalOpen] = useState(false)
  const [isOnlinePaymentModalOpen, setIsOnlinePaymentModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

  // Selected items
  const [selectedStructure, setSelectedStructure] = useState<FeeStructureListItem | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<FeeCategory | null>(null)
  const [selectedDiscount, setSelectedDiscount] = useState<FeeDiscountListItem | null>(null)
  const [selectedStudentFee, setSelectedStudentFee] = useState<StudentFeeListItem | null>(null)
  const [deleteType, setDeleteType] = useState<'structure' | 'category' | 'discount' | null>(null)

  // Loading states
  const [isDeleting, setIsDeleting] = useState(false)

  // Data fetching
  const { data: categoriesData, isLoading: isLoadingCategories, isError: isErrorCategories, refetch: refetchCategories } = useFeeCategories()
  const { data: structuresData, isLoading: isLoadingStructures, isError: isErrorStructures, refetch: refetchStructures } = useFeeStructures({
    academic_year: academicYearFilter || undefined,
    grade: gradeFilter || undefined,
    category: categoryFilter || undefined,
    search: search || undefined,
  })
  const { data: discountsData, isLoading: isLoadingDiscounts, isError: isErrorDiscounts, refetch: refetchDiscounts } = useFeeDiscounts({
    academic_year: academicYearFilter || undefined,
    search: search || undefined,
  })
  const { data: studentFeesData, isLoading: isLoadingStudentFees, isError: isErrorStudentFees, refetch: refetchStudentFees } = useStudentFees({
    academic_year: academicYearFilter || undefined,
    grade: gradeFilter || undefined,
    status: statusFilter as 'pending' | 'partial' | 'paid' | 'overdue' | undefined,
    search: search || undefined,
  })
  const { data: summaryData, isLoading: isLoadingSummary, isError: isErrorSummary, refetch: refetchSummary } = useFeeCollectionSummary(academicYearFilter || undefined)
  const { data: gradesData } = useGrades()
  const { data: academicYearsData } = useAcademicYears()

  // Mutations
  const createCategory = useCreateFeeCategory()
  const updateCategory = useUpdateFeeCategory()
  const deleteCategory = useDeleteFeeCategory()
  const createStructure = useCreateFeeStructure()
  const updateStructure = useUpdateFeeStructure()
  const deleteStructure = useDeleteFeeStructure()
  const createDiscount = useCreateFeeDiscount()
  const updateDiscount = useUpdateFeeDiscount()
  const deleteDiscount = useDeleteFeeDiscount()
  const collectPayment = useCollectPayment()

  // Set default academic year filter
  useEffect(() => {
    if (academicYearsData?.results && !academicYearFilter) {
      const current = academicYearsData.results.find((y) => y.is_current)
      if (current) {
        setAcademicYearFilter(current.id.toString())
      }
    }
  }, [academicYearsData, academicYearFilter])

  // Derived data
  const categories = categoriesData || []
  const structures = structuresData?.results || []
  const discounts = discountsData || []
  const studentFees = studentFeesData?.results || []
  const grades = gradesData?.results || []
  const academicYears = academicYearsData?.results || []

  // Handlers
  const handleRefresh = useCallback(() => {
    switch (activeTab) {
      case 'structures':
        refetchStructures()
        break
      case 'categories':
        refetchCategories()
        break
      case 'discounts':
        refetchDiscounts()
        break
      case 'collection':
        refetchStudentFees()
        break
    }
  }, [activeTab, refetchStructures, refetchCategories, refetchDiscounts, refetchStudentFees])

  const handleClearFilters = () => {
    setSearch('')
    setGradeFilter('')
    setCategoryFilter('')
    setStatusFilter('')
    const currentYear = academicYears.find((y) => y.is_current)
    if (currentYear) {
      setAcademicYearFilter(currentYear.id.toString())
    }
  }

  // Category handlers
  const handleSaveCategory = async (data: FeeCategoryCreate) => {
    if (selectedCategory) {
      await updateCategory.mutateAsync({ id: selectedCategory.id, data })
    } else {
      await createCategory.mutateAsync(data)
    }
  }

  // Structure handlers
  const handleSaveStructure = async (data: FeeStructureCreate) => {
    if (selectedStructure) {
      await updateStructure.mutateAsync({ id: selectedStructure.id, data })
    } else {
      await createStructure.mutateAsync(data)
    }
  }

  // Discount handlers
  const handleSaveDiscount = async (data: FeeDiscountCreate) => {
    if (selectedDiscount) {
      await updateDiscount.mutateAsync({ id: selectedDiscount.id, data })
    } else {
      await createDiscount.mutateAsync(data)
    }
  }

  // Payment handler
  const handleCollectPayment = async (data: CollectPaymentData) => {
    await collectPayment.mutateAsync(data)
  }

  // Delete handler
  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      switch (deleteType) {
        case 'structure':
          if (selectedStructure) {
            await deleteStructure.mutateAsync(selectedStructure.id)
            toast.success('Fee structure deleted successfully')
          }
          break
        case 'category':
          if (selectedCategory) {
            await deleteCategory.mutateAsync(selectedCategory.id)
            toast.success('Fee category deleted successfully')
          }
          break
        case 'discount':
          if (selectedDiscount) {
            await deleteDiscount.mutateAsync(selectedDiscount.id)
            toast.success('Discount deleted successfully')
          }
          break
      }
      setIsDeleteDialogOpen(false)
    } catch (error) {
      console.error('Delete failed:', error)
      toast.error('Failed to delete. Please try again.')
    } finally {
      setIsDeleting(false)
      setSelectedStructure(null)
      setSelectedCategory(null)
      setSelectedDiscount(null)
      setDeleteType(null)
    }
  }

  // Tab content
  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'structures', label: 'Fee Structures', icon: <Layers className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <Tag className="w-4 h-4" /> },
    { id: 'discounts', label: 'Discounts', icon: <Percent className="w-4 h-4" /> },
    { id: 'collection', label: 'Collection', icon: <Receipt className="w-4 h-4" /> },
    { id: 'payments', label: 'Payments', icon: <Receipt className="w-4 h-4" /> },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'reminders', label: 'Reminders', icon: <BellRing className="w-4 h-4" /> },
  ]

  const hasFilters = Boolean(search || gradeFilter || categoryFilter || statusFilter)
  const isLoading = isLoadingCategories || isLoadingStructures || isLoadingDiscounts || isLoadingStudentFees

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Fee Management</h1>
            <p className="text-muted-foreground">
              Manage fee structures, categories, discounts, and collections
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            {activeTab === 'structures' && (
              <button
                onClick={() => {
                  setSelectedStructure(null)
                  setIsStructureModalOpen(true)
                }}
                className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Add Structure
              </button>
            )}
            {activeTab === 'categories' && (
              <button
                onClick={() => {
                  setSelectedCategory(null)
                  setIsCategoryModalOpen(true)
                }}
                className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Add Category
              </button>
            )}
            {activeTab === 'discounts' && (
              <button
                onClick={() => {
                  setSelectedDiscount(null)
                  setIsDiscountModalOpen(true)
                }}
                className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Add Discount
              </button>
            )}
          </div>
        </div>

        {/* Stats */}
        {activeTab === 'reports' && summaryData && (
          <StatsGrid columns={4}>
            <StatsCard
              icon={IndianRupee}
              iconBgColor="bg-green-100"
              iconColor="text-green-600"
              value={formatMoney(summaryData.total_fees_collected)}
              label="Total Collected"
            />
            <StatsCard
              icon={AlertTriangle}
              iconBgColor="bg-red-100"
              iconColor="text-red-600"
              value={formatMoney(summaryData.total_outstanding)}
              label="Outstanding"
            />
            <StatsCard
              icon={TrendingUp}
              iconBgColor="bg-blue-100"
              iconColor="text-blue-600"
              value={`${Number(summaryData.collection_percentage).toFixed(1)}%`}
              label="Collection Rate"
            />
            <StatsCard
              icon={Users}
              iconBgColor="bg-purple-100"
              iconColor="text-purple-600"
              value={summaryData.overdue_count}
              label="Overdue Students"
            />
          </StatsGrid>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-xl border border-border">
          <div className="flex border-b border-border overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'text-primary border-b-2 border-primary -mb-px'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {/* Filters */}
          {activeTab !== 'reminders' && activeTab !== 'payments' && (
          <div className="p-4 border-b border-border">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder={`Search ${activeTab}...`}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <select
                value={academicYearFilter}
                onChange={(e) => setAcademicYearFilter(e.target.value)}
                className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">All Years</option>
                {academicYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name} {year.is_current ? '(Current)' : ''}
                  </option>
                ))}
              </select>

              {(activeTab === 'structures' || activeTab === 'collection') && (
                <select
                  value={gradeFilter}
                  onChange={(e) => setGradeFilter(e.target.value)}
                  className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">All Grades</option>
                  {grades.map((grade) => (
                    <option key={grade.id} value={grade.id}>
                      {grade.name}
                    </option>
                  ))}
                </select>
              )}

              {activeTab === 'structures' && (
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}

              {activeTab === 'collection' && (
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="partial">Partial</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                </select>
              )}

              {(search || gradeFilter || categoryFilter || statusFilter) && (
                <button
                  onClick={handleClearFilters}
                  className="flex items-center gap-2 px-3.5 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                  Clear
                </button>
              )}
            </div>
          </div>

          )}

          {/* Tab Content */}
          <div className="p-4">
            {activeTab === 'reminders' && <FeeRemindersPanel />}
            {activeTab === 'payments' && <PaymentsPanel />}
            {/* Structures Tab */}
            {activeTab === 'structures' && (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Name</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Category</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Grade</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Amount</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Frequency</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Students</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingStructures ? (
                      <tr>
                        <td colSpan={8} className="p-4"><TableSkeleton rows={5} columns={5} /></td>
                      </tr>
                    ) : isErrorStructures ? (
                      <tr>
                        <td colSpan={8}>
                          <ErrorState title="Could not load fee structures" onRetry={() => refetchStructures()} />
                        </td>
                      </tr>
                    ) : structures.length === 0 ? (
                      <tr>
                        <td colSpan={8}>
                          <EmptyState
                              title={hasFilters ? 'No results match your filters' : 'No fee structures yet'}
                              description={hasFilters ? 'Try clearing the search or filters.' : 'Fee structures set the amount each grade pays for a fee category.'}
                              action={hasFilters ? (
                                <button type="button" onClick={handleClearFilters} className="px-4 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted">Clear filters</button>
                              ) : (
                                <button type="button" onClick={() => { setSelectedStructure(null); setIsStructureModalOpen(true) }} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90"><Plus className="w-4 h-4" />Add fee structure</button>
                              )}
                          />
                        </td>
                      </tr>
                    ) : (
                      structures.map((structure) => (
                        <tr key={structure.id} className="border-b border-border hover:bg-muted/50">
                          <td className="py-3 px-4">
                            <div className="font-medium text-foreground">{structure.name}</div>
                            <div className="text-xs text-muted-foreground">{structure.academic_year_name}</div>
                          </td>
                          <td className="py-3 px-4 text-sm text-foreground">
                            <span className="px-2 py-1 bg-muted rounded text-xs">{structure.category_code}</span>
                          </td>
                          <td className="py-3 px-4 text-sm text-foreground">{structure.grade_name || 'All'}</td>
                          <td className="py-3 px-4 text-sm text-foreground text-right font-medium">
                            {formatMoney(structure.amount)}
                          </td>
                          <td className="py-3 px-4 text-sm text-foreground">{structure.frequency_display}</td>
                          <td className="py-3 px-4 text-sm text-foreground text-center">{structure.student_count}</td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded ${
                                structure.is_active
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {structure.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => {
                                  setSelectedStructure(structure)
                                  setIsStructureModalOpen(true)
                                }}
                                className="p-1.5 hover:bg-muted rounded transition-colors"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4 text-muted-foreground" />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedStructure(structure)
                                  setDeleteType('structure')
                                  setIsDeleteDialogOpen(true)
                                }}
                                className="p-1.5 hover:bg-red-50 rounded transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Categories Tab */}
            {activeTab === 'categories' && (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Name</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Code</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Description</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Structures</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Mandatory</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingCategories ? (
                      <tr>
                        <td colSpan={7} className="p-4"><TableSkeleton rows={5} columns={5} /></td>
                      </tr>
                    ) : isErrorCategories ? (
                      <tr>
                        <td colSpan={7}>
                          <ErrorState title="Could not load fee categories" onRetry={() => refetchCategories()} />
                        </td>
                      </tr>
                    ) : categories.length === 0 ? (
                      <tr>
                        <td colSpan={7}>
                          <EmptyState
                              title={hasFilters ? 'No results match your filters' : 'No fee categories yet'}
                              description={hasFilters ? 'Try clearing the search or filters.' : 'Create categories such as Tuition or Transport, then set amounts for them.'}
                              action={hasFilters ? (
                                <button type="button" onClick={handleClearFilters} className="px-4 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted">Clear filters</button>
                              ) : (
                                <button type="button" onClick={() => { setSelectedCategory(null); setIsCategoryModalOpen(true) }} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90"><Plus className="w-4 h-4" />Add fee category</button>
                              )}
                          />
                        </td>
                      </tr>
                    ) : (
                      categories.map((category) => (
                        <tr key={category.id} className="border-b border-border hover:bg-muted/50">
                          <td className="py-3 px-4 font-medium text-foreground">{category.name}</td>
                          <td className="py-3 px-4 text-sm">
                            <code className="px-2 py-1 bg-muted rounded text-xs">{category.code}</code>
                          </td>
                          <td className="py-3 px-4 text-sm text-muted-foreground max-w-xs truncate">
                            {category.description || '-'}
                          </td>
                          <td className="py-3 px-4 text-sm text-foreground text-center">
                            {category.fee_structure_count || 0}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {category.is_mandatory ? (
                              <CheckCircle className="w-4 h-4 text-green-500 mx-auto" />
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded ${
                                category.is_active
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {category.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => {
                                  setSelectedCategory(category)
                                  setIsCategoryModalOpen(true)
                                }}
                                className="p-1.5 hover:bg-muted rounded transition-colors"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4 text-muted-foreground" />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedCategory(category)
                                  setDeleteType('category')
                                  setIsDeleteDialogOpen(true)
                                }}
                                className="p-1.5 hover:bg-red-50 rounded transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Discounts Tab */}
            {activeTab === 'discounts' && (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Name</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Code</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Criteria</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Value</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Validity</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Usage</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingDiscounts ? (
                      <tr>
                        <td colSpan={8} className="p-4"><TableSkeleton rows={5} columns={5} /></td>
                      </tr>
                    ) : isErrorDiscounts ? (
                      <tr>
                        <td colSpan={8}>
                          <ErrorState title="Could not load discounts" onRetry={() => refetchDiscounts()} />
                        </td>
                      </tr>
                    ) : discounts.length === 0 ? (
                      <tr>
                        <td colSpan={8}>
                          <EmptyState
                              title={hasFilters ? 'No results match your filters' : 'No discounts yet'}
                              description={hasFilters ? 'Try clearing the search or filters.' : 'Discounts such as sibling or scholarship reduce what a student owes.'}
                              action={hasFilters ? (
                                <button type="button" onClick={handleClearFilters} className="px-4 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted">Clear filters</button>
                              ) : (
                                <button type="button" onClick={() => { setSelectedDiscount(null); setIsDiscountModalOpen(true) }} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90"><Plus className="w-4 h-4" />Add discount</button>
                              )}
                          />
                        </td>
                      </tr>
                    ) : (
                      discounts.map((discount) => (
                        <tr key={discount.id} className="border-b border-border hover:bg-muted/50">
                          <td className="py-3 px-4">
                            <div className="font-medium text-foreground">{discount.name}</div>
                            <div className="text-xs text-muted-foreground">{discount.description}</div>
                          </td>
                          <td className="py-3 px-4 text-sm">
                            <code className="px-2 py-1 bg-muted rounded text-xs">{discount.code}</code>
                          </td>
                          <td className="py-3 px-4 text-sm text-foreground">{discount.criteria_display}</td>
                          <td className="py-3 px-4 text-sm text-foreground text-right font-medium">
                            {discount.discount_type === 'percentage' ? `${discount.value}%` : `${formatMoney(discount.value)}`}
                          </td>
                          <td className="py-3 px-4 text-sm text-foreground">
                            {discount.valid_from && discount.valid_until
                              ? `${new Date(discount.valid_from).toLocaleDateString(intlLocale())} - ${new Date(discount.valid_until).toLocaleDateString(intlLocale())}`
                              : 'Always'}
                          </td>
                          <td className="py-3 px-4 text-sm text-foreground text-center">{discount.usage_count}</td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded ${
                                discount.is_active && discount.is_currently_valid
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {discount.is_active ? (discount.is_currently_valid ? 'Active' : 'Expired') : 'Inactive'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => {
                                  setSelectedDiscount(discount)
                                  setIsDiscountModalOpen(true)
                                }}
                                className="p-1.5 hover:bg-muted rounded transition-colors"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4 text-muted-foreground" />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedDiscount(discount)
                                  setDeleteType('discount')
                                  setIsDeleteDialogOpen(true)
                                }}
                                className="p-1.5 hover:bg-red-50 rounded transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Collection Tab */}
            {activeTab === 'collection' && (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Student</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Fee</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Due Date</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Amount</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Paid</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Balance</th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingStudentFees ? (
                      <tr>
                        <td colSpan={8} className="p-4"><TableSkeleton rows={5} columns={5} /></td>
                      </tr>
                    ) : isErrorStudentFees ? (
                      <tr>
                        <td colSpan={8}>
                          <ErrorState title="Could not load student fees" onRetry={() => refetchStudentFees()} />
                        </td>
                      </tr>
                    ) : studentFees.length === 0 ? (
                      <tr>
                        <td colSpan={8}>
                          <EmptyState
                              title={hasFilters ? 'No results match your filters' : 'No student fees found'}
                              description={hasFilters ? 'Try clearing the search or filters.' : 'Student fees appear here once fee structures are assigned.'}
                          />
                        </td>
                      </tr>
                    ) : (
                      studentFees.map((fee) => (
                        <tr key={fee.id} className="border-b border-border hover:bg-muted/50">
                          <td className="py-3 px-4">
                            <div className="font-medium text-foreground">{fee.student_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {fee.student_admission_number} | Grade {fee.student_grade}
                              {fee.student_section && `-${fee.student_section}`}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-sm text-foreground">{fee.fee_name}</div>
                            <div className="text-xs text-muted-foreground">{fee.category_name}</div>
                          </td>
                          <td className="py-3 px-4 text-sm">
                            <div className={`${fee.is_overdue ? 'text-red-600' : 'text-foreground'}`}>
                              {new Date(fee.due_date).toLocaleDateString(intlLocale())}
                            </div>
                            {fee.is_overdue && (
                              <div className="text-xs text-red-500">{fee.days_overdue} days overdue</div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-sm text-foreground text-right">
                            {formatMoney(fee.final_amount)}
                          </td>
                          <td className="py-3 px-4 text-sm text-green-600 text-right font-medium">
                            {formatMoney(fee.paid_amount)}
                          </td>
                          <td className="py-3 px-4 text-sm text-red-600 text-right font-medium">
                            {formatMoney(fee.balance_due)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded ${
                                fee.status === 'paid'
                                  ? 'bg-green-100 text-green-700'
                                  : fee.status === 'partial'
                                    ? 'bg-yellow-100 text-yellow-700'
                                    : fee.status === 'overdue'
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {fee.status === 'paid' && <CheckCircle className="w-3 h-3" />}
                              {fee.status === 'partial' && <Clock className="w-3 h-3" />}
                              {fee.status === 'overdue' && <AlertTriangle className="w-3 h-3" />}
                              {fee.status_display}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {fee.balance_due > 0 && (
                              <div className="flex items-center gap-2 justify-end">
                                <button
                                  onClick={() => {
                                    setSelectedStudentFee(fee)
                                    setIsDiscountsModalOpen(true)
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-foreground border border-border hover:bg-muted rounded-lg transition-colors"
                                  title="Apply or remove discounts"
                                >
                                  Discounts
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedStudentFee(fee)
                                    setIsCollectModalOpen(true)
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
                                  title="Collect payment (cash/check)"
                                >
                                  <CreditCard className="w-4 h-4" />
                                  Collect
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedStudentFee(fee)
                                    setIsOnlinePaymentModalOpen(true)
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                                  title="Pay online via Razorpay"
                                >
                                  <CreditCard className="w-4 h-4" />
                                  Pay Online
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <div className="space-y-6">
                {isLoadingSummary ? (
                  <TableSkeleton rows={4} columns={4} />
                ) : isErrorSummary ? (
                  <ErrorState title="Could not load reports" onRetry={() => refetchSummary()} />
                ) : summaryData ? (
                  <>
                    {/* Collection Summary */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-4 bg-muted/30 rounded-lg">
                        <div className="text-sm text-muted-foreground mb-1">Total Expected</div>
                        <div className="text-xl font-bold text-foreground">
                          {formatMoney(Number(summaryData.total_fees_expected))}
                        </div>
                      </div>
                      <div className="p-4 bg-green-50 rounded-lg">
                        <div className="text-sm text-green-600 mb-1">Total Collected</div>
                        <div className="text-xl font-bold text-green-700">
                          {formatMoney(Number(summaryData.total_fees_collected))}
                        </div>
                      </div>
                      <div className="p-4 bg-red-50 rounded-lg">
                        <div className="text-sm text-red-600 mb-1">Outstanding</div>
                        <div className="text-xl font-bold text-red-700">
                          {formatMoney(Number(summaryData.total_outstanding))}
                        </div>
                      </div>
                      <div className="p-4 bg-blue-50 rounded-lg">
                        <div className="text-sm text-blue-600 mb-1">Collection Rate</div>
                        <div className="text-xl font-bold text-blue-700">
                          {Number(summaryData.collection_percentage).toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    {/* Student Status */}
                    <div className="bg-muted/30 rounded-lg p-4">
                      <h3 className="font-medium text-foreground mb-4">Student Fee Status</h3>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-foreground">{summaryData.total_students}</div>
                          <div className="text-sm text-muted-foreground">Total Students</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{summaryData.fully_paid_count}</div>
                          <div className="text-sm text-muted-foreground">Fully Paid</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-yellow-600">{summaryData.partial_paid_count}</div>
                          <div className="text-sm text-muted-foreground">Partial Paid</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-gray-600">{summaryData.pending_count}</div>
                          <div className="text-sm text-muted-foreground">Pending</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-red-600">{summaryData.overdue_count}</div>
                          <div className="text-sm text-muted-foreground">Overdue</div>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <EmptyState
                    title="No report data yet"
                    description="Select an academic year to view the fee collection report."
                  />
                )}
              </div>
            )}
          </div>
        </div>

        {/* Modals */}
        <FeeStructureModal
          isOpen={isStructureModalOpen}
          onClose={() => {
            setIsStructureModalOpen(false)
            setSelectedStructure(null)
          }}
          onSave={handleSaveStructure}
          structure={selectedStructure}
          categories={categories}
          grades={grades}
          academicYears={academicYears}
          isLoading={createStructure.isPending || updateStructure.isPending}
        />

        <FeeCategoryModal
          isOpen={isCategoryModalOpen}
          onClose={() => {
            setIsCategoryModalOpen(false)
            setSelectedCategory(null)
          }}
          onSave={handleSaveCategory}
          category={selectedCategory}
          isLoading={createCategory.isPending || updateCategory.isPending}
        />

        <FeeDiscountModal
          isOpen={isDiscountModalOpen}
          onClose={() => {
            setIsDiscountModalOpen(false)
            setSelectedDiscount(null)
          }}
          onSave={handleSaveDiscount}
          discount={selectedDiscount}
          categories={categories}
          academicYears={academicYears}
          isLoading={createDiscount.isPending || updateDiscount.isPending}
        />

        <StudentFeeDiscountsModal
          isOpen={isDiscountsModalOpen}
          studentFee={selectedStudentFee}
          onClose={() => {
            setIsDiscountsModalOpen(false)
            setSelectedStudentFee(null)
          }}
        />

        <CollectPaymentModal
          isOpen={isCollectModalOpen}
          onClose={() => {
            setIsCollectModalOpen(false)
            setSelectedStudentFee(null)
          }}
          onCollect={handleCollectPayment}
          studentFee={selectedStudentFee}
          isLoading={collectPayment.isPending}
        />

        {selectedStudentFee && (
          <OnlinePaymentModal
            open={isOnlinePaymentModalOpen}
            onClose={() => {
              setIsOnlinePaymentModalOpen(false)
              setSelectedStudentFee(null)
            }}
            studentFee={selectedStudentFee}
            onSuccess={() => {
              toast.success('Payment successful!')
              refetchStudentFees()
              refetchSummary()
            }}
          />
        )}

        <ConfirmDialog
          isOpen={isDeleteDialogOpen}
          title={`Delete ${deleteType === 'structure' ? 'Fee Structure' : deleteType === 'category' ? 'Category' : 'Discount'}`}
          message={`Are you sure you want to delete "${
            deleteType === 'structure'
              ? selectedStructure?.name
              : deleteType === 'category'
                ? selectedCategory?.name
                : selectedDiscount?.name
          }"? This action cannot be undone.`}
          confirmText="Delete"
          variant="danger"
          isLoading={isDeleting}
          onConfirm={handleDelete}
          onClose={() => {
            setIsDeleteDialogOpen(false)
            setSelectedStructure(null)
            setSelectedCategory(null)
            setSelectedDiscount(null)
            setDeleteType(null)
          }}
        />
      </div>
    </AdminLayout>
  )
}

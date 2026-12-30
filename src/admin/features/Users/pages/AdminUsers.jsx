import React, { useState } from 'react'
import { Plus, Edit, SlidersHorizontal, Trash, User, UserPlus } from 'lucide-react'
import { useUsers } from '../hooks/useUsers'
import UserForm from '../components/UserForm'
import DataTable from '../../../components/common/DataTable'
import DataTableSkeleton from '../../../components/common/DataTableSkeleton'
import SearchBar from '../../../components/common/SearchBar'
import Button from '../../../components/common/Button'
import Modal from '../../../components/common/Modal'
import StatusBadge from '../../../components/common/StatusBadge'
import PageHeader from '../../../components/common/PageHeader'
import FilterBar from '../../../components/common/FilterBar'
import Pagination from '../../../components/common/Pagination'
import { useTranslation } from 'react-i18next'

const ROLE_COLORS = {
  Admin: 'text-purple-700',
  User: ' text-[#9d1159]',
}

const STATUS_COLORS = {
  '0': 'bg-green-100 text-green-600',
  '1': 'bg-red-100 text-red-500',
}

const getProfileImageUrl = (profile) => {
  if (!profile || typeof profile !== 'string') return ''
  if (profile.startsWith('http://') || profile.startsWith('https://')) return profile
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || ''
  return `${baseUrl}${profile.startsWith('/') ? '' : '/'}${profile}`
}

function UserAvatar({ name, profile }) {
  const [imgError, setImgError] = useState(false)
  const imageUrl = getProfileImageUrl(profile)

  if (imageUrl && !imgError) {
    return (
      <img
        src={imageUrl}
        alt={name || 'User avatar'}
        onError={() => setImgError(true)}
        className="h-10 w-10 min-w-[2.5rem] rounded object-cover border border-slate-200 bg-slate-50"
      />
    )
  }

  return (
    <div className="h-10 w-10 min-w-[2.5rem] bg-[#870d4c]/10 border border-[#870d4c]/20 rounded flex items-center justify-center text-[#870d4c] text-sm font-bold">
      {name?.charAt(0)?.toUpperCase() || '?'}
    </div>
  )
}

export default function AdminUsers() {
  const { t } = useTranslation()
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)

  const {
    search,
    filters,
    sortOrder,
    currentPage,
    isModalOpen,
    editingUser,
    paginatedUsers,
    totalPages,
    isLoading,
    isError,
    error,
    refetch,
    isSubmitting,
    isDeleting,
    setCurrentPage,
    handleFilterChange,
    handleSearchChange,
    handleSortChange,
    handleSubmit,
    handleEdit,
    handleDelete,
    openAddModal,
    closeModal,
  } = useUsers()

  const roleFilters = [
    {
      key: 'role',
      label: t('users.role') || 'Role',
      options: [
        { label: t('common.all'), value: '' },
        { label: t('users.admin'), value: 'Admin' },
        { label: t('users.user'), value: 'User' },
      ],
    },
  ]
  const userFilters = [
    ...roleFilters,
    {
      key: "status",
      label: t('users.status') || t('common.status') || 'Status',
      options: [
        { label: t("common.all"), value: "" },
        { label: t("users.statusActive"), value: "0" },
        { label: t("users.statusInactive"), value: "1" },
      ],
    },
  ]

  const sortFilters = [
    {
      key: 'sort',
      label: t('common.sort') || 'Sort',
      options: [
        { label: t('common.sortNewest'), value: 'newest' },
        { label: t('common.sortOldest'), value: 'oldest' },
        { label: t('common.sortAZ'), value: 'az' },
        { label: t('common.sortZA'), value: 'za' },
      ],
    },
  ]

  const columns = [
    {
      header: t('users.avatar'),
      accessor: 'avatar',
      render: (row) => <UserAvatar name={row.name} profile={row.profile} />,
    },
    {
      header: t('users.name'),
      accessor: 'name',
    },
    {
      header: t('users.email'),
      accessor: 'email',
      render: (row) => (
        <span className="text-slate-500">{row.email || '—'}</span>
      ),
    },
    {
      header: t('users.role'),
      render: (row) => {
        const roleKhmer = row.role === 'Admin' ? t('users.admin') : row.role === 'User' ? t('users.user') : row.role;
        return (
        <span
          className={`inline-flex items-center text-center px-2 py-1 rounded text-xs font-medium ${ROLE_COLORS[row.role] || 'bg-[#fcfafb] text-gray-600'
            }`}
        >
          {roleKhmer}
        </span>
        )
      },
    },
    {
      header: t('users.status'),
      accessor: 'status',
      render: (row) => {
        const status = String(row.status ?? '');
        if (status !== '0' && status !== '1') {
          return <StatusBadge variant="neutral" label={row.status ?? '—'} />;
        }
        return (
          <StatusBadge
            active={status === '0'}
            activeLabel={t('users.statusActive')}
            inactiveLabel={t('users.statusInactive')}
          />
        );
      },
    },
    {
      header: t('users.joinedDate'),
      accessor: 'created_at',
      render: (row) => (
        <span className="text-slate-500 text-sm">
          {row.createdAt
            ? new Date(row.createdAt).toLocaleString("km-KH", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "—"}
        </span>
      ),
    },
    {
      header: t('common.actions'),
      accessor: 'actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={() => handleEdit(row)}
            className="p-2 bg-[#fcfafb] border border-slate-200 rounded text-amber-500 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-600 transition-all"
            title={t('users.editUser')}
          >
            <Edit size={18} />
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            disabled={isDeleting}
            className="p-2 bg-[#fcfafb] border border-slate-200 rounded text-red-500 hover:bg-red-100 hover:border-red-200 hover:text-red-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            title={t('users.deleteUser')}
            aria-label={t('users.deleteUser')}
          >
            <Trash size={18} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <Modal
        isOpen={isModalOpen}
        onClose={isSubmitting ? () => {} : closeModal}
        icon={editingUser ? User : UserPlus}
        title={editingUser ? t('users.editUser') : t('users.addUserTitle')}
      >
        <UserForm
          initialData={editingUser}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          onClose={isSubmitting ? () => {} : closeModal}
        />
      </Modal>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          title={t('users.pageTitle')}
          description={t('users.pageDescription')}
        />
      </div>

      <div className="bg-white p-2 rounded border border-slate-200 shadow-sm space-y-4 relative z-5">
        <div className="flex items-center justify-between gap-4">
          <div className="hidden md:flex flex-wrap items-center gap-4">
            <FilterBar
              filters={userFilters}
              values={filters}
              onChange={handleFilterChange}
            />
            <FilterBar
              filters={sortFilters}
              values={{ sort: sortOrder }}
              onChange={(key, value) => handleSortChange({ target: { value } })}
            />
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <SearchBar
              value={search}
              onChange={handleSearchChange}
              placeholder={t('users.searchPlaceholder')}
              className="w-full max-w-sm"
            />
            <Button
              variant="primary"
              onClick={() => openAddModal()}
              className="shrink-0 whitespace-nowrap h-[42px] px-5"
            >
              <Plus size={16} className="mr-2" />
              <span className="hidden md:inline">{t('users.addUser')}</span>
              <span className="md:hidden">{t('common.addBtn')}</span>
            </Button>
            <button
              type="button"
              onClick={() => setShowAdvancedFilters(prev => !prev)}
              className={`md:hidden shrink-0 w-10 py-2.5 flex items-center justify-center rounded border transition-colors ${
                showAdvancedFilters
                  ? 'bg-[#fcfafb] border-slate-300 text-slate-700'
                  : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
              title={t('common.showFilters')}
              aria-label={t('common.showFilters')}
            >
              <SlidersHorizontal size={18} />
            </button>
          </div>
        </div>

        <div
          className={`grid transition-all duration-300 ease-in-out md:hidden ${
            showAdvancedFilters ? 'grid-rows-[1fr] opacity-100 overflow-visible' : 'grid-rows-[0fr] opacity-0 overflow-hidden !mt-0'
          }`}
        >
          <div className={showAdvancedFilters ? "overflow-visible" : "overflow-hidden"}>
            <div className="flex flex-wrap items-center gap-3 p-3 bg-[#fcfafb] border border-slate-200 rounded">
              <FilterBar
                filters={userFilters}
                values={filters}
                onChange={handleFilterChange}
                className="flex flex-wrap items-center gap-3 flex-1 min-w-[130px]"
              />
              <FilterBar
                filters={sortFilters}
                values={{ sort: sortOrder }}
                onChange={(key, value) => handleSortChange({ target: { value } })}
                className="flex flex-wrap items-center gap-3 flex-1 min-w-[130px]"
              />
            </div>
          </div>
        </div>
      </div>
      
      <div className="overflow-x-auto scrollbar-none bg-white border border-slate-200 rounded">
        {isLoading ? (
          <DataTableSkeleton columns={columns.length} rows={5} />
        ) : isError ? (
          <div role="alert" className="p-6 text-red-600">
            <p>{error?.response?.data?.message || error?.message || t('common.failed')}</p>
            <Button variant="outline" onClick={() => refetch()} className="mt-3">
              {t('common.retry')}
            </Button>
          </div>
        ) : (
          <>
            <DataTable columns={columns} data={paginatedUsers} />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>
    </div>
  )
}

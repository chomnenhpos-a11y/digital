import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Edit, SlidersHorizontal, ImageOff, Trash, Loader2, Printer, ScanBarcode, Package } from "lucide-react";
import { useProducts, getStockStatus } from "../hooks/useProducts";
import ProductsForm from "../components/ProductForm";
import ProductMediaIcons from "../components/ProductMediaIcons.jsx";
import DataTable from "../../../components/common/DataTable";
import DataTableSkeleton from "../../../components/common/DataTableSkeleton";
import SearchBar from "../../../components/common/SearchBar";
import Button from "../../../components/common/Button";
import Modal from "../../../components/common/Modal";
import StatusBadge from "../../../components/common/StatusBadge";
import PageHeader from "../../../components/common/PageHeader";
import FilterBar from "../../../components/common/FilterBar";
import Pagination from "../../../components/common/Pagination";
import { useCategoriesQuery } from "../../../../queries/categories/useCategoryQueries";
import { getCategoryDisplayName } from "../../Categories/utils/categoryUtils";
import { useTranslation } from "react-i18next";
import { useShopCurrency } from "../../../../hooks/useShopCurrency";

export default function AdminProducts() {
  const { t, i18n } = useTranslation();
  const { formatDualText } = useShopCurrency();
  const { data: categories = [], isPending: isCategoriesPending } = useCategoriesQuery();

  const {
    search,
    filters,
    sortOrder,
    currentPage,
    isModalOpen,
    editingProduct,
    paginatedProducts,
    totalPages,
    isLoading: isProductsLoading,
    isSubmitting,
    isDeleting,
    deletingProductId,
    setCurrentPage,
    handleFilterChange,
    handleSearchChange,
    handleSortChange,
    handleSubmit,
    handleEdit,
    handleDelete,
    openAddModal,
    closeModal,
  } = useProducts();

  const isLoading = isCategoriesPending || isProductsLoading;

  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const columns = [
    {
      header: t('products.image'),
      render: (row) =>
        row.image ? (
          <img
            src={row.image}
            alt={row.name}
            className="h-10 w-10 object-cover rounded"
          />
        ) : (
          <div className="h-10 w-10 bg-[#fcfafb] rounded flex items-center justify-center text-xs text-gray-400">
            <ImageOff size={20} className="text-gray-400"/>
          </div>
        ),
    },

    {
      header: t('products.productName'),
      accessor: "name",
      render: (row) => (
        <div className="min-w-[160px] space-y-2">
          <span className="font-semibold text-slate-900">{row.name}</span>
          <ProductMediaIcons media={row.media}/>
        </div>
      ),
    },

    {
      header: "SKU",
      accessor: "sku",
    },

    {
      header: t('products.category'),
      render: (row) => (
        <span className="text-sm text-slate-700">
          {getCategoryDisplayName(
            { name: row.categoryName, name_local: row.categoryNameLocal },
            i18n.language
          ) || "—"}
        </span>
      ),
    },

    {
      header: t('products.originalPrice'),
      render: (row) => (
        <span className="inline-flex items-center px-2 py-1 rounded tabular-nums font-semibold">
          {formatDualText(Number(row.price || 0))}
        </span>
      ),
    },
    {
      header: t('products.discount'),
      render: (row) =>
        Number(row.discountPrice) > 0 ? (
          <span className="inline-flex items-center px-2 py-1 rounded tabular-nums font-semibold text-red-600">
            {formatDualText(Number(row.discountPrice))}
          </span>
        ) : (
          <span className="text-slate-400 text-sm">—</span>
        ),
    },

    {
      header: t('products.salePrice'),
      render: (row) => (
        <span className="inline-flex items-center px-2 py-1 rounded tabular-nums font-semibold text-green-600">
          {formatDualText(Number(row.salePrice || 0))}
        </span>
      ),
    },

    {
      header: t('products.stock'),
      accessor: "stockQuantity",
    },

    {
      header: t('products.status'),
      render: (row) => {
        const status = getStockStatus(row.stockQuantity);

        const styles = {
          "In Stock": "bg-blue-100 text-blue-700",
          "Low Stock": "bg-yellow-100 text-yellow-700",
          "Out of Stock": "bg-red-100 text-red-700",
        };

        const statusKhmer =
          status === "In Stock"
            ? t('products.inStock')
            : status === "Low Stock"
              ? t('products.lowStock')
              : status === "Out of Stock"
                ? t('products.outOfStock')
                : status;

        return (
          <span
            className={`inline-flex items-center px-2 rounded font-normal ${styles[status]}`}
          >
            {statusKhmer}
          </span>
        );
      },
    },
    {
      header: t('products.salesStatus'),
      render: (row) => {
        const isActive = String(row.status) === "0";
        return (
          <StatusBadge
            active={isActive}
            activeLabel={t('products.activeStatus')}
            inactiveLabel={t('products.inactiveStatus')}
          />
        );
      },
    },
    {
      header: t('products.createdAt'),
      render: (row) => (
        <span className="text-sm text-slate-600">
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
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-3">
          <Link
            to={`/print/barcode/${row.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 bg-[#fcfafb] border border-slate-200 rounded text-violet-600 hover:bg-violet-50 hover:border-violet-200 hover:text-violet-700 transition-all"
            title={t('products.printBarcode')}
            aria-label={t('products.printBarcode')}
          >
            <Printer size={18} />
          </Link>
          <button
            onClick={() => handleEdit(row)}
            className="p-2 bg-[#fcfafb] border border-slate-200 rounded text-amber-500 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-600 transition-all"
            title={t('products.editProduct')}
          >
            <Edit size={18} />
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            disabled={isDeleting}
            className="p-2 bg-[#fcfafb] border border-slate-200 rounded text-red-500 hover:bg-red-100 hover:border-amber-200 hover:text-amber-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            title={t('products.deleteProduct')}
            aria-label={t('products.deleteProduct')}
            aria-busy={deletingProductId === row.id}
          >
            {deletingProductId === row.id ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Trash size={18} />
            )}
          </button>
        </div>
      ),
    },
  ];

  const productFilters = [
    {
      key: "category",
      label: t('products.category') || "Category",
      options: [
        t('common.all'),
        ...categories
          .map((c) => getCategoryDisplayName(c, i18n.language))
          .filter(Boolean),
      ],
      searchable: true,
    },
  ];

  const categoryFilters = [
    {
      key: "status",
      label: t('products.status') || t('common.status') || "Status",
      options: [
        { label: t('common.all'), value: t('common.all') },
        { label: t('products.inStock') || "In Stock", value: "In Stock" },
        { label: t('products.lowStock') || "Low Stock", value: "Low Stock" },
        { label: t('products.outOfStock') || "Out of Stock", value: "Out of Stock" },
      ],
    },
  ];

  const sortFilters = [
    {
      key: "sort",
      label: t('common.sort') || "Sort",
      options: [
        { label: t('common.sortNewest'), value: t('common.sortNewest') },
        { label: t('common.sortAZ'), value: t('common.sortAZ') },
        { label: t('common.sortZA'), value: t('common.sortZA') },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <Modal
        isOpen={isModalOpen}
        onClose={isSubmitting ? undefined : closeModal}
        icon={Package}
        title={editingProduct ? t('products.editProduct') : t('products.addProductTitle')}
      >
        <ProductsForm
          initialData={editingProduct}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
        />
      </Modal>


      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          title={t('products.pageTitle')}
          description={t('products.pageDescription')}
        />
      </div>

      <div className="bg-white p-2 rounded border border-slate-200 shadow-sm space-y-4 relative z-5">
        <div className="flex items-center justify-between gap-4">
          {/* Desktop Filters Layout: Category -- Status -- Sort */}
          <div className="hidden md:flex flex-wrap items-center gap-4">
            <FilterBar
              filters={productFilters}
              values={filters}
              onChange={handleFilterChange}
            />

            <FilterBar
              filters={categoryFilters}
              values={filters}
              onChange={handleFilterChange}
            />

            <FilterBar
              filters={sortFilters}
              values={{ sort: sortOrder }}
              onChange={(key, value) =>
                handleSortChange({
                  target: { value },
                })
              }
            />
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <SearchBar
              value={search}
              onChange={handleSearchChange}
              placeholder={t('products.searchPlaceholder')}
              className="w-full max-w-sm"
            />

            <Link
              to="/admin/products/barcodes"
              className="shrink-0 whitespace-nowrap h-[42px] px-3.5 inline-flex items-center gap-2 rounded border border-slate-200 bg-[#fcfafb] text-slate-700 hover:bg-violet-50 hover:border-violet-200 hover:text-violet-700 text-sm font-medium transition-colors"
              title={t('products.barcodesPageTitle')}
            >
              <ScanBarcode size={16} />
              <span className="hidden lg:inline">{t('products.barcodesPageTitle')}</span>
            </Link>

            <Button
              variant="primary"
              onClick={() => openAddModal()}
              className="shrink-0 whitespace-nowrap h-[42px] px-5"
            >
              <Plus size={16} className="mr-2" />

              <span className="hidden md:inline">{t('products.addProduct')}</span>

              <span className="md:hidden">{t('common.addBtn')}</span>
            </Button>

            <button
              type="button"
              onClick={() => setShowAdvancedFilters((prev) => !prev)}
              className={`md:hidden shrink-0 w-10 py-2.5 flex items-center justify-center rounded border transition-colors ${
                showAdvancedFilters
                  ? "bg-[#fcfafb] border-slate-300 text-slate-700"
                  : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
              }`}
              title={t('common.showFilters')}
              aria-label={t('common.showFilters')}
            >
              <SlidersHorizontal size={18} />
            </button>
          </div>
        </div>

        {/* Mobile Filters Dropdown Layout: Category -- Status -- Sort */}
        <div
          className={`grid transition-all duration-300 ease-in-out md:hidden ${
            showAdvancedFilters
              ? "grid-rows-[1fr] opacity-100 overflow-visible"
              : "grid-rows-[0fr] opacity-0 overflow-hidden !mt-0"
          }`}
        >
          <div className={showAdvancedFilters ? "overflow-visible" : "overflow-hidden"}>
            <div className="flex flex-wrap items-center gap-3 p-3 bg-[#fcfafb] border border-slate-200 rounded">
              <FilterBar
                filters={productFilters}
                values={filters}
                onChange={handleFilterChange}
                className="flex flex-wrap items-center gap-3 flex-1 min-w-[130px]"
              />

              <FilterBar
                filters={categoryFilters}
                values={filters}
                onChange={handleFilterChange}
                className="flex flex-wrap items-center gap-3 flex-1 min-w-[130px]"
              />

              <FilterBar
                filters={sortFilters}
                values={{ sort: sortOrder }}
                onChange={(key, value) =>
                  handleSortChange({
                    target: { value },
                  })
                }
                className="flex flex-wrap items-center gap-3 flex-1 min-w-[130px]"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto scrollbar-none bg-white border border-slate-200 rounded">
        {isLoading ? (
          <DataTableSkeleton columns={columns.length} rows={5} />
        ) : (
          <>
            <DataTable columns={columns} data={paginatedProducts} />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>
    </div>
  );
}

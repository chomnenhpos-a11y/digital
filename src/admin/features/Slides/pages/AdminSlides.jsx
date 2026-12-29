import React, { useState } from "react";
import { Edit, Plus, Image } from "lucide-react";
import { useTranslation } from "react-i18next";
import Swal from "../../../../lib/alert"; // 1. Don't forget to import SweetAlert2!
import { useSlides } from "../hooks/useSlides";
import SlideForm from "../components/SlideForm";
import PageHeader from "../../../components/common/PageHeader";
import DataTable from "../../../components/common/DataTable";
import DataTableSkeleton from "../../../components/common/DataTableSkeleton";
import Modal from "../../../components/common/Modal";
import StatusBadge from "../../../components/common/StatusBadge";
import Pagination from "../../../components/common/Pagination";
import {
  normalizeBannerImage,
  resolveBannerImageUrl,
} from "../../../../services/slideService";

export default function AdminSlides() {
  const { t } = useTranslation();

  const {
    currentPage,
    isModalOpen,
    editingSlide,
    paginatedSlides,
    totalPages,
    isLoading,
    isSubmitting,
    setCurrentPage,
    handleSubmit,
    handleEdit,
    openAddModal,
    closeModal,
    slides,
  } = useSlides();

  const MAX_PROMOTIONS = 5;
  const totalCount = slides ? slides.length : paginatedSlides.length;
  const isLimitReached = totalCount >= MAX_PROMOTIONS;

  const handleAddClick = () => {
    if (isLimitReached) {
      Swal.fire({
        icon: "warning",
        title: t("promotions.limitAlertTitle") || "Limit Reached",
        text: t("promotions.limitAlertText") || "You can only create a maximum of 5 promotions.",
        confirmButtonColor: "#2563eb",
      });
      return;
    }
    openAddModal();
  };

  const columns = [
    {
      header: t("promotions.bannerOrColor", "Banner / Color"),
      render: (row) => {
        const bannerImage = normalizeBannerImage(row.banner_image);
        if (bannerImage) {
          const imageUrl = resolveBannerImageUrl(bannerImage);
          return (
            <div className="relative h-10 w-20 min-w-[2.5rem] rounded border border-slate-200 shadow-sm overflow-hidden bg-slate-100">
              <img
                src={imageUrl}
                alt={row.title || "Banner"}
                className="h-full w-full object-cover"
              />
            </div>
          );
        }

        const background = row.backgroundColor?.trim();

        return (
          <div
            className="h-10 w-20 min-w-[2.5rem] rounded border border-slate-200 shadow-sm"
            style={
              background?.includes("gradient")
                ? {
                    backgroundImage: background,
                  }
                : {
                    backgroundColor: background || "#f1f5f9",
                  }
            }
            title={background || ""}
          />
        );
      },
    },
    {
      header: t("promotions.badge"),
      render: (row) => (
        <span className="inline-block whitespace-nowrap font-bold bg-[#fcfafb] dark:bg-[#1A3556] text-slate-800 dark:text-slate-100 py-1 px-2.5 rounded border border-slate-300 dark:border-[#5092D5]/50">
          {row.tag}
        </span>
      ),
    },
    {
      header: t("promotions.titleLabel"),
      accessor: "title",
    },
    {
      header: t("promotions.descriptionLabel"),
      accessor: "description",
    },
    {
      header: t("promotions.discount"),
      render: (row) => (
        <span className="inline-block whitespace-nowrap font-bold bg-pink-600 text-white py-1 px-2 rounded border-2 border-slate-400">
          {row.discountPercentage || 0}%
        </span>
      ),
    },
    {
      header: t("promotions.ctaText"),
      accessor: "ctaText",
    },
    {
      header: t("promotions.status"),
      render: (row) => (
        <StatusBadge
          active={row.status === "Active"}
          activeLabel={t("promotions.active")}
          inactiveLabel={t("promotions.inactive")}
        />
      ),
    },
    {
      header: t("promotions.createdAt"),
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
      header: t("common.actions"),
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={() => handleEdit(row)}
            className="p-2 bg-[#fcfafb] border border-slate-200 rounded text-amber-500 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-600 transition-all"
            title={t("promotions.editPromotion")}
          >
            <Edit size={18} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        icon={Image}
        title={
          editingSlide
            ? t("promotions.editPromotion")
            : t("promotions.addPromotionTitle")
        }
      >
        <SlideForm
          initialData={editingSlide}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
        />
      </Modal>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          title={t("promotions.pageTitle")}
          description={t("promotions.pageDescription")}
        />

        {/* 2. Removed `disabled={isLimitReached}` so onClick can fire and show SweetAlert */}
        <button
          onClick={handleAddClick}
          className={`flex w-fit items-center gap-2 px-4 py-2 text-sm font-medium rounded transition-colors shadow-sm ${
            isLimitReached
              ? "bg-slate-200 text-slate-500 hover:bg-slate-300 cursor-pointer"
              : "bg-[#9d1159] text-white hover:bg-[#9d1159]"
          }`}
        >
          <Plus size={16} />
          {t("promotions.addPromotionTitle")}
        </button>
      </div>

      <div className="overflow-x-auto scrollbar-none bg-white border border-slate-200 rounded">
        {isLoading ? (
          <DataTableSkeleton columns={columns.length} rows={5} />
        ) : (
          <>
            <DataTable columns={columns} data={paginatedSlides} />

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
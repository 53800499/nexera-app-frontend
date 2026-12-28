"use client";

import { useEffect, useMemo, useState } from "react";

export const DEFAULT_PAGE_SIZE = 15;
export const PAGE_SIZE_OPTIONS = [10, 15, 25, 50, 100] as const;

export interface UsePaginationResult<T> {
  paginatedItems: T[];
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  startItem: number;
  endItem: number;
  setCurrentPage: (page: number) => void;
  setPageSize: (size: number) => void;
}

export function usePagination<T>(
  items: T[],
  initialPageSize: number = DEFAULT_PAGE_SIZE,
): UsePaginationResult<T> {
  const [currentPage, setCurrentPageState] = useState<number>(1);
  const [pageSize, setPageSizeState] = useState<number>(initialPageSize);

  const safeItems = Array.isArray(items) ? items : [];
  const totalItems = safeItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPageState(1);
    }
  }, [currentPage, totalPages]);

  const clampedPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedItems = useMemo(() => {
    const startIdx = (clampedPage - 1) * pageSize;
    return safeItems.slice(startIdx, startIdx + pageSize);
  }, [safeItems, clampedPage, pageSize]);

  const startItem = totalItems === 0 ? 0 : (clampedPage - 1) * pageSize + 1;
  const endItem = Math.min(clampedPage * pageSize, totalItems);

  const setCurrentPage = (page: number) => {
    setCurrentPageState(Math.min(Math.max(1, page), totalPages));
  };

  const setPageSize = (size: number) => {
    setPageSizeState(size);
    setCurrentPageState(1);
  };

  return {
    paginatedItems,
    currentPage: clampedPage,
    totalPages,
    pageSize,
    totalItems,
    startItem,
    endItem,
    setCurrentPage,
    setPageSize,
  };
}

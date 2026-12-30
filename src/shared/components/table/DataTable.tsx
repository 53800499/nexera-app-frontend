"use client";

import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/shared/components/feedback";
import { usePagination, DEFAULT_PAGE_SIZE } from "./usePagination";
import { TablePaginationBar } from "./TablePaginationBar";

export type DataTableColumn<T> = {
  key: string;
  header: React.ReactNode;
  className?: string;
  headerClassName?: string;
  cellClassName?: string;
  accessor?: (row: T) => React.ReactNode;
  render?: (row: T, rowIndex: number) => React.ReactNode;
};

type DataTableProps<T> = {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T, rowIndex: number) => string;
  emptyState?: React.ReactNode;
  tableClassName?: string;
  headerClassName?: string;
  bodyClassName?: string;
  rowClassName?: (row: T, rowIndex: number) => string;
  pageSize?: number;
  disablePagination?: boolean;
};

const DEFAULT_HEADER_CELL_CLASS =
  "px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-600 text-start dark:text-gray-300 whitespace-nowrap";
const DEFAULT_BODY_CELL_CLASS =
  "px-4 py-2.5 text-[13px] text-gray-700 text-start dark:text-gray-200 tabular-nums align-middle";

export function DataTable<T>({
  data,
  columns,
  rowKey,
  emptyState,
  tableClassName,
  headerClassName = "border-b border-gray-200 bg-slate-50/90 dark:border-gray-800 dark:bg-gray-800/80",
  bodyClassName = "divide-y divide-gray-100 bg-white dark:divide-gray-800/80 dark:bg-transparent",
  rowClassName,
  pageSize = DEFAULT_PAGE_SIZE,
  disablePagination = false,
}: DataTableProps<T>) {
  const pagination = usePagination(data, pageSize);
  const rowsToRender = disablePagination ? data : pagination.paginatedItems;

  const resolvedEmptyState =
    emptyState ?? (
      <EmptyState
        title="Aucune donnée"
        description="Il n'y a rien à afficher pour le moment."
        className="border-0 bg-transparent py-8"
      />
    );

  return (
    <div className="nexera-datatable-shell w-full overflow-hidden">
      <div className="w-full overflow-x-auto custom-scrollbar">
        <Table className={`w-full border-collapse ${tableClassName ?? ""}`}>
        <TableHeader className={headerClassName}>
          <TableRow>
            {columns.map((column) => {
              const isActionsCol =
                column.key === "actions" ||
                column.header === "Actions" ||
                column.header === "Action";
              const headerLabel =
                column.header === "Action" ? "Actions" : column.header;
              return (
                <TableCell
                  key={column.key}
                  isHeader
                  className={`${DEFAULT_HEADER_CELL_CLASS} ${isActionsCol ? "text-right whitespace-nowrap" : ""} ${column.className ?? ""} ${column.headerClassName ?? ""}`}
                >
                  {headerLabel}
                </TableCell>
              );
            })}
          </TableRow>
        </TableHeader>

        <TableBody className={bodyClassName}>
          {rowsToRender.length === 0 ? (
            <TableRow>
              <td className="p-0" colSpan={columns.length}>
                {resolvedEmptyState}
              </td>
            </TableRow>
          ) : (
            rowsToRender.map((row, rowIndex) => (
              <TableRow
                key={rowKey(row, rowIndex)}
                className={`transition-colors hover:bg-brand-50/40 dark:hover:bg-white/[0.03] ${rowClassName?.(row, rowIndex) ?? ""}`}
              >
                {columns.map((column) => {
                  const isActionsCol =
                    column.key === "actions" ||
                    column.header === "Actions" ||
                    column.header === "Action";
                  return (
                    <TableCell
                      key={`${column.key}-${rowIndex}`}
                      className={`${DEFAULT_BODY_CELL_CLASS} ${isActionsCol ? "text-right whitespace-nowrap" : ""} ${column.className ?? ""} ${column.cellClassName ?? ""}`}
                    >
                      {column.render
                        ? column.render(row, rowIndex)
                        : column.accessor
                          ? column.accessor(row)
                          : null}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      </div>

      {!disablePagination && data.length > 0 && (
        <TablePaginationBar
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          startItem={pagination.startItem}
          endItem={pagination.endItem}
          onPageChange={pagination.setCurrentPage}
          onPageSizeChange={pagination.setPageSize}
        />
      )}
    </div>
  );
}

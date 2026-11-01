import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';
import { cn } from '../../lib/utils';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  itemName?: string;
  className?: string;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  itemName = 'records',
  className,
}) => {
  if (totalPages <= 1 && totalItems <= itemsPerPage) {
    return (
      <div className={cn('p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500', className)}>
        <span>
          Showing <strong>{totalItems}</strong> {totalItems === 1 ? itemName.replace(/s$/, '') : itemName}
        </span>
        <span className="text-slate-400 font-medium">Page 1 of 1</span>
      </div>
    );
  }

  const startItem = totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  // Generate page numbers with ellipses
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  return (
    <div
      className={cn(
        'p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 select-none',
        className
      )}
    >
      {/* Range Info */}
      <div className="text-center sm:text-left">
        Showing <strong>{startItem}</strong> to <strong>{endItem}</strong> of{' '}
        <strong>{totalItems}</strong> {itemName}
      </div>

      {/* Page Navigation Controls */}
      <div className="flex items-center gap-1 sm:gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
          className="px-2.5 py-1 text-xs font-semibold"
          aria-label="Previous page"
        >
          <span className="hidden xs:inline">Previous</span>
        </Button>

        <div className="flex items-center gap-1">
          {getPageNumbers().map((page, index) => {
            if (page === '...') {
              return (
                <span
                  key={`ellipsis-${index}`}
                  className="w-7 h-7 flex items-center justify-center text-slate-400 font-bold"
                >
                  …
                </span>
              );
            }

            const pageNum = Number(page);
            const isActive = pageNum === currentPage;

            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => onPageChange(pageNum)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-xs font-bold transition-colors flex items-center justify-center',
                  isActive
                    ? 'bg-forest-800 text-white shadow-subtle'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                )}
              >
                {pageNum}
              </button>
            );
          })}
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
          className="px-2.5 py-1 text-xs font-semibold"
          aria-label="Next page"
        >
          <span className="hidden xs:inline">Next</span>
        </Button>
      </div>
    </div>
  );
};

import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ pagination, onPageChange }) {
  const { page, limit, total, total_pages } = pagination
  if (!total || total_pages <= 1) return null

  const start = (page - 1) * limit + 1
  const end = Math.min(page * limit, total)

  const getPageNumbers = () => {
    const pages = []
    const maxVisible = 5
    let startPage = Math.max(1, page - Math.floor(maxVisible / 2))
    const endPage = Math.min(total_pages, startPage + maxVisible - 1)
    startPage = Math.max(1, endPage - maxVisible + 1)
    for (let i = startPage; i <= endPage; i += 1) {
      pages.push(i)
    }
    return pages
  }

  return (
    <div className="pagination">
      <p className="pagination-info">
        Showing {start}–{end} of {total} patients
      </p>
      <div className="pagination-controls">
        <button
          type="button"
          className="pagination-btn"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
          <span>Previous</span>
        </button>
        {getPageNumbers().map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            className={`pagination-btn pagination-page ${pageNumber === page ? 'active' : ''}`}
            onClick={() => onPageChange(pageNumber)}
            aria-label={`Page ${pageNumber}`}
            aria-current={pageNumber === page ? 'page' : undefined}
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          className="pagination-btn"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= total_pages}
          aria-label="Next page"
        >
          <span>Next</span>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

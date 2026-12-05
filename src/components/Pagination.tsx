// 번호 방식 페이지 넘기기 — 지금 페이지 앞뒤로 몇 개만 보여요
export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number
  totalPages: number
  onChange: (page: number) => void
}) {
  if (totalPages <= 1) return null

  const pages: (number | 'gap')[] = []
  const add = (p: number) => {
    if (p >= 1 && p <= totalPages && !pages.includes(p)) pages.push(p)
  }
  add(1)
  if (page - 2 > 2) pages.push('gap')
  for (let p = page - 2; p <= page + 2; p++) add(p)
  if (page + 2 < totalPages - 1) pages.push('gap')
  add(totalPages)

  return (
    <nav className="pagination" aria-label="페이지">
      <button className="page-button" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="이전 페이지">
        ‹
      </button>
      {pages.map((p, i) =>
        p === 'gap' ? (
          <span key={`gap-${i}`} className="page-gap">
            …
          </span>
        ) : (
          <button
            key={p}
            className={p === page ? 'page-button current' : 'page-button'}
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
          >
            {p}
          </button>
        ),
      )}
      <button
        className="page-button"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="다음 페이지"
      >
        ›
      </button>
    </nav>
  )
}

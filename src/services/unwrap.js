// The API answers either { ...data } or { data: { ...data } }.
export const unwrap = (res) => res.data?.data ?? res.data;

// Paged lists come as { data: [...], pagination }: keep both so tables can show totals and pages.
export const unwrapPage = (res) => (Array.isArray(res.data?.data) ? res.data : unwrap(res));

/** Standard backend envelope. Adjust once the real API contract is known. */
export type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  message?: string;
};

export type Paginated<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
};

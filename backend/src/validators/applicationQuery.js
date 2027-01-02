import { ApiError } from "../middleware/errors.js";
import { applicationStatuses, dateOnly } from "./application.js";

const fields = new Set(["search", "status", "fromDate", "toDate", "sortBy", "order"]);
const sortFields = new Set(["company", "applied", "status"]);

function invalid(message) {
  throw new ApiError(400, message);
}

export function validateApplicationQuery(query) {
  if (Object.keys(query).some((key) => !fields.has(key))) {
    invalid("Unsupported query parameters");
  }
  for (const [key, value] of Object.entries(query)) {
    if (typeof value !== "string") invalid(key + " must be a single value");
  }

  const search = (query.search ?? "").trim();
  if (search.length > 200) invalid("Search must be at most 200 characters");

  let status;
  if (query.status !== undefined) {
    if (!Object.hasOwn(applicationStatuses, query.status)) invalid("Invalid status");
    status = applicationStatuses[query.status];
  }

  const fromDate = query.fromDate === undefined ? undefined : dateOnly(query.fromDate, "fromDate");
  const toDate = query.toDate === undefined ? undefined : dateOnly(query.toDate, "toDate");
  if (fromDate && toDate && fromDate > toDate) invalid("fromDate must not be later than toDate");

  const sortBy = query.sortBy ?? "applied";
  const order = query.order ?? "desc";
  if (!sortFields.has(sortBy)) invalid("Invalid sortBy");
  if (order !== "asc" && order !== "desc") invalid("Invalid order");

  return { search, status, fromDate, toDate, sortBy, order };
}

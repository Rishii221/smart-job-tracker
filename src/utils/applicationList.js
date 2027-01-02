const statusOrder = ["Applied", "Interview", "Offer", "Rejected"];

export function filterAndSortApplications(
  applications,
  {
    search = "",
    status = "All",
    dateFrom = "",
    dateTo = "",
    sortBy = "date",
    direction = "desc",
  } = {},
) {
  const query = search.trim().toLocaleLowerCase();
  const multiplier = direction === "asc" ? 1 : -1;

  return applications
    .filter(
      (application) =>
        (status === "All" || application.status === status) &&
        (!query ||
          `${application.company} ${application.title}`
            .toLocaleLowerCase()
            .includes(query)) &&
        (!dateFrom || application.applied >= dateFrom) &&
        (!dateTo || application.applied <= dateTo),
    )
    .sort((a, b) => {
      let comparison;
      if (sortBy === "company") {
        comparison = a.company.localeCompare(b.company, undefined, {
          sensitivity: "base",
        });
      } else if (sortBy === "status") {
        comparison =
          statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status);
      } else {
        comparison = a.applied.localeCompare(b.applied);
      }
      return comparison * multiplier;
    });
}

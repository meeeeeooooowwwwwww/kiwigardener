export function directoryFilterLink(a, filter, label) {
  const query = new URLSearchParams([[filter, label]]);
  return a("/gardeners/?" + query, label, "gardener-filter-link");
}

export function directoryFilterLinks(a, filter, labels) {
  return labels.map(label => directoryFilterLink(a, filter, label)).join(", ");
}

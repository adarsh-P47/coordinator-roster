export function hasEarlierDuplicate(previousRows, row, getKey) {
  const key = getKey(row);
  return previousRows.some((previousRow) => getKey(previousRow) === key);
}

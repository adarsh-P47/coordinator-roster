import Papa from 'papaparse';

export function parseCsv(file) {
  if (typeof File === 'undefined' || !(file instanceof File)) {
    return Promise.reject(new Error('Choose a CSV file to import.'));
  }

  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header) => header.trim(),
      complete: (result) => {
        if (result.errors.length) {
          reject(new Error(`Unable to parse CSV: ${result.errors[0].message}`));
          return;
        }
        resolve(result.data);
      },
      error: (error) => reject(new Error(`Unable to read CSV: ${error.message}`)),
    });
  });
}

export function toCsv(rows, columns) {
  const options = columns?.length ? { columns } : { header: true };
  const normalizedRows = rows.map((row) => {
    if (!row || Array.isArray(row) || typeof row !== 'object') return row;
    return Object.fromEntries(Object.entries(row).map(([key, value]) => [
      key,
      value !== null && typeof value === 'object' ? JSON.stringify(value) : value,
    ]));
  });
  return Papa.unparse(normalizedRows, options);
}

export function downloadCsv(filename, rows, columns) {
  const csv = `\uFEFF${toCsv(rows, columns)}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

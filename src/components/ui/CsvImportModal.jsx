import { useMemo, useRef, useState } from 'react';
import { Download, FileUp, Upload } from 'lucide-react';
import Button from './Button';
import Modal from './Modal';
import { useToast } from '../../hooks/useToast';
import { downloadCsv, parseCsv } from '../../utils/csv';

function rowValidation(row, index, columns, validateRow, previousRows) {
  const missing = columns.find((column) => column.required && !String(row[column.name] ?? '').trim());
  if (missing) return `${missing.name} is required.`;

  try {
    return validateRow?.(row, index, previousRows) || '';
  } catch (error) {
    return error instanceof Error ? error.message : 'This row could not be validated.';
  }
}

export default function CsvImportModal({
  open,
  onClose,
  title,
  columns,
  templateFileName,
  validateRow,
  onImport,
  saving = false,
}) {
  const fileInput = useRef(null);
  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [parseError, setParseError] = useState('');
  const [importing, setImporting] = useState(false);
  const { toast } = useToast();

  const validatedRows = useMemo(() => rows.map((row, index) => ({
    row,
    index: index + 1,
    error: rowValidation(row, index + 1, columns, validateRow, rows.slice(0, index)),
  })), [columns, rows, validateRow]);
  const validRows = validatedRows.filter((item) => !item.error).map((item) => item.row);
  const skippedCount = validatedRows.length - validRows.length;
  const busy = saving || importing;

  function reset() {
    setRows([]);
    setFileName('');
    setParseError('');
    setLoading(false);
    setDragging(false);
    if (fileInput.current) fileInput.current.value = '';
  }

  function close() {
    if (busy) return;
    reset();
    onClose?.();
  }

  async function loadFile(file) {
    if (!file) return;
    setLoading(true);
    setRows([]);
    setParseError('');
    setFileName(file.name);
    try {
      setRows(await parseCsv(file));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to read this CSV file.';
      setParseError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function importRows() {
    if (!validRows.length || busy) return;
    setImporting(true);
    try {
      const result = await onImport(validRows);
      const added = Number.isInteger(result) ? result : validRows.length;
      const skipped = skippedCount + validRows.length - added;
      toast.success(`${added} added, ${skipped} skipped`);
      reset();
      onClose?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to import CSV rows.');
    } finally {
      setImporting(false);
    }
  }

  function downloadTemplate() {
    const example = Object.fromEntries(columns.map((column) => [column.name, column.example ?? '']));
    downloadCsv(templateFileName, [example], columns.map((column) => column.name));
  }

  return (
    <Modal
      open={open}
      title={title}
      onClose={close}
      footer={(
        <>
          <Button variant="secondary" onClick={downloadTemplate}><Download size={15} /> Download template</Button>
          <Button variant="secondary" onClick={close} disabled={busy}>Cancel</Button>
          <Button onClick={importRows} disabled={!validRows.length || busy}>
            <Upload size={15} /> {importing ? 'Importing...' : `Import ${validRows.length} valid`}
          </Button>
        </>
      )}
    >
      <div className="max-h-[70vh] space-y-4 overflow-y-auto">
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(event) => loadFile(event.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            loadFile(event.dataTransfer.files?.[0]);
          }}
          className={`flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition-colors ${dragging ? 'border-link bg-active' : 'border-border bg-background hover:border-link/60 hover:bg-hover'}`}
        >
          <FileUp size={22} className="text-link" />
          <span className="text-sm font-semibold">{fileName || 'Choose a CSV file or drag it here'}</span>
          <span className="text-xs text-text-muted">CSV files only</span>
        </button>

        {loading && <p role="status" className="py-6 text-center text-sm text-text-muted">Reading and validating CSV...</p>}
        {!loading && parseError && <p role="alert" className="rounded-xl border border-danger-border bg-danger-bg p-3 text-sm text-danger-text">{parseError}</p>}
        {!loading && fileName && rows.length === 0 && !parseError && (
          <p className="rounded-xl border border-border bg-background p-5 text-center text-sm text-text-muted">The selected file has no data rows.</p>
        )}
        {!loading && rows.length > 0 && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold">{validRows.length} valid · {skippedCount} skipped</span>
              <span className="text-text-muted">Showing the first {Math.min(20, validatedRows.length)} of {validatedRows.length} rows</span>
            </div>
            <div className="overflow-auto rounded-xl border border-border">
              <table className="min-w-full text-left text-xs">
                <thead className="sticky top-0 bg-hover text-text-muted">
                  <tr>
                    <th className="whitespace-nowrap px-3 py-2">Row</th>
                    {columns.map((column) => <th key={column.name} title={column.description} className="whitespace-nowrap px-3 py-2">{column.name}</th>)}
                    <th className="whitespace-nowrap px-3 py-2">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {validatedRows.slice(0, 20).map(({ row, index, error }) => (
                    <tr key={`${index}-${row[columns[0]?.name]}`} className={error ? 'bg-danger-bg/50' : ''}>
                      <td className="px-3 py-2 text-text-muted">{index}</td>
                      {columns.map((column) => <td key={column.name} className="max-w-48 truncate px-3 py-2">{row[column.name] || '—'}</td>)}
                      <td className={`min-w-40 px-3 py-2 ${error ? 'text-danger-text' : 'text-success-text'}`}>{error || 'Ready to import'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {!fileName && !loading && (
          <p className="text-xs leading-5 text-text-muted">{columns.map((column) => `${column.name}${column.required ? ' (required)' : ' (optional)'}: ${column.description}`).join(' · ')}</p>
        )}
      </div>
    </Modal>
  );
}

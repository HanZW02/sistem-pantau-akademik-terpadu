import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import {
  CSV_ENTITY_CONFIGS,
  downloadCsvTemplate,
  executeCsvImport,
  getEntityConfig,
  validateCsvForEntity,
  type CsvEntityType,
  type CsvImportExecutionResult,
  type CsvValidationResult,
  type DuplicateMode,
} from '../../services/csvImportService';

interface CsvImportTabProps {
  initialEntity?: CsvEntityType;
  onImportSuccess?: () => Promise<void> | void;
}

const MAX_PREVIEW_ROWS = 100;

export const CsvImportTab: React.FC<CsvImportTabProps> = ({
  initialEntity = 'mahasiswa',
  onImportSuccess,
}) => {
  const [selectedEntity, setSelectedEntity] = useState<CsvEntityType>(initialEntity);
  const [duplicateMode, setDuplicateMode] = useState<DuplicateMode>('skip');
  const [autoCreateUsers, setAutoCreateUsers] = useState(true);

  const [fileName, setFileName] = useState<string | null>(null);
  const [rawCsvText, setRawCsvText] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [validation, setValidation] = useState<CsvValidationResult | null>(null);
  const [previewFilter, setPreviewFilter] = useState<'all' | 'valid' | 'error'>('all');

  const [importing, setImporting] = useState(false);
  const [executionResult, setExecutionResult] = useState<CsvImportExecutionResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sinkronkan target jika dipanggil dari tombol pintas tab lain
  useEffect(() => {
    setSelectedEntity(initialEntity);
    setFileName(null);
    setRawCsvText(null);
    setValidation(null);
    setValidationError(null);
    setExecutionResult(null);
  }, [initialEntity]);

  const entityConfig = useMemo(() => getEntityConfig(selectedEntity), [selectedEntity]);
  const masterEntities = useMemo(
    () => CSV_ENTITY_CONFIGS.filter((c) => c.group === 'master'),
    []
  );
  const operationalEntities = useMemo(
    () => CSV_ENTITY_CONFIGS.filter((c) => c.group === 'operasional'),
    []
  );

  const resetFileState = () => {
    setFileName(null);
    setRawCsvText(null);
    setValidation(null);
    setValidationError(null);
    setExecutionResult(null);
    setPreviewFilter('all');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleChangeEntity = (entity: CsvEntityType) => {
    setSelectedEntity(entity);
    resetFileState();
  };

  const runValidation = async (entity: CsvEntityType, text: string) => {
    setValidating(true);
    setValidationError(null);
    setExecutionResult(null);
    try {
      const res = await validateCsvForEntity(entity, text);
      setValidation(res);
    } catch (err) {
      setValidation(null);
      setValidationError(err instanceof Error ? err.message : 'Gagal memvalidasi file CSV.');
    } finally {
      setValidating(false);
    }
  };

  const handleFileSelected = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setValidationError('Format file harus berekstensi .csv');
      return;
    }
    const text = await file.text();
    setFileName(file.name);
    setRawCsvText(text);
    setPreviewFilter('all');
    await runValidation(selectedEntity, text);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFileSelected(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFileSelected(file);
  };

  const executableCount = useMemo(() => {
    if (!validation) return 0;
    return duplicateMode === 'update'
      ? validation.summary.validNew + validation.summary.validDuplicate
      : validation.summary.validNew;
  }, [validation, duplicateMode]);

  const visiblePreviewRows = useMemo(() => {
    if (!validation) return [];
    const filtered = validation.rows.filter((r) => {
      if (previewFilter === 'valid') return r.status !== 'error';
      if (previewFilter === 'error') return r.status === 'error';
      return true;
    });
    return filtered.slice(0, MAX_PREVIEW_ROWS);
  }, [validation, previewFilter]);

  const handleExecuteImport = async () => {
    if (!validation || executableCount === 0) return;
    setImporting(true);
    setExecutionResult(null);
    try {
      const res = await executeCsvImport(selectedEntity, validation.rows, {
        duplicateMode,
        autoCreateUsers,
      });
      setExecutionResult(res);

      // Validasi ulang terhadap kondisi database terbaru agar status duplikat terbarui
      if (rawCsvText) {
        const refreshed = await validateCsvForEntity(selectedEntity, rawCsvText);
        setValidation(refreshed);
      }

      if (onImportSuccess && (res.inserted > 0 || res.updated > 0)) {
        await onImportSuccess();
      }
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : 'Gagal menjalankan injeksi data.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-purple-600" />
            <h3 className="text-lg font-bold text-slate-900">Import Data Massal dari Prodi (CSV)</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Unggah file CSV dari Prodi/Fakultas untuk diinjeksi ke Supabase dengan validasi format dan pemetaan relasi otomatis.
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadCsvTemplate(selectedEntity)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Unduh Template {entityConfig.label} (.csv)
        </button>
      </div>

      {/* Step 1: Pilih Target Tabel */}
      <div className="space-y-3">
        <div className="text-xs font-bold text-slate-700 uppercase tracking-wide">
          1. Pilih Target Tabel (Ikuti urutan 1 → 9 jika mengisi dari awal)
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Grup Master */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase">
              Data Master (Impor Lebih Dulu)
            </div>
            <div className="flex flex-wrap gap-2">
              {masterEntities.map((item) => {
                const active = selectedEntity === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleChangeEntity(item.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-purple-300'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.order}
                    </span>
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grup Operasional */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase">
              Data Operasional & Akademik
            </div>
            <div className="flex flex-wrap gap-2">
              {operationalEntities.map((item) => {
                const active = selectedEntity === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleChangeEntity(item.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-purple-300'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.order}
                    </span>
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Info Kolom Target */}
        <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-200/70 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-purple-950">
              Tabel: <code className="font-mono bg-purple-100 px-1.5 py-0.5 rounded">{entityConfig.key}</code>
            </span>
            <span className="text-xs text-slate-600">{entityConfig.description}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-semibold text-slate-600 mr-1">Kolom Wajib:</span>
            {entityConfig.requiredColumns.map((col) => (
              <span
                key={col}
                className="font-mono font-semibold px-2 py-0.5 rounded bg-white border border-purple-200 text-purple-800"
              >
                {col}
              </span>
            ))}

            {entityConfig.optionalColumns.length > 0 && (
              <>
                <span className="font-semibold text-slate-500 ml-2 mr-1">Opsional:</span>
                {entityConfig.optionalColumns.map((col) => (
                  <span
                    key={col}
                    className="font-mono px-2 py-0.5 rounded bg-white/70 border border-dashed border-slate-300 text-slate-600"
                  >
                    {col}
                  </span>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Step 2: Opsi & Area Unggah File */}
      <div className="space-y-3">
        <div className="text-xs font-bold text-slate-700 uppercase tracking-wide">
          2. Konfigurasi & Unggah Berkas CSV
        </div>

        {/* Opsi Mode Duplikat & Auto-Users */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700">Jika data sudah ada di database:</span>
            <div className="inline-flex bg-white border border-slate-200 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setDuplicateMode('skip')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  duplicateMode === 'skip'
                    ? 'bg-purple-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lewati (Skip)
              </button>
              <button
                type="button"
                onClick={() => setDuplicateMode('update')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  duplicateMode === 'update'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Perbarui (Update)
              </button>
            </div>
          </div>

          {selectedEntity === 'mahasiswa' && (
            <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoCreateUsers}
                onChange={(e) => setAutoCreateUsers(e.target.checked)}
                className="rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
              />
              <span>Otomatis buatkan akun login di tabel <code className="font-mono">users</code> (default password = NIM)</span>
            </label>
          )}
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
            isDragging
              ? 'border-purple-500 bg-purple-50/60'
              : 'border-slate-300 bg-slate-50/50 hover:border-purple-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleInputChange}
            className="hidden"
          />

          {fileName ? (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>{fileName}</span>
                <button
                  type="button"
                  onClick={resetFileState}
                  className="text-slate-400 hover:text-rose-600 ml-1 cursor-pointer"
                  aria-label="Hapus file"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-semibold text-purple-700 hover:underline cursor-pointer"
              >
                Ganti file CSV
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
                <Upload className="w-5 h-5" />
              </div>
              <div className="text-xs text-slate-700">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-bold text-purple-700 hover:underline cursor-pointer"
                >
                  Pilih file CSV
                </button>{' '}
                atau seret & jatuhkan (*drag and drop*) ke area ini
              </div>
              <p className="text-[11px] text-slate-400">
                Mendukung pemisah koma (<code>,</code>) maupun titik koma (<code>;</code>) hasil ekspor Excel.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Loading Validasi */}
      {validating && (
        <div className="flex items-center justify-center gap-2 py-6 text-xs font-semibold text-purple-700">
          <Loader2 className="w-4 h-4 animate-spin" />
          Membaca file CSV dan mencocokkan relasi ke Supabase...
        </div>
      )}

      {/* Error Umum */}
      {validationError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Error Kolom Wajib Kurang */}
      {validation && validation.missingColumns.length > 0 && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1.5">
          <div className="font-bold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            Header CSV tidak sesuai dengan tabel {entityConfig.label}
          </div>
          <p>
            Kolom wajib yang belum ada:{' '}
            {validation.missingColumns.map((col) => (
              <code key={col} className="font-mono bg-rose-100 px-1.5 py-0.5 rounded mx-0.5 font-bold">
                {col}
              </code>
            ))}
          </p>
        </div>
      )}

      {/* Hasil Eksekusi Injeksi */}
      {executionResult && (
        <div
          className={`p-4 rounded-xl border text-xs space-y-2.5 ${
            executionResult.failed === 0
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="font-bold flex items-center gap-2">
              {executionResult.failed === 0 ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              )}
              <span>
                Injeksi ke tabel <code className="font-mono">{selectedEntity}</code> selesai dijalankan
              </span>
            </div>

            {!onImportSuccess && (executionResult.inserted > 0 || executionResult.updated > 0) && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer self-start sm:self-auto"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Muat Ulang Dashboard
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2 font-mono text-[11px]">
            <span className="px-2.5 py-1 rounded-md bg-white border border-emerald-200 font-bold text-emerald-800">
              Ditambahkan: {executionResult.inserted}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-white border border-blue-200 font-bold text-blue-800">
              Diperbarui: {executionResult.updated}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200 font-bold text-slate-600">
              Dilewati: {executionResult.skipped}
            </span>
            {executionResult.usersCreated > 0 && (
              <span className="px-2.5 py-1 rounded-md bg-white border border-purple-200 font-bold text-purple-800">
                Akun Users Dibuat: {executionResult.usersCreated}
              </span>
            )}
            {executionResult.failed > 0 && (
              <span className="px-2.5 py-1 rounded-md bg-white border border-rose-200 font-bold text-rose-700">
                Gagal: {executionResult.failed}
              </span>
            )}
          </div>

          {executionResult.errors.length > 0 && (
            <ul className="list-disc list-inside space-y-0.5 text-rose-800 max-h-32 overflow-y-auto pt-1">
              {executionResult.errors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Step 3: Pratinjau Validasi & Tombol Eksekusi */}
      {validation && validation.missingColumns.length === 0 && validation.rows.length > 0 && (
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                3. Pratinjau Validasi Sebelum Injeksi
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  Total: {validation.summary.total}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Baru: {validation.summary.validNew}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  Sudah Ada: {validation.summary.validDuplicate}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800">
                  Error: {validation.summary.invalid}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Filter Pratinjau */}
              <div className="inline-flex bg-slate-100 p-1 rounded-lg text-xs">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'valid', label: 'Valid' },
                    { id: 'error', label: `Error (${validation.summary.invalid})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPreviewFilter(item.id)}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                      previewFilter === item.id
                        ? 'bg-white text-purple-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Tombol Injeksi */}
              <button
                type="button"
                disabled={importing || executableCount === 0}
                onClick={handleExecuteImport}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {importing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Menginjeksi ke Supabase...
                  </>
                ) : (
                  <>
                    <Database className="w-4 h-4" />
                    Injeksi {executableCount} Baris ke Supabase
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Tabel Pratinjau */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 w-14">Baris</th>
                  <th className="py-2.5 px-3 w-36">Status</th>
                  {validation.headers.map((col) => (
                    <th key={col} className="py-2.5 px-3 font-mono whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                  <th className="py-2.5 px-3">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {visiblePreviewRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={validation.headers.length + 3}
                      className="py-6 text-center text-slate-400"
                    >
                      Tidak ada baris pada filter ini.
                    </td>
                  </tr>
                ) : (
                  visiblePreviewRows.map((row) => (
                    <tr
                      key={row.rowNumber}
                      className={
                        row.status === 'error'
                          ? 'bg-rose-50/50'
                          : row.status === 'valid_duplicate'
                            ? 'bg-amber-50/40'
                            : 'hover:bg-slate-50/70'
                      }
                    >
                      <td className="py-2.5 px-3 font-mono text-slate-400">#{row.rowNumber}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {row.status === 'valid_new' && (
                          <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-emerald-100 text-emerald-800">
                            SIAP INSERT
                          </span>
                        )}
                        {row.status === 'valid_duplicate' && (
                          <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-amber-100 text-amber-800">
                            {duplicateMode === 'update' ? 'SIAP UPDATE' : 'DUPLIKAT (SKIP)'}
                          </span>
                        )}
                        {row.status === 'error' && (
                          <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-rose-100 text-rose-800">
                            ERROR
                          </span>
                        )}
                      </td>
                      {validation.headers.map((col) => (
                        <td key={col} className="py-2.5 px-3 font-mono whitespace-nowrap max-w-[200px] truncate">
                          {row.raw[col] || <span className="text-slate-300">—</span>}
                        </td>
                      ))}
                      <td className="py-2.5 px-3 text-[11px]">
                        {row.errors.length > 0 ? (
                          <span className="text-rose-700 font-medium">{row.errors.join('; ')}</span>
                        ) : row.status === 'valid_duplicate' ? (
                          <span className="text-amber-800">
                            {duplicateMode === 'update'
                              ? 'Akan memperbarui data lama di Supabase'
                              : 'Sudah ada di database, akan dilewati'}
                          </span>
                        ) : (
                          <span className="text-emerald-700">Valid & relasi cocok</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {validation.rows.length > MAX_PREVIEW_ROWS && (
            <p className="text-[11px] text-slate-500 text-right">
              Menampilkan {MAX_PREVIEW_ROWS} baris pertama di pratinjau. Seluruh baris valid tetap ikut diinjeksi saat tombol ditekan.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
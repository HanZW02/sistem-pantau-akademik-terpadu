import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Upload,
} from "lucide-react";
import type { Mahasiswa, Nilai } from "../../types/sipadu";
import {
  SearchableSelect,
  type SearchableOption,
} from "../common/SearchableSelect";

interface AcademicSummaryTabProps {
  mahasiswaList: Mahasiswa[];
  nilaiList: Nilai[];
  onImportCsv?: () => void;
}

type SortDirection = "asc" | "desc";
type SummarySortKey = "nama" | "totalMk" | "totalSks" | "ipk" | "avgScore";
type DetailSortKey =
  | "mata_kuliah"
  | "semester"
  | "sks"
  | "nilai_tugas"
  | "nilai_uts"
  | "nilai_uas"
  | "bobot";

interface StudentAcademicSummary {
  mahasiswa: Mahasiswa;
  grades: Nilai[];
  totalMk: number;
  totalSks: number;
  ipk: number;
  avgScore: number;
  passedCount: number;
  semesters: number[];
}

// ---------- Helpers kalkulasi & warna badge ----------

function computeGpaAndSks(grades: Nilai[]): { gpa: number; totalSks: number } {
  if (grades.length === 0) return { gpa: 0, totalSks: 0 };

  let totalSks = 0;
  let weightedSum = 0;
  let bobotSum = 0;

  for (const item of grades) {
    const sks = item.mata_kuliah?.sks ?? 0;
    totalSks += sks;
    weightedSum += item.bobot * sks;
    bobotSum += item.bobot;
  }

  const gpa = totalSks > 0 ? weightedSum / totalSks : bobotSum / grades.length;
  return { gpa, totalSks };
}

function getGradeBadgeClass(grade: string): string {
  const normalized = grade.trim().toUpperCase();
  if (normalized === "A" || normalized === "A-")
    return "bg-emerald-100 text-emerald-800";
  if (normalized === "B+" || normalized === "B" || normalized === "B-") {
    return "bg-blue-100 text-blue-800";
  }
  if (normalized === "C+" || normalized === "C")
    return "bg-amber-100 text-amber-800";
  if (normalized === "D" || normalized === "E")
    return "bg-rose-100 text-rose-800";
  return "bg-slate-100 text-slate-700";
}

function getIpkBadgeClass(ipk: number, hasGrades: boolean): string {
  if (!hasGrades) return "bg-slate-100 text-slate-500";
  if (ipk >= 3.5) return "bg-emerald-100 text-emerald-800";
  if (ipk >= 3.0) return "bg-blue-100 text-blue-800";
  if (ipk >= 2.5) return "bg-amber-100 text-amber-800";
  return "bg-rose-100 text-rose-800";
}

function getIpkSelectTone(
  ipk: number,
  hasGrades: boolean,
): NonNullable<SearchableOption["badge"]>["tone"] {
  if (!hasGrades) return "slate";
  if (ipk >= 3.5) return "emerald";
  if (ipk >= 2.75) return "slate";
  if (ipk >= 2.25) return "amber";
  return "rose";
}

// ---------- Komponen kecil header sortable ----------

interface SortHeaderProps {
  label: string;
  active: boolean;
  direction: SortDirection;
  align?: "left" | "center";
  onClick: () => void;
}

const SortHeader: React.FC<SortHeaderProps> = ({
  label,
  active,
  direction,
  align = "left",
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex items-center gap-1 uppercase font-semibold transition-colors cursor-pointer select-none ${
      align === "center" ? "justify-center mx-auto" : "justify-start"
    } ${active ? "text-purple-700" : "text-slate-600 hover:text-slate-900"}`}
  >
    <span>{label}</span>
    {active ? (
      direction === "asc" ? (
        <ArrowUp className="w-3 h-3 text-purple-600" />
      ) : (
        <ArrowDown className="w-3 h-3 text-purple-600" />
      )
    ) : (
      <ArrowUpDown className="w-3 h-3 text-slate-400" />
    )}
  </button>
);

// ---------- Komponen Utama ----------

export const AcademicSummaryTab: React.FC<AcademicSummaryTabProps> = ({
  mahasiswaList,
  nilaiList,
  onImportCsv,
}) => {
  const [selectedMhsId, setSelectedMhsId] = useState<number | null>(null);
  const [expandedMhsId, setExpandedMhsId] = useState<number | null>(null);

  // Sorting Level 1 (per mahasiswa)
  const [summarySort, setSummarySort] = useState<{
    key: SummarySortKey;
    dir: SortDirection;
  }>({
    key: "nama",
    dir: "asc",
  });

  // Sorting & filter semester Level 2 (rincian mata kuliah)
  const [semesterFilter, setSemesterFilter] = useState<number | "all">("all");
  const [detailSort, setDetailSort] = useState<{
    key: DetailSortKey;
    dir: SortDirection;
  }>({
    key: "semester",
    dir: "asc",
  });

  // Agregasi 1 baris per mahasiswa
  const summaries: StudentAcademicSummary[] = useMemo(() => {
    const gradesByMhs = new Map<number, Nilai[]>();
    for (const item of nilaiList) {
      const bucket = gradesByMhs.get(item.mahasiswa_id);
      if (bucket) {
        bucket.push(item);
      } else {
        gradesByMhs.set(item.mahasiswa_id, [item]);
      }
    }

    return mahasiswaList.map((mhs) => {
      const grades = gradesByMhs.get(mhs.id) ?? [];
      const { gpa, totalSks } = computeGpaAndSks(grades);
      const avgScore =
        grades.length > 0
          ? grades.reduce((acc, g) => {
              const score =
                typeof g.nilai_angka === "number" &&
                !Number.isNaN(g.nilai_angka)
                  ? g.nilai_angka
                  : Number(g.nilai_tugas ?? 0) * 0.3 +
                    Number(g.nilai_uts ?? 0) * 0.3 +
                    Number(g.nilai_uas ?? 0) * 0.4;
              return acc + score;
            }, 0) / grades.length
          : 0;
      const passedCount = grades.filter((g) => g.status_lulus).length;
      const semesters = Array.from(new Set(grades.map((g) => g.semester))).sort(
        (a, b) => a - b,
      );

      return {
        mahasiswa: mhs,
        grades,
        totalMk: grades.length,
        totalSks,
        ipk: gpa,
        avgScore,
        passedCount,
        semesters,
      };
    });
  }, [mahasiswaList, nilaiList]);

  // Opsi untuk SearchableSelect
  const mahasiswaOptions: SearchableOption[] = useMemo(
    () =>
      summaries.map((s) => ({
        value: s.mahasiswa.id,
        label: s.mahasiswa.nama,
        sublabel: `NIM: ${s.mahasiswa.nim} • ${s.totalMk} MK • ${s.totalSks} SKS`,
        searchText: `${s.mahasiswa.nim} ${s.mahasiswa.nama} ${s.mahasiswa.angkatan}`,
        badge: {
          text: s.totalMk > 0 ? `IPK ${s.ipk.toFixed(2)}` : "Belum Ada Nilai",
          tone: getIpkSelectTone(s.ipk, s.totalMk > 0),
        },
      })),
    [summaries],
  );

  // Filter & sort tabel ringkasan mahasiswa
  const visibleSummaries = useMemo(() => {
    const base =
      selectedMhsId !== null
        ? summaries.filter((s) => s.mahasiswa.id === selectedMhsId)
        : summaries;

    const sorted = [...base].sort((a, b) => {
      let cmp = 0;
      switch (summarySort.key) {
        case "nama":
          cmp = a.mahasiswa.nama.localeCompare(b.mahasiswa.nama, "id");
          break;
        case "totalMk":
          cmp = a.totalMk - b.totalMk;
          break;
        case "totalSks":
          cmp = a.totalSks - b.totalSks;
          break;
        case "ipk":
          cmp = a.ipk - b.ipk;
          break;
        case "avgScore":
          cmp = a.avgScore - b.avgScore;
          break;
      }
      return summarySort.dir === "asc" ? cmp : -cmp;
    });

    return sorted;
  }, [summaries, selectedMhsId, summarySort]);

  const toggleSummarySort = (key: SummarySortKey) => {
    setSummarySort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "nama" ? "asc" : "desc" },
    );
  };

  const toggleDetailSort = (key: DetailSortKey) => {
    setDetailSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : {
            key,
            dir: key === "mata_kuliah" || key === "semester" ? "asc" : "desc",
          },
    );
  };

  const handleSelectMahasiswa = (val: number | string | null) => {
    const id = val === null ? null : Number(val);
    setSelectedMhsId(id);
    setExpandedMhsId(id);
    setSemesterFilter("all");
  };

  const handleToggleExpand = (mhsId: number) => {
    setExpandedMhsId((prev) => {
      if (prev === mhsId) return null;
      setSemesterFilter("all");
      return mhsId;
    });
  };

  const getFilteredAndSortedGrades = (grades: Nilai[]): Nilai[] => {
    const filtered =
      semesterFilter === "all"
        ? grades
        : grades.filter((g) => g.semester === semesterFilter);

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (detailSort.key) {
        case "mata_kuliah":
          cmp = (a.mata_kuliah?.nama_mk ?? "").localeCompare(
            b.mata_kuliah?.nama_mk ?? "",
            "id",
          );
          break;
        case "semester":
          cmp = a.semester - b.semester;
          break;
        case "sks":
          cmp = (a.mata_kuliah?.sks ?? 0) - (b.mata_kuliah?.sks ?? 0);
          break;
        case "nilai_tugas":
          cmp = a.nilai_tugas - b.nilai_tugas;
          break;
        case "nilai_uts":
          cmp = a.nilai_uts - b.nilai_uts;
          break;
        case "nilai_uas":
          cmp = a.nilai_uas - b.nilai_uas;
          break;
        case "bobot":
          cmp = a.bobot - b.bobot;
          break;
      }
      return detailSort.dir === "asc" ? cmp : -cmp;
    });
  };

  return (
    <div className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-purple-600" />
            <h3 className="text-base font-bold text-slate-900">
              Ringkasan Data Nilai Akademik
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Klik baris mahasiswa untuk membuka rincian nilai per mata kuliah,
            atau pilih langsung melalui pencarian.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1 rounded-full">
            {mahasiswaList.length} Mahasiswa
          </span>
          <span className="text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200 px-3 py-1 rounded-full">
            Total {nilaiList.length} Nilai
          </span>
          {onImportCsv && (
            <button
              type="button"
              onClick={onImportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors cursor-pointer"
            >
              <Upload className="w-3 h-3" />
              Import Nilai CSV
            </button>
          )}
        </div>
      </div>

      {/* Searchable Select Mahasiswa + Tombol Reset */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="flex-1 max-w-md">
          <SearchableSelect
            options={mahasiswaOptions}
            value={selectedMhsId}
            onChange={handleSelectMahasiswa}
            placeholder="Cari & langsung buka ringkasan mahasiswa..."
            searchPlaceholder="Ketik nama atau NIM mahasiswa..."
            emptyMessage="Mahasiswa tidak ditemukan."
          />
        </div>

        {selectedMhsId !== null && (
          <button
            type="button"
            onClick={() => handleSelectMahasiswa(null)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Tampilkan Semua
          </button>
        )}
      </div>

      {/* Level 1 Table: 1 Baris = 1 Mahasiswa */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="py-3 pl-4 pr-2 w-8" aria-label="Expand" />
              <th className="py-3 px-3">
                <SortHeader
                  label="Mahasiswa"
                  active={summarySort.key === "nama"}
                  direction={summarySort.dir}
                  onClick={() => toggleSummarySort("nama")}
                />
              </th>
              <th className="py-3 px-3 text-center">
                <SortHeader
                  label="Jumlah MK"
                  align="center"
                  active={summarySort.key === "totalMk"}
                  direction={summarySort.dir}
                  onClick={() => toggleSummarySort("totalMk")}
                />
              </th>
              <th className="py-3 px-3 text-center">
                <SortHeader
                  label="Total SKS"
                  align="center"
                  active={summarySort.key === "totalSks"}
                  direction={summarySort.dir}
                  onClick={() => toggleSummarySort("totalSks")}
                />
              </th>
              <th className="py-3 px-3 text-center">
                <SortHeader
                  label="Rata-rata"
                  align="center"
                  active={summarySort.key === "avgScore"}
                  direction={summarySort.dir}
                  onClick={() => toggleSummarySort("avgScore")}
                />
              </th>
              <th className="py-3 px-3 text-center">
                <SortHeader
                  label="IPK"
                  align="center"
                  active={summarySort.key === "ipk"}
                  direction={summarySort.dir}
                  onClick={() => toggleSummarySort("ipk")}
                />
              </th>
              <th className="py-3 px-4 text-center uppercase font-semibold text-slate-600">
                Kelulusan MK
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-slate-700">
            {visibleSummaries.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  Belum ada data mahasiswa yang tersimpan.
                </td>
              </tr>
            ) : (
              visibleSummaries.map((row) => {
                const isExpanded = expandedMhsId === row.mahasiswa.id;
                const detailGrades = isExpanded
                  ? getFilteredAndSortedGrades(row.grades)
                  : [];
                const activePeriodStats = isExpanded
                  ? computeGpaAndSks(detailGrades)
                  : null;

                return (
                  <React.Fragment key={row.mahasiswa.id}>
                    {/* Baris Ringkasan Mahasiswa */}
                    <tr
                      onClick={() => handleToggleExpand(row.mahasiswa.id)}
                      className={`transition-colors cursor-pointer ${
                        isExpanded ? "bg-purple-50/60" : "hover:bg-slate-50/80"
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2 text-slate-400">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-purple-600" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">
                          {row.mahasiswa.nama}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          NIM: {row.mahasiswa.nim} • Angkatan{" "}
                          {row.mahasiswa.angkatan}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-semibold text-slate-800">
                        {row.totalMk} MK
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-semibold text-slate-800">
                        {row.totalSks} SKS
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-slate-700">
                        {row.totalMk > 0 ? row.avgScore.toFixed(1) : "—"}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-block font-mono font-bold px-2.5 py-0.5 rounded-full text-[11px] ${getIpkBadgeClass(
                            row.ipk,
                            row.totalMk > 0,
                          )}`}
                        >
                          {row.totalMk > 0 ? row.ipk.toFixed(2) : "—"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {row.totalMk === 0 ? (
                          <span className="text-slate-400">
                            Belum ada nilai
                          </span>
                        ) : (
                          <span className="font-semibold text-slate-700">
                            {row.passedCount} / {row.totalMk} Lulus
                          </span>
                        )}
                      </td>
                    </tr>

                    {/* Level 2: Panel Expandable Rincian Mata Kuliah */}
                    {isExpanded && (
                      <tr className="bg-slate-50/70">
                        <td colSpan={7} className="p-4">
                          <div className="bg-white border border-purple-200/70 rounded-xl p-4 space-y-4 shadow-xs">
                            {/* Bar Kontrol Semester + Indikator IPS/IPK */}
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-semibold text-slate-500 mr-1">
                                  Semester:
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSemesterFilter("all")}
                                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                                    semesterFilter === "all"
                                      ? "bg-purple-600 text-white"
                                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                  }`}
                                >
                                  Semua ({row.grades.length})
                                </button>
                                {row.semesters.map((sem) => (
                                  <button
                                    key={sem}
                                    type="button"
                                    onClick={() => setSemesterFilter(sem)}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                                      semesterFilter === sem
                                        ? "bg-purple-600 text-white"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                    }`}
                                  >
                                    Sem {sem}
                                  </button>
                                ))}
                              </div>

                              {activePeriodStats && detailGrades.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                  <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-800 border border-purple-200 font-semibold">
                                    {semesterFilter === "all"
                                      ? "IPK Kumulatif"
                                      : `IPS Sem ${semesterFilter}`}
                                    :{" "}
                                    <span className="font-mono font-bold">
                                      {activePeriodStats.gpa.toFixed(2)}
                                    </span>
                                  </span>
                                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                                    SKS:{" "}
                                    <span className="font-mono font-bold">
                                      {activePeriodStats.totalSks}
                                    </span>
                                  </span>
                                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                                    MK:{" "}
                                    <span className="font-mono font-bold">
                                      {detailGrades.length}
                                    </span>
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Tabel Rincian Nilai (Sortable per Indikator) */}
                            {detailGrades.length === 0 ? (
                              <p className="text-center text-xs text-slate-400 py-5">
                                Belum ada nilai tercatat untuk filter ini.
                              </p>
                            ) : (
                              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                                <table className="w-full text-left text-xs">
                                  <thead className="bg-slate-50 border-b border-slate-200">
                                    <tr>
                                      <th className="py-2.5 px-3">
                                        <SortHeader
                                          label="Mata Kuliah"
                                          active={
                                            detailSort.key === "mata_kuliah"
                                          }
                                          direction={detailSort.dir}
                                          onClick={() =>
                                            toggleDetailSort("mata_kuliah")
                                          }
                                        />
                                      </th>
                                      <th className="py-2.5 px-3 text-center">
                                        <SortHeader
                                          label="Sem"
                                          align="center"
                                          active={detailSort.key === "semester"}
                                          direction={detailSort.dir}
                                          onClick={() =>
                                            toggleDetailSort("semester")
                                          }
                                        />
                                      </th>
                                      <th className="py-2.5 px-3 text-center">
                                        <SortHeader
                                          label="SKS"
                                          align="center"
                                          active={detailSort.key === "sks"}
                                          direction={detailSort.dir}
                                          onClick={() =>
                                            toggleDetailSort("sks")
                                          }
                                        />
                                      </th>
                                      <th className="py-2.5 px-3 text-center">
                                        <SortHeader
                                          label="Tugas"
                                          align="center"
                                          active={
                                            detailSort.key === "nilai_tugas"
                                          }
                                          direction={detailSort.dir}
                                          onClick={() =>
                                            toggleDetailSort("nilai_tugas")
                                          }
                                        />
                                      </th>
                                      <th className="py-2.5 px-3 text-center">
                                        <SortHeader
                                          label="UTS"
                                          align="center"
                                          active={
                                            detailSort.key === "nilai_uts"
                                          }
                                          direction={detailSort.dir}
                                          onClick={() =>
                                            toggleDetailSort("nilai_uts")
                                          }
                                        />
                                      </th>
                                      <th className="py-2.5 px-3 text-center">
                                        <SortHeader
                                          label="UAS"
                                          align="center"
                                          active={
                                            detailSort.key === "nilai_uas"
                                          }
                                          direction={detailSort.dir}
                                          onClick={() =>
                                            toggleDetailSort("nilai_uas")
                                          }
                                        />
                                      </th>
                                      <th className="py-2.5 px-3 text-center">
                                        <SortHeader
                                          label="Nilai / Bobot"
                                          align="center"
                                          active={detailSort.key === "bobot"}
                                          direction={detailSort.dir}
                                          onClick={() =>
                                            toggleDetailSort("bobot")
                                          }
                                        />
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 text-slate-700">
                                    {detailGrades.map((item) => (
                                      <tr
                                        key={item.id}
                                        className="hover:bg-slate-50/70"
                                      >
                                        <td className="py-2.5 px-3">
                                          <div className="font-semibold text-slate-900">
                                            {item.mata_kuliah?.nama_mk ??
                                              `MK #${item.mata_kuliah_id}`}
                                          </div>
                                          {item.mata_kuliah?.kode_mk && (
                                            <div className="text-[11px] font-mono text-slate-400">
                                              {item.mata_kuliah.kode_mk}
                                            </div>
                                          )}
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-medium text-slate-600">
                                          Sem {item.semester}
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-mono text-slate-700">
                                          {item.mata_kuliah?.sks ?? "—"}
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-mono text-slate-600">
                                          {item.nilai_tugas}
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-mono text-slate-600">
                                          {item.nilai_uts}
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-mono text-slate-600">
                                          {item.nilai_uas}
                                        </td>
                                        <td className="py-2.5 px-3 text-center">
                                          <div className="inline-flex items-center gap-1.5">
                                            <span
                                              className={`font-bold px-2 py-0.5 rounded-md ${getGradeBadgeClass(
                                                item.nilai_akhir,
                                              )}`}
                                            >
                                              {item.nilai_akhir}
                                            </span>
                                            <span className="font-mono text-slate-500">
                                              ({item.bobot.toFixed(2)})
                                            </span>
                                          </div>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

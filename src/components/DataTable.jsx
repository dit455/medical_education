import { useState, useMemo, useRef, useEffect } from "react";
import { Plus, Search, Filter, ChevronLeft, ChevronRight, FileText, Pencil, ToggleLeft, CircleCheck, BadgeCheck, Trash2, Download } from "lucide-react";
import { FIELD_LABELS, STATUS_OPTIONS } from "../data.js";
import { emptyRowFromFields, humanizeKey, canVerify, canApprove, formatDate, isDateField } from "../utils.js";
import StatusBadge from "./StatusBadge.jsx";
import StatusToggle from "./StatusToggle.jsx";
import IconButton from "./IconButton.jsx";
import RecordModal from "./RecordModal.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import ExportMenu from "./ExportMenu.jsx";

// Generic searchable / filterable / paginated table used everywhere in the app.
// Opens RecordModal for add/edit/view, and renders per-row action buttons
// (View/Edit/Active-Inactive toggle/Verify/Approve/Delete) gated by role checks.
export default function DataTable({
  title,
  rows,
  columns,
  fields = [],
  selectedId,
  disabled = false,
  disabledHint = "",
  wide = false,
  emptyHint = "No records found",
  emptyActionLabel = "",
  statusFilterOptions = STATUS_OPTIONS,
  onEmptyAction,
  addLabel = "Add",
  secondaryAddLabel = "",
  onSecondaryAdd,
  toolbarActionLabel = "",
  onToolbarAction,
  hideHeaderAdd = false,
  onSelect,
  onView,
  onSave,
  onDelete,
  showDeleteColumn = false,
  hideSemesterFilter = false,
  deleteTitle = "Delete this record?",
  deleteMessage = "This action cannot be undone.",
  onToggle,
  onWorkflow,
  role,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [durationFilter, setDurationFilter] = useState("All");
  const [yearFilter, setYearFilter] = useState("All");
  const [semesterFilter, setSemesterFilter] = useState("All");
  const [regionFilter, setRegionFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [page, setPage] = useState(1);
  const [modalState, setModalState] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const prevRowCount = useRef(rows.length);
  const didInitialLoad = useRef(false);

  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        const matchesSearch = Object.values(row)
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase());
        const matchesStatus = statusFilter === "All" || row.status === statusFilter;
        const matchesDuration =
          durationFilter === "All" || String(row.duration ?? "") === durationFilter;
        const matchesYear =
          yearFilter === "All" || String(row.year ?? "") === yearFilter;
        const matchesSemester =
          semesterFilter === "All" || String(row.semester ?? "") === semesterFilter;
        const matchesRegion =
          regionFilter === "All" || String(row.region ?? "").trim() === regionFilter;
        const matchesCategory =
          categoryFilter === "All" || String(row.category ?? "").trim() === categoryFilter;
        return (
          matchesSearch && matchesStatus && matchesDuration && matchesYear &&
          matchesSemester && matchesRegion && matchesCategory
        );
      }),
    [rows, search, statusFilter, durationFilter, yearFilter, semesterFilter, regionFilter, categoryFilter],
  );

  const durationOptions = useMemo(
    () =>
      [...new Set(rows.map((r) => String(r.duration ?? "").trim()).filter(Boolean))].sort(
        (a, b) => a.localeCompare(b, undefined, { numeric: true }),
      ),
    [rows],
  );

  const uniqueSorted = (key) =>
    [...new Set(rows.map((r) => String(r[key] ?? "").trim()).filter(Boolean))].sort(
      (a, b) => a.localeCompare(b, undefined, { numeric: true }),
    );
  const yearOptions = useMemo(() => uniqueSorted("year"), [rows]);
  const semesterOptions = useMemo(() => uniqueSorted("semester"), [rows]);
  const regionOptions = useMemo(() => uniqueSorted("region"), [rows]);
  const categoryOptions = useMemo(() => uniqueSorted("category"), [rows]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );
  const rangeStart = filteredRows.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const rangeEnd = Math.min(currentPage * rowsPerPage, filteredRows.length);
  const canAdd = !!(onSave && fields.length);

  // Reset to the first page whenever a different table/view is shown.
  useEffect(() => {
    setPage(1);
    prevRowCount.current = rows.length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title]);

    useEffect(() => {
    // Ignore the first population of rows (0 -> N on load); only jump to the
    // last page when a record is actually added after the table is showing.
    if (didInitialLoad.current && rows.length > prevRowCount.current) {
      setPage(Math.max(1, Math.ceil(rows.length / rowsPerPage)));
    }
    if (rows.length > 0) didInitialLoad.current = true;
    prevRowCount.current = rows.length;
  }, [rows.length, rowsPerPage]);

  function handleSave(row) {
    const isNew = !row.id;
    onSave(row);
    setModalState(null);
    if (isNew) setPage(Math.max(1, Math.ceil((rows.length + 1) / rowsPerPage)));
  }

  function handleSearchChange(value) {
    setSearch(value);
    setPage(1);
  }

  function handleStatusFilterChange(value) {
    setStatusFilter(value);
    setPage(1);
  }

  function handleRowsPerPageChange(value) {
    setRowsPerPage(value);
    setPage(1);
  }

  function handleConfirmDelete() {
    onDelete(deleteCandidate);
    setDeleteCandidate(null);
  }

  function handleExport() {
    const headers = columns.map((column) => FIELD_LABELS[column] || humanizeKey(column));
    const escapeCsv = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [
      headers.map(escapeCsv).join(","),
        ...filteredRows.map((row) =>
        columns.map((column) => escapeCsv(isDateField(column) ? formatDate(row[column]) : row[column])).join(","),
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "ems-records"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className={wide ? "data-table-card wide" : "data-table-card"}>
      <div className="data-table-heading">
        <div>
          <h3>{title}</h3>
          {disabled && disabledHint && <span>{disabledHint}</span>}
        </div>
        {!hideHeaderAdd && (
          <div className="data-table-heading-actions">
            {secondaryAddLabel && onSecondaryAdd && (
              <button
                className="secondary-btn compact-btn"
                disabled={disabled}
                onClick={onSecondaryAdd}
              >
                <Plus size={24} />
                {secondaryAddLabel}
              </button>
            )}
            {canAdd && (
              <button
                className="primary-btn compact-btn"
                disabled={disabled}
                onClick={() => setModalState({ mode: "add", row: emptyRowFromFields(fields) })}
              >
                <Plus size={24} />
                {addLabel}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="table-toolbar">
        <label className="search-box small">
          <Search size={24} />
          <input
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search"
            disabled={disabled}
          />
        </label>
        <div className="table-toolbar-controls">
          <label className="select-box small">
            <Filter size={24} />
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              disabled={disabled}
            >
              <option>All</option>
              {statusFilterOptions.map((option) => (
                <option key={option}>{option}</option>
              ))}
          </select>
          </label>

          {regionOptions.length > 0 && (
            <label className="select-box small">
              <select
                value={regionFilter}
                onChange={(e) => {
                  setRegionFilter(e.target.value);
                  setPage(1);
                }}
                disabled={disabled}
                aria-label="Filter by region"
              >
                <option value="All">All Regions</option>
                {regionOptions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          )}
          {categoryOptions.length > 0 && (
            <label className="select-box small">
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                disabled={disabled}
                aria-label="Filter by category"
              >
                <option value="All">All Categories</option>
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          )}

          {yearOptions.length > 0 && (
            <label className="select-box small">
              <select
                value={yearFilter}
                onChange={(e) => {
                  setYearFilter(e.target.value);
                  setPage(1);
                }}
                disabled={disabled}
                aria-label="Filter by year"
              >
                <option value="All">All Years</option>
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          )}
          {!hideSemesterFilter && semesterOptions.length > 0 && (
            <label className="select-box small">
              <select
                value={semesterFilter}
                onChange={(e) => {
                  setSemesterFilter(e.target.value);
                  setPage(1);
                }}
                disabled={disabled}
                aria-label="Filter by semester"
              >
                <option value="All">All Semesters</option>
                {semesterOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          )}
          {durationOptions.length > 0 && (
            <label className="select-box small">
              <select
                value={durationFilter}
                onChange={(e) => {
                  setDurationFilter(e.target.value);
                  setPage(1);
                }}
                disabled={disabled}
                aria-label="Filter by duration"
              >
                <option value="All">All Durations</option>
                {durationOptions.map((d) => (
                  <option key={d} value={d}>
                    Duration: {d}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="select-box small rows-select">
            Rows
            <select
              value={rowsPerPage}
              onChange={(e) => handleRowsPerPageChange(Number(e.target.value))}
              disabled={disabled}
            >
              {[5, 10, 20].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
            {toolbarActionLabel && onToolbarAction && (
              <button
                className="primary-btn compact-btn"
                disabled={disabled}
                onClick={onToolbarAction}
              >
                <Plus size={24} />
                {toolbarActionLabel}
              </button>
            )}
            <ExportMenu
            disabled={disabled}
            getData={() => ({
              title: title || "Records",
              headers: columns.map((column) => FIELD_LABELS[column] || humanizeKey(column)),
                rows: filteredRows.map((row) =>
                columns.map((column) => (isDateField(column) ? formatDate(row[column]) : row[column])),
              ),
            })}
          />
        </div>
      </div>
      <div className="table-wrap data-table-scroll">
        <table>
          <thead>
            <tr>
              <th>S.No</th>
              {columns.map((column) => (
                <th key={column}>{FIELD_LABELS[column] || humanizeKey(column)}</th>
              ))}
              {showDeleteColumn && onDelete && <th>Actions</th>}
              {/* <th>Actions</th> */}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 2 + (showDeleteColumn && onDelete ? 1 : 0)} className="empty-state">
                  <div className="table-empty">
                    <span>{disabled && disabledHint ? disabledHint : emptyHint}</span>
                      {/* {!disabled && emptyActionLabel && (
                      <button
                        className="secondary-btn compact-action"
                        onClick={
                          onEmptyAction ||
                          (() => canAdd && setModalState({ mode: "add", row: emptyRowFromFields(fields) }))
                        }
                      >
                        <Plus size={24} />
                        {emptyActionLabel}
                      </button>
                    )} */}
                  </div>
                </td>
              </tr>
            ) : (
              pageRows.map((row, index) => (
                <tr
                  key={row.id}
                  className={`${row.id === selectedId ? "selected-row" : ""} ${onSelect ? "clickable-row" : ""}`}
                  onClick={() => onSelect && onSelect(row)}
                >
                  <td data-label="S.No">{(currentPage - 1) * rowsPerPage + index + 1}</td>
                  {columns.map((column) => (
                        <td key={column} data-label={FIELD_LABELS[column] || humanizeKey(column)} className={typeof row[column] === "number" ? "num" : undefined}>
                        {column === "status" ? (
                        onToggle ? (
                          <StatusToggle status={row[column]} onToggle={() => onToggle(row)} />
                        ) : (
                          <StatusBadge status={row[column]} />
                        )
                      ) : isDateField(column) ? (
                        formatDate(row[column])
                      ) : (column === "name" || column === "subject") && typeof row[column] === "string" ? (
                        row[column].toUpperCase()
                      ) : (
                        row[column]
                      )}
                    </td>
                  ))}
                  {showDeleteColumn && onDelete && (
                    <td data-label="Actions" onClick={(e) => e.stopPropagation()}>
                      <div className="action-group">
                        <IconButton
                          label="Delete"
                          onClick={() => setDeleteCandidate(row)}
                          icon={Trash2}
                          tone="danger"
                        />
                      </div>
                    </td>
                  )}
                   {/* <td data-label="Actions" onClick={(e) => e.stopPropagation()}>
                    <div className="action-group">
                      {fields.length > 0 && (
                        <IconButton
                          label={canAdd ? "View / Edit" : "View"}
                          onClick={() =>
                            onView
                              ? onView(row)
                              : setModalState({ mode: canAdd ? "edit" : "view", row })
                          }
                          icon={FileText}
                        />
                      )}
                      {onToggle && (
                        <IconButton
                          label={row.status === "Inactive" ? "Activate" : "Active / Inactive"}
                          onClick={() => onToggle(row)}
                          icon={ToggleLeft}
                        />
                      )}
                      {onWorkflow && canVerify(role) && (
                        <IconButton
                          label="Verify"
                          onClick={() => onWorkflow(row, "verify")}
                          icon={CircleCheck}
                        />
                      )}
                      {onWorkflow && canApprove(role) && (
                        <IconButton
                          label="Approve"
                          onClick={() => onWorkflow(row, "approve")}
                          icon={BadgeCheck}
                        />
                      )}
                      {onDelete && (
                        <IconButton
                          label="Delete"
                          onClick={() => setDeleteCandidate(row)}
                          icon={Trash2}
                          tone="danger"
                        />
                      )}
                      </div>
                  </td> */}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="pagination">
        <span>
          {rangeStart}-{rangeEnd} of {filteredRows.length}
        </span>
        <div>
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            aria-label={`${title} previous page`}
          >
            <ChevronLeft size={24} />
          </button>
          <strong>
            {currentPage} / {totalPages}
          </strong>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            aria-label={`${title} next page`}
          >
            <ChevronRight size={24} />
          </button>
        </div>
      </div>
      {modalState && (
        <RecordModal
          mode={modalState.mode}
          row={modalState.row}
          fields={fields}
          title={title}
          onClose={() => setModalState(null)}
          onSave={handleSave}
        />
      )}
      {deleteCandidate && (
        <ConfirmDialog
          title={deleteTitle}
          message={deleteMessage}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteCandidate(null)}
        />
      )}
    </section>
  );
}

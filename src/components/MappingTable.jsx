import React, { useEffect, useMemo, useRef, useState } from "react";

export default function MappingTable({ mappings = [], setMappings }) {

  const fileInputRef = useRef(null);
  const [importStatus, setImportStatus] = useState(null); // { type: 'success'|'error', message: string }

  const [columnWidths, setColumnWidths] = useState({
    sourceColumn: 200,
    targetColumn: 200,
    transformation: 400
  });

  const startResize = (e, column) => {

    const startX = e.clientX;
    const startWidth = columnWidths[column];

    const onMouseMove = (event) => {

      const newWidth = startWidth + (event.clientX - startX);

      setColumnWidths(prev => ({
        ...prev,
        [column]: newWidth
      }));
    };

    const onMouseUp = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  // keep local UI edits in sync with parent state
  useEffect(() => {
    if (!setMappings) return;
    // no-op; this hook exists mainly to document that setMappings is expected
  }, [setMappings]);

  const csvHeaders = useMemo(() => ["rowId", "sourceColumn", "targetColumn", "transformation"], []);

  const escapeCsvCell = (value) => {
    const s = value === null || value === undefined ? "" : String(value);
    // quote if contains comma, quote, or newline
    if (/[\n\r,"]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const toCsv = (rows) => {
    const headerLine = csvHeaders.join(",");
    // De-duplicate only for CSV export (do not mutate UI state).
    // Use a stable signature to avoid exporting identical lines multiple times.
    const seen = new Set();
    const lines = [];
    for (let idx = 0; idx < rows.length; idx++) {
      const r = rows[idx];
      const rowWithId = { ...r, rowId: r?.rowId ?? idx };
      const sig = `${rowWithId.sourceColumn ?? ""}||${rowWithId.targetColumn ?? ""}||${rowWithId.transformation ?? ""}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      lines.push(csvHeaders.map((h) => escapeCsvCell(rowWithId?.[h] ?? "")).join(","));
    }
    return [headerLine, ...lines].join("\r\n");
  };

  const detectDelimiter = (headerLine) => {
    const commas = (headerLine.match(/,/g) || []).length;
    const semis = (headerLine.match(/;/g) || []).length;
    const tabs = (headerLine.match(/\t/g) || []).length;
    if (semis > commas && semis >= tabs) return ";";
    if (tabs > commas && tabs > semis) return "\t";
    return ",";
  };

  // Minimal CSV parser (handles quotes + delimiter + newlines inside quotes)
  const parseCsv = (text) => {
    const firstLine = (text || "").split(/\r?\n/)[0] || "";
    const delimiter = detectDelimiter(firstLine);

    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++; // skip escaped quote
          continue;
        }
        if (ch === '"') {
          inQuotes = false;
          continue;
        }
        cell += ch;
        continue;
      }

      if (ch === '"') {
        inQuotes = true;
        continue;
      }

      if (ch === delimiter) {
        row.push(cell);
        cell = "";
        continue;
      }

      if (ch === "\n") {
        row.push(cell.replace(/\r$/, ""));
        cell = "";
        // ignore fully empty trailing rows
        const isEmptyRow = row.every((c) => !c || !c.trim());
        if (!isEmptyRow) rows.push(row);
        row = [];
        continue;
      }

      cell += ch;
    }

    // last cell/row
    if (cell.length > 0 || row.length > 0) {
      row.push(cell);
      const isEmptyRow = row.every((c) => !c || !c.trim());
      if (!isEmptyRow) rows.push(row);
    }
    return rows;
  };

  const downloadCsv = () => {
    if (!mappings || mappings.length === 0) {
      alert("No mappings to download");
      return;
    }
    const csv = toCsv(mappings);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `column-mappings-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const onUploadClick = () => {
    setImportStatus(null);
    fileInputRef.current?.click();
  };

  const applyCsvUpdate = (csvObjects) => {
    if (!setMappings) return;

    const normalizeKey = (v) => {
      if (v === null || v === undefined) return "";
      return String(v)
        .trim()
        // remove surrounding quotes/spaces that Excel sometimes adds
        .replace(/^"+|"+$/g, "")
        // normalize internal whitespace
        .replace(/\s+/g, " ")
        .toUpperCase();
    };

    const byRowId = new Map();
    const bySource = new Map();
    const byTarget = new Map();
    for (const obj of csvObjects) {
      const ridRaw = obj.rowId;
      const rid = ridRaw === null || ridRaw === undefined || String(ridRaw).trim() === "" ? null : String(ridRaw).trim();
      if (rid) {
        byRowId.set(rid, obj);
      }

      const key = normalizeKey(obj.sourceColumn);
      if (key) {
        bySource.set(key, obj);
        continue;
      }

      // fallback: if sourceColumn is blank, try matching by targetColumn
      const targetKey = normalizeKey(obj.targetColumn);
      if (targetKey) {
        byTarget.set(targetKey, obj);
      }
    }

    let updatedCount = 0;
    let missingCount = 0;
    let updatedByTargetCount = 0;

    // IMPORTANT: do NOT auto-clear rows missing from CSV. It's too risky because CSV edits
    // (filters, accidental row deletes, Excel formatting) can remove rows unintentionally.
    // If you want to clear a mapping, set targetColumn/transformation to blank for that row.
    setMappings((prev) =>
      prev.map((m, idx) => {
        const srcKey = normalizeKey(m.sourceColumn);
        const tgtKey = normalizeKey(m.targetColumn);

        const rid = String(m?.rowId ?? idx);

        let incoming;
        incoming = byRowId.get(rid);
        if (!incoming) {
          if (srcKey) {
            incoming = bySource.get(srcKey);
          } else if (tgtKey) {
            incoming = byTarget.get(tgtKey);
            if (incoming) updatedByTargetCount++;
          }
        }
        if (!incoming) {
          missingCount++;
          return m;
        }
        updatedCount++;
        return {
          ...m,
          targetColumn: incoming.targetColumn ?? "",
          transformation: incoming.transformation ?? "",
        };
      })
    );

    if (missingCount > 0 || updatedByTargetCount > 0) {
      setImportStatus({
        type: "success",
        message: `Imported CSV. Updated ${updatedCount} mapping(s) (${updatedByTargetCount} matched by targetColumn fallback). Note: ${missingCount} mapping(s) were not present in the CSV and were left unchanged.`,
      });
    }

    return updatedCount;
  };

  const onFileSelected = async (e) => {
    const file = e.target.files?.[0];
    // allow re-uploading same file
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length === 0) {
        setImportStatus({ type: "error", message: "CSV is empty." });
        return;
      }

      const headers = rows[0].map((h) => (h ?? "").trim());
      // handle UTF-8 BOM in first header (common with Excel)
      if (headers.length > 0) {
        headers[0] = headers[0].replace(/^\uFEFF/, "");
      }
      const headerIndex = new Map(headers.map((h, idx) => [h, idx]));
      // Allow importing CSVs that are missing optional columns (targetColumn / transformation).
      // rowId OR sourceColumn is required.
      if (!headerIndex.has("rowId") && !headerIndex.has("sourceColumn")) {
        setImportStatus({
          type: "error",
          message: `Missing required header: rowId (recommended) or sourceColumn.`,
        });
        return;
      }

      const dataRows = rows.slice(1);
      const objects = dataRows.map((r) => {
        const getCell = (name) => {
          const idx = headerIndex.get(name);
          // If header is missing OR row has fewer columns -> treat as empty
          return (idx === undefined || idx >= r.length) ? "" : (r[idx] ?? "");
        };
        return {
          rowId: getCell("rowId"),
          sourceColumn: getCell("sourceColumn"),
          targetColumn: getCell("targetColumn"),
          transformation: getCell("transformation"),
        };
      });

      const updatedCount = applyCsvUpdate(objects) ?? 0;
      // applyCsvUpdate may already set a richer message (including cleared rows)
      if (!importStatus?.message) {
        setImportStatus({
          type: "success",
          message: `Imported CSV. Updated ${updatedCount} mapping(s) (matched by sourceColumn).`,
        });
      }
    } catch (err) {
      setImportStatus({ type: "error", message: err?.message || "Failed to import CSV" });
    }
  };

  return (
    <div className="tableWrap">

    <div className="actions" style={{ marginBottom: 10, marginTop: 0, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <button className="btnSuccess" onClick={downloadCsv} disabled={!mappings || mappings.length === 0}>
        Download CSV
      </button>
      <button className="btnPrimary" onClick={onUploadClick} disabled={!setMappings}>
        Upload CSV
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept={".csv,text/csv"}
        onChange={onFileSelected}
        style={{ display: "none" }}
      />
      {importStatus?.message ? (
        <span
          className="muted"
          style={{
            fontSize: 12,
            color: importStatus.type === "error" ? "#ffb4b4" : "#b7ffcf",
          }}
        >
          {importStatus.message}
        </span>
      ) : null}
    </div>

    <table className="mappingTable">

      <thead>
        <tr>

          <th style={{ width: columnWidths.sourceColumn }}>
            Source Column(DDS_ALARM_LOG)
            <div
              className="resizer"
              onMouseDown={(e) => startResize(e, "sourceColumn")}
            />
          </th>

          <th style={{ width: columnWidths.targetColumn }}>
            Target Column(NMS_ALARM_LOG)
            <div
              className="resizer"
              onMouseDown={(e) => startResize(e, "targetColumn")}
            />
          </th>

          <th style={{ width: columnWidths.transformation }}>
            Transformation
            <div
              className="resizer"
              onMouseDown={(e) => startResize(e, "transformation")}
            />
          </th>

        </tr>
      </thead>

      <tbody>
        {mappings.length === 0 ? (
          <tr>
            <td colSpan="3">No data</td>
          </tr>
        ) : (
          mappings.map((row, index) => (
            <tr key={index}>

              <td>
                <input
                  type="text"
                  value={row.sourceColumn ?? ""}
                  onChange={(e) => {
                    if (!setMappings) return;
                    const value = e.target.value;
                    setMappings((prev) =>
                      prev.map((m, i) => (i === index ? { ...m, sourceColumn: value } : m))
                    );
                  }}
                  style={{ width: "100%" }}
                />
              </td>

              <td>
                <input
                  type="text"
                  value={row.targetColumn ?? ""}
                  onChange={(e) => {
                    if (!setMappings) return;
                    const value = e.target.value;
                    setMappings((prev) =>
                      prev.map((m, i) => (i === index ? { ...m, targetColumn: value } : m))
                    );
                  }}
                  style={{ width: "100%" }}
                />
              </td>

              <td className="wrapCell">
                <textarea
                  value={row.transformation ?? ""}
                  onChange={(e) => {
                    if (!setMappings) return;
                    const value = e.target.value;
                    setMappings((prev) =>
                      prev.map((m, i) => (i === index ? { ...m, transformation: value } : m))
                    );
                  }}
                  rows={2}
                  style={{ width: "100%", minHeight: 44, resize: "vertical" }}
                />
              </td>

            </tr>
          ))
        )}
      </tbody>

    </table>
    </div>
  );
}
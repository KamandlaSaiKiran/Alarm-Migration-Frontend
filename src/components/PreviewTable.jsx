export default function PreviewTable({ data = [] }) {

if (!Array.isArray(data) || data.length === 0) {
return <p>No preview data available</p>
}

const cols = Object.keys(data[0])

const renderCell = (value) => {
  if (value == null) return ""
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value)
  }
  // Handle objects like Oracle driver/stream/blob representations
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

// basic auto-fit widths based on content length (capped)
const colWidths = cols.reduce((acc, col) => {
  const maxLen = Math.max(
    col.length,
    ...data.slice(0, 50).map(r => String(r?.[col] ?? "").length)
  )
  acc[col] = Math.min(420, Math.max(120, maxLen * 9))
  return acc
}, {})

return (

<div className="tableWrap">
<table className="mappingTable">

<thead>
<tr>
{cols.map(col => (
<th key={col} style={{width: colWidths[col]}}>{col}</th>
))}
</tr>
</thead>

<tbody>
{data.map((row, i) => (
<tr key={i}>
{cols.map(col => (
<td key={col}>{renderCell(row[col])}</td>
))}
</tr>
))}
</tbody>

</table>
</div>

)

}
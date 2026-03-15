import {generateScript, mockRunSql, validateSql} from "../services/api"
import { format } from "sql-formatter"
import { useState } from "react"

// Fast DECODE compaction: avoids heavy regex recursion that can hang on very long nested DECODEs.
// It scans the string and compacts whitespace only inside DECODE(...) blocks.
const compactDecodeFast = (sql) => {
  if (!sql) return sql

  const upper = sql.toUpperCase()
  let out = ""
  let i = 0

  while (i < sql.length) {
    const idx = upper.indexOf("DECODE(", i)
    if (idx === -1) {
      out += sql.slice(i)
      break
    }

    out += sql.slice(i, idx)

    // copy "DECODE(" and then capture until matching ')'
    let j = idx + "DECODE(".length
    let depth = 1
    let chunk = "DECODE("

    while (j < sql.length && depth > 0) {
      const ch = sql[j]
      chunk += ch
      if (ch === "(") depth++
      else if (ch === ")") depth--
      j++
    }

    // compact whitespace inside the captured DECODE chunk
    chunk = chunk
      .replace(/\s+/g, " ")
      .replace(/\s*,\s*/g, ", ")
      .replace(/\(\s*/g, "(")
      .replace(/\s*\)/g, ")")

    out += chunk
    i = j
  }

  return out
}

export default function ScriptPage({dbConfig,sql,mappings,alarmTypes,alarmTypeFilterMode,setGeneratedSql,generatedSql}){

const [mockRunStatus,setMockRunStatus]=useState(null) // { type: 'success'|'error', message: string, details?: string }

const downloadSql = () => {
  if (!generatedSql || !generatedSql.trim()) {
    alert("No generated SQL to download")
    return
  }

  const blob = new Blob([generatedSql], { type: "text/sql;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `migration-script-${new Date().toISOString().slice(0,10)}.sql`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

const generate=async()=>{

setMockRunStatus(null)

const res=await generateScript({
dbConfig,
referenceSql:sql,
mappings,
alarmTypes,
alarmTypeFilterMode
})

// Format for readability (Oracle/PLSQL-ish formatting)
try {
  const pretty = format(res.data, {
    language: "plsql",
    keywordCase: "upper",
    indentStyle: "standard",
    tabWidth: 2,
    expressionWidth: 140,
    logicalOperatorNewline: "before",
    denseOperators: true
  })
  // Formatting a huge SQL can be expensive; defer to next tick to keep UI responsive.
  setTimeout(() => setGeneratedSql(compactDecodeFast(pretty)), 0)
} catch (e) {
  // fallback to raw
  setGeneratedSql(res.data)
}

}

const mockRun = async () => {
  if (!dbConfig) {
    alert("Please test/save DB connection first.")
    return
  }
  if (!generatedSql || !generatedSql.trim()) {
    alert("Please generate SQL first.")
    return
  }

  setMockRunStatus({ type: "success", message: "Running mock run..." })
  try {
    const res = await mockRunSql({
      dbConfig,
      sql: generatedSql
    })

    if (res.data?.success) {
      setMockRunStatus({ type: "success", message: res.data.message || "Mock run successful. No issues found." })
    } else {
      const userMessage = res.data?.userMessage
      const error = res.data?.error
      const errorCode = res.data?.errorCode
      const statement = res.data?.statement

      const msg = userMessage || (errorCode ? `${errorCode}: ${error || "Mock run failed"}` : (error || "Mock run failed"))
      const details = [
        statement ? `Failing statement:\n${statement}` : null,
        error ? `Oracle error:\n${error}` : null
      ].filter(Boolean).join("\n\n")

      setMockRunStatus({ type: "error", message: msg, details })
    }
  } catch (e) {
    setMockRunStatus({ type: "error", message: e?.response?.data?.message || e?.message || "Mock run failed" })
  }
}

const validate = async () => {
  if (!dbConfig) {
    alert("Please test/save DB connection first.")
    return
  }
  if (!generatedSql || !generatedSql.trim()) {
    alert("Please generate SQL first.")
    return
  }

  setMockRunStatus({ type: "success", message: "Validating SQL (fast)..." })
  try {
    const res = await validateSql({
      dbConfig,
      sql: generatedSql
    })

    if (res.data?.success) {
      setMockRunStatus({ type: "success", message: res.data.message || "Validation successful." })
    } else {
      const userMessage = res.data?.userMessage
      const error = res.data?.error
      const errorCode = res.data?.errorCode
      const statement = res.data?.statement

      const msg = userMessage || (errorCode ? `${errorCode}: ${error || "Validation failed"}` : (error || "Validation failed"))
      const details = [
        statement ? `Validation statement:\n${statement}` : null,
        error ? `Oracle error:\n${error}` : null
      ].filter(Boolean).join("\n\n")

      setMockRunStatus({ type: "error", message: msg, details })
    }
  } catch (e) {
    setMockRunStatus({ type: "error", message: e?.response?.data?.message || e?.message || "Validation failed" })
  }
}

return(

<div>

<h3>Generate Script</h3>

<div className="actions">
  <button className="btnPrimary" onClick={generate}>Generate SQL</button>
  <button className="btnSuccess" onClick={validate} disabled={!generatedSql || !generatedSql.trim()}>
    Validate SQL
  </button>
  <button className="btnWarn" onClick={mockRun} disabled={!generatedSql || !generatedSql.trim()}>Mock Run</button>
  <button className="btnSuccess" onClick={downloadSql} disabled={!generatedSql || !generatedSql.trim()}>Download .sql</button>
  {mockRunStatus?.message ? (
    <span
      className="muted"
      style={{
        fontSize: 12,
        marginLeft: 10,
        color: mockRunStatus.type === "error" ? "#ffb4b4" : "#b7ffcf",
        whiteSpace: "pre-wrap"
      }}
    >
      {mockRunStatus.message}
      {mockRunStatus.details ? `\n\n${mockRunStatus.details}` : ""}
    </span>
  ) : null}
</div>

<div className="codeToolbar">
  <span className="pill">Output SQL</span>
  <span className="muted" style={{fontSize:12}}>Tip: use the handle to resize the editor vertically</span>
</div>

<textarea
value={generatedSql}
readOnly
className="codeArea"
/>

</div>

)

}
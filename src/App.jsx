import { useEffect, useState } from "react"

import ConnectionPage from "./pages/ConnectionPage"
import SqlParserPage from "./pages/SqlParserPage"
import MappingPage from "./pages/MappingPage"
import DryRunPage from "./pages/DryRunPage"
import ScriptPage from "./pages/ScriptPage"

export default function App(){

const [dbConfig,setDbConfig]=useState(null)
const [sql,setSql]=useState("")
const [mappings,setMappings]=useState([])
const [alarmTypes,setAlarmTypes]=useState([])
const [alarmTypeFilterMode,setAlarmTypeFilterMode]=useState("INCLUDE")
const [previewData,setPreviewData]=useState([])
const [generatedSql,setGeneratedSql]=useState("")

useEffect(() => {
  // Load default reference SQL from public/reference.sql on first load
  const load = async () => {
    try {
      const res = await fetch("/reference.sql", { cache: "no-store" })
      if (!res.ok) return
      const text = await res.text()
      // Only set if user hasn't typed anything yet
      setSql(prev => (prev && prev.trim().length > 0 ? prev : text))
    } catch {
      // ignore
    }
  }

  load()
}, [])

return(

<div className="appShell">
  <div className="container">

    <div className="header">
      <div>
        <h1 className="title">Alarm Migration Tool</h1>
        <p className="subtitle">Connect to Oracle, parse reference SQL, map columns, preview data, and generate scripts.</p>
      </div>
      <div className="muted" style={{fontSize:12}}>
        API: <span style={{color:"rgba(255,255,255,0.9)"}}>http://localhost:8080/migration</span>
      </div>
    </div>

    <div className="splitLayout">

      {/* Left: workflow */}
      <div className="leftPane">

        <div className="card">
          <ConnectionPage setDbConfig={setDbConfig}/>
        </div>

        <div className="card fillCard">
          <div className="scrollCardBody">
            <MappingPage
              dbConfig={dbConfig}
              mappings={mappings}
              setMappings={setMappings}
              alarmTypes={alarmTypes}
              setAlarmTypes={setAlarmTypes}
              alarmTypeFilterMode={alarmTypeFilterMode}
              setAlarmTypeFilterMode={setAlarmTypeFilterMode}
            />
          </div>
        </div>

        <div className="card">
          <DryRunPage
            dbConfig={dbConfig}
            sql={sql}
            mappings={mappings}
            alarmTypes={alarmTypes}
            alarmTypeFilterMode={alarmTypeFilterMode}
            previewData={previewData}
            setPreviewData={setPreviewData}
          />
        </div>

        <div className="card">
          <ScriptPage
            dbConfig={dbConfig}
            sql={sql}
            mappings={mappings}
            alarmTypes={alarmTypes}
            alarmTypeFilterMode={alarmTypeFilterMode}
            generatedSql={generatedSql}
            setGeneratedSql={setGeneratedSql}
          />
        </div>

      </div>

      {/* Right: reference SQL full-height */}
      <div className="card rightPane">
        <SqlParserPage
          dbConfig={dbConfig}
          sql={sql}
          setSql={setSql}
          setMappings={setMappings}
          fullHeight
        />
      </div>

    </div>

  </div>
</div>

)

}
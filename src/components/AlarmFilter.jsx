import {useEffect, useMemo, useState} from "react"
import { fetchAlarmTypes } from "../services/api"

export default function AlarmFilter({ dbConfig, alarmTypes = [], setAlarmTypes, alarmTypeFilterMode = "INCLUDE", setAlarmTypeFilterMode }){

// Manual entry only (do not auto-append checkbox selections into this string)
const [types,setTypes]=useState("")
const [options,setOptions]=useState([])
const [selected,setSelected]=useState([])

// Do NOT sync textbox with alarmTypes; otherwise checkbox toggles will keep rewriting the textbox
// and feel "weird" while user is clearing/editing.

useEffect(() => {
  const load = async () => {
    if(!dbConfig) return
    try{
      const res = await fetchAlarmTypes(dbConfig)
      setOptions(Array.isArray(res.data) ? res.data : [])
    }catch{
      setOptions([])
    }
  }
  load()
}, [dbConfig])

const merged = useMemo(() => {
  const manual = types.split(",").map(s=>s.trim()).filter(Boolean)
  const all = [...manual, ...selected]
  return Array.from(new Set(all))
}, [types, selected])

useEffect(() => {
  if(!setAlarmTypes) return
  setAlarmTypes(merged)
}, [merged, setAlarmTypes])

return(

<div>

<h4>Alarm Type Filter</h4>

<div style={{display:"flex", gap:10, alignItems:"center", flexWrap:"wrap", marginBottom:8}}>
  <span className="muted" style={{fontSize:12}}>Mode:</span>
  <label style={{display:"flex", gap:6, alignItems:"center"}}>
    <input
      type="radio"
      name="alarmTypeFilterMode"
      checked={(alarmTypeFilterMode || "INCLUDE").toUpperCase() === "INCLUDE"}
      onChange={() => setAlarmTypeFilterMode && setAlarmTypeFilterMode("INCLUDE")}
    />
    <span>IN (include selected)</span>
  </label>
  <label style={{display:"flex", gap:6, alignItems:"center"}}>
    <input
      type="radio"
      name="alarmTypeFilterMode"
      checked={(alarmTypeFilterMode || "INCLUDE").toUpperCase() === "EXCLUDE"}
      onChange={() => setAlarmTypeFilterMode && setAlarmTypeFilterMode("EXCLUDE")}
    />
    <span>NOT IN (exclude selected)</span>
  </label>
</div>

<input
placeholder="Example: A,B,C"
value={types}
onChange={e=>{
  const v = e.target.value
  setTypes(v)
}}
/>

<div style={{marginTop:10}}>
  <h4 style={{margin:"10px 0 6px"}}>Select Alarm Types (from alarm_rules_1)</h4>
  {!dbConfig ? (
    <p className="muted" style={{margin:0}}>Test/save DB connection to load alarm types.</p>
  ) : (
    <div className="checkList">
      {options.map(opt => {
        const checked = selected.includes(opt)
        return (
          <label key={opt} className="checkItem">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => {
                const isChecked = e.target.checked
                setSelected(prev => {
                  if (isChecked) return Array.from(new Set([...prev, opt]))
                  return prev.filter(x => x !== opt)
                })
              }}
            />
            <span style={{wordBreak:"break-word"}}>{opt}</span>
          </label>
        )
      })}
    </div>
  )}

  <p className="muted" style={{margin:"8px 0 0", fontSize:12}}>
    Selected + manual entry will be merged and used as <b>alarmTypes</b>.
  </p>
</div>

</div>

)

}
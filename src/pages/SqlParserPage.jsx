import SqlEditor from "../components/SqlEditor"
import {parseSql} from "../services/api"

export default function SqlParserPage({dbConfig,sql,setSql,setMappings,fullHeight}){

const downloadReferenceSql = () => {
  if (!sql || !sql.trim()) {
    alert("No reference SQL to download")
    return
  }

  const blob = new Blob([sql], { type: "text/sql;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `reference-sql-${new Date().toISOString().slice(0,10)}.sql`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

const parse=async()=>{

if(!dbConfig){
  alert("Please test/save DB connection first.")
  return
}

const res=await parseSql({
  dbConfig,
  referenceSql: sql
})

setMappings(res.data.mappings)

}

return(

<div style={fullHeight ? {height:"100%", display:"flex", flexDirection:"column"} : undefined}>

<h3>Reference SQL</h3>

<div className="actions" style={{marginTop:0, marginBottom:10}}>
  <button className="btnPrimary" onClick={parse}>Parse SQL</button>
  <button className="btnSuccess" onClick={downloadReferenceSql} disabled={!sql || !sql.trim()}>
    Download Reference .sql
  </button>
</div>

<SqlEditor
sql={sql}
setSql={setSql}
fullHeight={fullHeight}
/>

<p className="muted" style={{marginTop:10, fontSize:12}}>
  Tip: paste an <b>INSERT INTO ... SELECT ...</b> statement.
</p>

</div>

)

}
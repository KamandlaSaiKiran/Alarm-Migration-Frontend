import { dryRun } from "../services/api"
import PreviewTable from "../components/PreviewTable"

export default function DryRunPage({
dbConfig,
sql,
mappings,
alarmTypes,
alarmTypeFilterMode,
previewData,
setPreviewData
}) {

const run = async () => {

if(!dbConfig){
  alert("Please test/save DB connection first.")
  return
}

const res = await dryRun({
dbConfig,
referenceSql: sql,
mappings,
alarmTypes,
alarmTypeFilterMode
})

setPreviewData(res.data)

}

return (

<div>

<h3>Dry Run</h3>

<div className="actions">
  <button className="btnPrimary" onClick={run}>Preview Data</button>
</div>

<PreviewTable data={previewData} />

</div>

)

}
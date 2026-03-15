import MappingTable from "../components/MappingTable"
import AlarmFilter from "../components/AlarmFilter"

export default function MappingPage({dbConfig,mappings,setMappings,alarmTypes,setAlarmTypes,alarmTypeFilterMode,setAlarmTypeFilterMode}){

return(

<div>

<h3>Column Mapping</h3>

<MappingTable
mappings={mappings}
setMappings={setMappings}
/>

<AlarmFilter
  dbConfig={dbConfig}
  alarmTypes={alarmTypes}
  setAlarmTypes={setAlarmTypes}
  alarmTypeFilterMode={alarmTypeFilterMode}
  setAlarmTypeFilterMode={setAlarmTypeFilterMode}
/>

</div>

)

}
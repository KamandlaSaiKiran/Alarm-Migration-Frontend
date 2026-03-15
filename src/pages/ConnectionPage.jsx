import {useState} from "react"
import {testConnection} from "../services/api"

export default function ConnectionPage({setDbConfig}){

const [db,setDb]=useState({
host:"",
port:1521,
serviceName:"",
username:"",
password:""
})

const connect=async()=>{

const res=await testConnection(db)

alert(res.data)

setDbConfig(db)

}

return(

<div>

<h3>Oracle Connection</h3>

<div className="row three">
  <input placeholder="Host" onChange={e=>setDb({...db,host:e.target.value})}/>
  <input placeholder="Port" onChange={e=>setDb({...db,port:Number(e.target.value)})}/>
  <input placeholder="Service Name" onChange={e=>setDb({...db,serviceName:e.target.value})}/>
</div>

<div className="row two" style={{marginTop:10}}>
  <input placeholder="Username" onChange={e=>setDb({...db,username:e.target.value})}/>
  <input placeholder="Password" type="password" onChange={e=>setDb({...db,password:e.target.value})}/>
</div>

<div className="actions">
  <button className="btnPrimary" onClick={connect}>Test Connection</button>
</div>

</div>

)

}
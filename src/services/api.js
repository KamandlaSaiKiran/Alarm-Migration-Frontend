import axios from "axios"

const API="http://localhost:8080/migration"

export const testConnection=(config)=>{
return axios.post(API+"/test-connection",config)
}

export const parseSql=(request)=>{
// request should be MigrationRequest-like JSON (e.g., { dbConfig, referenceSql })
return axios.post(API+"/parse-sql",request)
}

export const dryRun=(data)=>{
return axios.post(API+"/dry-run",data)
}

export const generateScript=(data)=>{
return axios.post(API+"/generate-script",data)
}

// Mock-run generated SQL in a DB transaction and rollback (no DB changes)
export const mockRunSql=(data)=>{
  // { dbConfig, sql }
  return axios.post(API+"/mock-run",data)
}

// Fast validation (no execution) using EXPLAIN PLAN
export const validateSql=(data)=>{
  // { dbConfig, sql }
  return axios.post(API+"/validate-sql",data)
}

// Load distinct alarm types from alarm_rules_1 (backend)
export const fetchAlarmTypes=(dbConfig)=>{
  return axios.post(API+"/alarm-types",dbConfig)
}
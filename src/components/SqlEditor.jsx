export default function SqlEditor({sql,setSql,fullHeight}){

return(

<textarea
value={sql}
onChange={e=>setSql(e.target.value)}
className={fullHeight ? "refSqlAreaFull" : "refSqlArea"}
/>

)

}
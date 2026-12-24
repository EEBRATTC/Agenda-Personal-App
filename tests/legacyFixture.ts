// Agenda ficticia con la forma publicada de V0.1. Los UUID son estables entre ejecuciones.
const id = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12,'0')
const date = '2027-02-03'
const now = Date.parse(date + 'T14:00:00Z')
const task = { id:id(1), title:'Lectura de muestra', description:'', type:'task', status:'pending', priority:'none',
  categoryId:id(11), plannedDate:date, startTime:null, endTime:null, deadlineDate:'2027-02-01', deadlineTime:null,
  allDay:false, estimateMinutes:60, subtasks:[{id:id(12),title:'Una página',done:true}],
  reminders:[{id:id(13),offset:30,important:false,snoozedUntil:null,confirmedAt:now},
    {id:id(14),offset:5,important:true,snoozedUntil:now+600000,confirmedAt:null}],
  time:[{id:id(15),kind:'manual',day:date,minutes:15},{id:id(16),kind:'timer',start:now-60000,end:now}],
  createdAt:now, updatedAt:now, deletedAt:null, completedAt:null, cancelledAt:null }
const plain = {...task, subtasks:[],reminders:[],time:[],deadlineDate:null,categoryId:null}
export const legacy = {format:'agenda-eduardo',version:1,exportedAt:new Date(now).toISOString(),data:{
  activities:[task,{...plain,id:id(2),type:'event',status:'running'}, {...plain,id:id(3),type:'block'},
    {...plain,id:id(4),plannedDate:null},{...plain,id:id(5),deletedAt:now},
    {...plain,id:id(6),status:'done',completedAt:now+86400000}],
  categories:[{id:id(11),name:'Ensayo',color:'teal'}],timer:{activityId:id(2),start:now},
  preferences:{view:'list',missed:'keep',clock:'24',zone:'America/Bogota',reminders:true}}}

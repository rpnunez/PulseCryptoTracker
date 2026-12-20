export async function notify(title:string,body:string,tag:string){
 if(Notification.permission!=='granted')throw Error('permission')
 if('serviceWorker' in navigator){
  try{
   await navigator.serviceWorker.register('/pulse-notify.js')
   const worker=await Promise.race([navigator.serviceWorker.ready,new Promise<never>((_,reject)=>setTimeout(reject,7000))])
   await worker.showNotification(title,{body,tag})
   return
  }catch{}
 }
 new Notification(title,{body,tag})
}

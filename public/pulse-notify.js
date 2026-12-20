self.addEventListener('notificationclick',e=>{
 e.notification.close()
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
 const tab=list.find(client=>new URL(client.url).origin===self.location.origin)
 return tab?tab.focus():self.clients.openWindow('/')
 }))
})

// Count assembly for unfinished positions only. Preserve individual positions in multi-bathroom units.
let partsOnly=false
function assembledRows(rows){
 return rows.map(([u,ids])=>[u,ids.filter(i=>assembled[u.k+'|'+i]&&['-','w'].includes(u.st[i])&&!hasTicket(u.k,i))]).filter(([,ids])=>ids.length)
}

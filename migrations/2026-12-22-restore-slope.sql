-- Restore only verified, unchanged LINE problem notes filed under vanity about insufficient slope.
INSERT INTO audit(col,id,op,data,at,who)
SELECT d.col,d.id,'set',prior.data,max(d.at+1,unixepoch()*1000),'migration:restore-slope-20261222'
FROM audit change
JOIN docs d ON d.col=change.col AND d.id=change.id AND d.at=change.at AND d.data=change.data AND d.del=0
JOIN audit prior ON prior.n=(SELECT max(p.n) FROM audit p WHERE p.col=d.col AND p.id=d.id AND p.n<change.n)
WHERE change.who='migration:line-problems-20261222' AND change.n<=30654
 AND d.col='issues' AND json_extract(d.data,'$.i')='cmxg6kud6e2v'
 AND json_type(d.data,'$.crew')='object' AND json_extract(d.data,'$.by') GLOB '* (LINE *)'
 AND instr(json_extract(d.data,'$.t'),'สถานะ: กำลังติดตั้ง')=1
 AND instr(json_extract(prior.data,'$.t'),'แจ้งปัญหา')=1
 AND json_remove(d.data,'$.t')=json_remove(prior.data,'$.t')
 AND (instr(json_extract(d.data,'$.t'),'ไม่สโลป') OR instr(json_extract(d.data,'$.t'),'ไม่ค่อยสโลป'))
 AND NOT EXISTS (SELECT 1 FROM docs h WHERE h.col='issues' AND h.del=0
   AND json_extract(h.data,'$.k')=json_extract(d.data,'$.k') AND json_extract(h.data,'$.i')=json_extract(d.data,'$.i')
   AND json_extract(h.data,'$.at')>json_extract(d.data,'$.at'));

UPDATE docs AS d SET data=a.data,at=a.at FROM audit AS a
WHERE a.who='migration:restore-slope-20261222' AND d.col=a.col AND d.id=a.id AND d.del=0 AND d.at<a.at;

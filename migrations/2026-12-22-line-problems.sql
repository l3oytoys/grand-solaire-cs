-- One-time owner request. Limit to versions audited through the reviewed cutoff.
-- Import together in D1. A later edit or a new problem must survive a repeat run.
INSERT INTO audit(col,id,op,data,at,who)
SELECT d.col,d.id,'set',
       json_set(d.data,'$.t','สถานะ: กำลังติดตั้ง' ||
         substr(json_extract(d.data,'$.t'),length('แจ้งปัญหา')+1)),
       max(d.at+1,unixepoch()*1000),'migration:line-problems-20261222'
FROM docs d
WHERE d.col='issues' AND d.del=0
  AND json_type(d.data,'$.crew')='object'
  AND json_extract(d.data,'$.by') GLOB '* (LINE *)'
  AND json_extract(d.data,'$.st')='note'
  AND (json_extract(d.data,'$.t')='แจ้งปัญหา'
       OR json_extract(d.data,'$.t') GLOB ('แจ้งปัญหา'||char(10)||'*'))
  AND (SELECT a.who FROM audit a WHERE a.col=d.col AND a.id=d.id AND a.op='set'
       ORDER BY a.n LIMIT 1) GLOB '* (LINE *)'
  AND (SELECT max(a.n) FROM audit a WHERE a.col=d.col AND a.id=d.id)<=30174;

UPDATE docs AS d SET data=a.data,at=a.at
FROM audit AS a
WHERE a.who='migration:line-problems-20261222'
  AND d.col=a.col AND d.id=a.id AND d.del=0 AND d.at<a.at
  AND json_set(d.data,'$.t','สถานะ: กำลังติดตั้ง' ||
      substr(json_extract(d.data,'$.t'),length('แจ้งปัญหา')+1))=a.data;

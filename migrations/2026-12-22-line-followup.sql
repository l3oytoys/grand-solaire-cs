-- Reports between the first correction and the automatic fix rollout.
-- Match the reviewed messages exactly, and skip any subsequent saves.
WITH incoming AS (
 SELECT d.*,json_extract(d.data,'$.k') k,json_extract(d.data,'$.i') i,json_extract(d.data,'$.t') t
 FROM docs d WHERE d.col='issues' AND d.del=0 AND json_type(d.data,'$.crew')='object'
 AND json_extract(d.data,'$.st')='note' AND json_extract(d.data,'$.by') GLOB '* (LINE *)'
 AND json_extract(d.data,'$.ev') IS NULL
 AND (SELECT min(n) FROM audit WHERE col=d.col AND id=d.id)>30666
 AND (SELECT max(n) FROM audit WHERE col=d.col AND id=d.id)<=31524
)
INSERT INTO audit(col,id,op,data,at,who)
SELECT d.col,d.id,'set',
 CASE WHEN i=0 THEN json_set(d.data,'$.t','สถานะ: กำลังติดตั้ง'||substr(t,length('แจ้งปัญหา')+1))
 ELSE json_set(d.data,'$.st','open','$.crewFix',json('true')) END,
 max(d.at+1,unixepoch()*1000),'migration:line-followup-20261222'
FROM incoming d JOIN docs r ON r.id=d.k AND r.col='r2' AND r.del=0
WHERE ((i=0 AND substr(json_extract(r.data,'$.b'),1,1)='w' AND t IN
 ('แจ้งปัญหา'||char(10)||'ประกอบตู้เรียบร้อย','แจ้งปัญหา'||char(10)||'ประกอบตู้เรียบร้อย, ยังไม่ติดตั้ง'))
 OR (i='cmxjt9j2odyya' AND json_extract(r.data,'$.e.cmxjt9j2odyya')='w' AND t='แจ้งปัญหา'||char(10)||'กระจกแตก'))
 AND NOT EXISTS (SELECT 1 FROM audit WHERE n>31524 AND ((col='r2' AND id=d.k) OR (col='issues' AND json_extract(data,'$.k')=d.k)))
 AND NOT EXISTS (SELECT 1 FROM docs h WHERE h.col='issues' AND h.del=0 AND json_extract(h.data,'$.k')=d.k AND json_extract(h.data,'$.i')=d.i AND (json_extract(h.data,'$.st') IN ('open','fixed') OR json_extract(h.data,'$.at')>json_extract(d.data,'$.at')));

INSERT INTO audit(col,id,op,data,at,who)
SELECT r.col,r.id,'set',json_set(r.data,'$.e.cmxjt9j2odyya','x'),max(r.at+1,unixepoch()*1000),'migration:line-followup-20261222'
FROM audit a JOIN docs d ON d.col=a.col AND d.id=a.id AND d.at<a.at AND d.del=0
JOIN docs r ON r.col='r2' AND r.id=json_extract(a.data,'$.k') AND r.del=0
WHERE a.col='issues' AND a.who='migration:line-followup-20261222' AND json_extract(a.data,'$.crewFix')=1;

UPDATE docs AS d SET data=a.data,at=a.at FROM audit AS a
WHERE a.who='migration:line-followup-20261222' AND d.col=a.col AND d.id=a.id AND d.del=0 AND d.at<a.at;

-- One-time correction of reviewed LINE work, through audit 30282.
-- Import as a single D1 transaction. Preserve all original authors, photos and event times.
INSERT INTO audit(col,id,op,data,at,who)
SELECT d.col,d.id,'set',
 json_remove(json_set(d.data,'$.t','สถานะ: กำลังติดตั้ง' ||
   substr(json_extract(d.data,'$.t'),length('สถานะ: เสร็จ')+1)),'$.ev'),
 max(d.at+1,unixepoch()*1000),'migration:line-done-20261222'
FROM docs d WHERE d.col='issues' AND d.del=0
 AND json_type(d.data,'$.crew')='object'
 AND json_extract(d.data,'$.by') GLOB '* (LINE *)'
 AND json_extract(d.data,'$.st')='note' AND json_extract(d.data,'$.ev')='1'
 AND json_extract(d.data,'$.closed') IS NULL
 AND (json_extract(d.data,'$.t')='สถานะ: เสร็จ'
  OR json_extract(d.data,'$.t') GLOB ('สถานะ: เสร็จ'||char(10)||'*'))
 AND (SELECT a.who FROM audit a WHERE a.col=d.col AND a.id=d.id AND a.op='set'
      ORDER BY a.n LIMIT 1) GLOB '* (LINE *)'
 AND (SELECT max(a.n) FROM audit a WHERE a.col=d.col AND a.id=d.id)<=30282;

-- The reviewed points use slot 0 in b or custom keys in e. Group them per room.
INSERT INTO audit(col,id,op,data,at,who)
WITH points AS (
 SELECT DISTINCT json_extract(a.data,'$.k') k,cast(json_extract(a.data,'$.i') as text) i
 FROM audit a JOIN docs d ON d.col=a.col AND d.id=a.id AND d.del=0 AND d.at<a.at
 WHERE a.col='issues' AND a.who='migration:line-done-20261222'
), changed AS (
 SELECT r.id, r.at, r.data,
        max(p.i='0') slot,
        json_group_object(p.i,'w') FILTER (WHERE p.i!='0') patch
 FROM points p JOIN docs r ON r.col='r2' AND r.id=p.k AND r.del=0
 WHERE (SELECT max(a.n) FROM audit a WHERE a.col=r.col AND a.id=r.id)<=30282
 AND ((p.i='0' AND substr(json_extract(r.data,'$.b'),1,1)='1')
   OR (p.i IN ('cmxflt51s066','cmxht18wxldo') AND json_extract(r.data,'$.e.'||p.i)='1'))
 GROUP BY r.id
)
SELECT 'r2',id,'set',json_patch(
 CASE WHEN slot THEN json_set(data,'$.b','w'||substr(json_extract(data,'$.b'),2)) ELSE data END,
 CASE WHEN patch='{}' THEN '{}' ELSE json_object('e',json(patch)) END),
 max(at+1,unixepoch()*1000),'migration:line-done-20261222'
FROM changed;

UPDATE docs AS d SET data=a.data,at=a.at FROM audit AS a
WHERE a.who='migration:line-done-20261222' AND d.col=a.col AND d.id=a.id
 AND d.del=0 AND d.at<a.at;

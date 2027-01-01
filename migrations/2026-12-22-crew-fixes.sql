-- Owner reviewed this snapshot of 45 problem reports. Include the 7 subsequently
-- marked done. Use ONE existing report per point; do not duplicate media or history.
-- Skip rooms with newer writes. Only custom checklist IDs were in this review.
WITH ranked AS (
 SELECT d.id, d.data, d.at, json_extract(d.data,'$.k') k, json_extract(d.data,'$.i') i,
 row_number() OVER (PARTITION BY json_extract(d.data,'$.k'),json_extract(d.data,'$.i')
 ORDER BY json_extract(d.data,'$.at') DESC, d.id DESC) pos
 FROM docs d WHERE d.col='issues' AND d.del=0 AND json_type(d.data,'$.crew')='object'
 AND json_extract(d.data,'$.st')='note' AND instr(json_extract(d.data,'$.t'),'แจ้งปัญหา')=1
 AND json_extract(d.data,'$.i') IN ('cmxht18wxldo','cmxflt51s066','cmxjtiixwjgha','cmxg6kud6e2v')
)
INSERT INTO audit(col,id,op,data,at,who)
SELECT 'issues',p.id,'set',json_set(p.data,'$.st','open','$.crewFix',json('true')),max(p.at+1,unixepoch()*1000),'migration:crew-fixes-20261222'
FROM ranked p JOIN docs r ON r.col='r2' AND r.id=p.k AND r.del=0
WHERE pos=1 AND EXISTS (SELECT 1 FROM audit WHERE col='issues' AND id=p.id AND n<=30666 AND data=p.data)
 AND NOT EXISTS (SELECT 1 FROM audit WHERE n>30666 AND ((col='r2' AND id=p.k) OR (col='issues' AND json_extract(data,'$.k')=p.k)))
 AND NOT EXISTS (SELECT 1 FROM docs WHERE col='issues' AND del=0 AND json_extract(data,'$.k')=p.k AND json_extract(data,'$.i')=p.i AND json_extract(data,'$.st') IN ('open','fixed'));

INSERT INTO audit(col,id,op,data,at,who)
SELECT r.col,r.id,'set',json_set(r.data,'$.e',json_patch(coalesce(json_extract(r.data,'$.e'),'{}'),json_group_object(json_extract(a.data,'$.i'),'x'))),
 max(r.at+1,unixepoch()*1000),'migration:crew-fixes-20261222'
FROM audit a JOIN docs t ON t.col=a.col AND t.id=a.id AND t.at<a.at AND t.del=0
JOIN docs r ON r.col='r2' AND r.id=json_extract(a.data,'$.k') AND r.del=0
WHERE a.who='migration:crew-fixes-20261222' AND a.col='issues'
GROUP BY r.id;

UPDATE docs AS d SET data=a.data,at=a.at FROM audit AS a
WHERE a.who='migration:crew-fixes-20261222' AND d.col=a.col AND d.id=a.id AND d.del=0 AND d.at<a.at;

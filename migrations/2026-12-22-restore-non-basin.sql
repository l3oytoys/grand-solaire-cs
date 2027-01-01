-- Restore only unchanged versions of non-basin notes and room checks from the two LINE corrections.
-- All affected r2 records here have changes only in e (tiles and grouting). Basin slot b[0] is kept.
INSERT INTO audit(col,id,op,data,at,who)
SELECT d.col,d.id,'set',prior.data,max(d.at+1,unixepoch()*1000),'migration:restore-non-basin-20261222'
FROM audit change
JOIN docs d ON d.col=change.col AND d.id=change.id AND d.at=change.at AND d.data=change.data AND d.del=0
JOIN audit prior ON prior.n=(SELECT max(p.n) FROM audit p WHERE p.col=d.col AND p.id=d.id AND p.n<change.n)
WHERE change.who IN ('migration:line-problems-20261222','migration:line-done-20261222')
 AND prior.op='set'
 AND ((d.col='issues' AND json_extract(d.data,'$.i') IN ('cmxflt51s066','cmxht18wxldo','cmxjtiixwjgha'))
   OR (d.col='r2' AND json_extract(d.data,'$.b')=json_extract(prior.data,'$.b')
       AND json_remove(d.data,'$.e.cmxflt51s066','$.e.cmxht18wxldo')=json_remove(prior.data,'$.e.cmxflt51s066','$.e.cmxht18wxldo')));

UPDATE docs AS d SET data=a.data,at=a.at FROM audit AS a
WHERE a.who='migration:restore-non-basin-20261222' AND d.col=a.col AND d.id=a.id AND d.del=0 AND d.at<a.at;

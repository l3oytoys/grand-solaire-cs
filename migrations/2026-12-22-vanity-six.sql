-- Owner confirmed six previously reported problems. Retain the original trade,
-- author, text and photos. Do not reopen anything touched after this review.
INSERT INTO audit(col,id,op,data,at,who)
SELECT d.col,d.id,'set',json_set(prior.data,'$.st','open','$.crewFix',json('true')),
 max(d.at+1,unixepoch()*1000),'migration:vanity-six-20261222'
FROM audit change
JOIN docs d ON d.col=change.col AND d.id=change.id AND d.at=change.at AND d.data=change.data AND d.del=0
JOIN audit prior ON prior.n=(SELECT max(p.n) FROM audit p WHERE p.col=d.col AND p.id=d.id AND p.n<change.n)
JOIN docs r ON r.col='r2' AND r.id=json_extract(d.data,'$.k') AND r.del=0
WHERE change.who='migration:line-problems-20261222' AND change.n<=30654
 AND d.col='issues' AND json_extract(d.data,'$.i')='cmxg6kud6e2v'
 AND json_type(d.data,'$.crew')='object' AND json_extract(d.data,'$.by') GLOB '* (LINE *)'
 AND instr(json_extract(d.data,'$.t'),'สถานะ: กำลังติดตั้ง')=1
 AND instr(json_extract(prior.data,'$.t'),'แจ้งปัญหา')=1
 AND json_remove(d.data,'$.t')=json_remove(prior.data,'$.t')
 AND instr(json_extract(d.data,'$.t'),'ประกอบ')=0 AND instr(json_extract(d.data,'$.t'),'รอติดตั้ง')=0
 AND instr(json_extract(d.data,'$.t'),char(10))>0
 AND coalesce(json_extract(r.data,'$.e.cmxg6kud6e2v'),'-') IN ('w','-')
 AND NOT EXISTS (SELECT 1 FROM audit WHERE n>31529 AND ((col='r2' AND id=r.id) OR (col='issues' AND json_extract(data,'$.k')=r.id)))
 AND NOT EXISTS (SELECT 1 FROM docs h WHERE h.col='issues' AND h.del=0 AND json_extract(h.data,'$.k')=r.id
  AND json_extract(h.data,'$.i')='cmxg6kud6e2v' AND (json_extract(h.data,'$.st') IN ('open','fixed') OR json_extract(h.data,'$.at')>json_extract(d.data,'$.at')));

INSERT INTO audit(col,id,op,data,at,who)
SELECT r.col,r.id,'set',json_set(r.data,'$.e',json_set(coalesce(json_extract(r.data,'$.e'),'{}'),'$.cmxg6kud6e2v','x')),
 max(r.at+1,unixepoch()*1000),'migration:vanity-six-20261222'
FROM audit a JOIN docs d ON d.col=a.col AND d.id=a.id AND d.at<a.at AND d.del=0
JOIN docs r ON r.col='r2' AND r.id=json_extract(a.data,'$.k') AND r.del=0
WHERE a.col='issues' AND a.who='migration:vanity-six-20261222';

UPDATE docs AS d SET data=a.data,at=a.at FROM audit AS a
WHERE a.who='migration:vanity-six-20261222' AND d.col=a.col AND d.id=a.id AND d.del=0 AND d.at<a.at;

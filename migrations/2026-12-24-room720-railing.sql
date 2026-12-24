-- Owner 2026-12-24 "ห้อง 720 แก้ให้จากที่ช่างลงผิดย้ายไป กระจกระเบียง": the broken-glass report was filed under
-- the balcony floor drain. It moves to ราว/กระจกระเบียง (item 15); the drain goes back to not checked.
-- Text, photo, author and time stay. Runs once: each step needs the state seen at review.
INSERT INTO audit(col,id,op,data,at,who)
SELECT d.col,d.id,'set',json_set(d.data,'$.i',15,'$.tr','al'),max(d.at+1,unixepoch()*1000),'migration:room720-railing-20261224'
FROM docs d JOIN docs r ON r.col='r2' AND r.id='u720' AND r.del=0
WHERE d.col='issues' AND d.id='imxyfx5609ac9' AND d.del=0 AND d.at=1797940583000 AND r.at=1797940583000
 AND json_extract(d.data,'$.i')='cmxjt9j2odyya' AND substr(json_extract(r.data,'$.b'),16,1)='w';

INSERT INTO audit(col,id,op,data,at,who)
SELECT r.col,r.id,'set',json_remove(json_set(r.data,'$.b',substr(json_extract(r.data,'$.b'),1,15)||'x'||substr(json_extract(r.data,'$.b'),17)),'$.e.cmxjt9j2odyya'),max(r.at+1,unixepoch()*1000),'migration:room720-railing-20261224'
FROM docs r WHERE r.col='r2' AND r.id='u720' AND r.del=0 AND r.at=1797940583000
 AND EXISTS (SELECT 1 FROM audit WHERE who='migration:room720-railing-20261224' AND col='issues');

UPDATE docs AS d SET data=a.data,at=a.at FROM audit AS a
WHERE a.who='migration:room720-railing-20261224' AND d.col=a.col AND d.id=a.id AND d.del=0 AND d.at<a.at;

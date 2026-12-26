-- Run as one D1 file import. Retain the original note body, point, author, photos and event time.
INSERT INTO audit(col,id,op,data,at,who)
SELECT col,id,'set',
       json_set(data,'$.t','สถานะ: กำลังติดตั้ง'||substr(json_extract(data,'$.t'),length('แจ้งปัญหา')+1)),
       max(at+1,unixepoch()*1000),'migration:crew-assembly-20261222'
FROM docs
WHERE col='issues' AND del=0 AND json_type(data,'$.crew')='object'
  AND json_extract(data,'$.st')='note'
  AND json_extract(data,'$.t') IN (
    'แจ้งปัญหา'||char(10)||'ประกอบตู้เรียบร้อย',
    'แจ้งปัญหา'||char(10)||'ประกอบตู้เรียบร้อย, ยังไม่ติดตั้ง',
    'แจ้งปัญหา'||char(10)||'ยังไม่ติดตั้ง, ประกอบตู้เรียบร้อย',
    'แจ้งปัญหา'||char(10)||'ประกอบตู้อ่างเรียบร้อย',
    'แจ้งปัญหา'||char(10)||'ประกอบตู้เรียบร้อย, รอติดตั้ง'
  )
  AND NOT EXISTS (SELECT 1 FROM audit a WHERE a.col=docs.col AND a.id=docs.id AND a.who='migration:crew-assembly-20261222');

UPDATE docs AS d SET data=a.data, at=a.at
FROM audit AS a
WHERE a.who='migration:crew-assembly-20261222' AND d.col=a.col AND d.id=a.id AND d.del=0
  AND d.at<a.at
  AND json_set(d.data,'$.t','สถานะ: กำลังติดตั้ง'||substr(json_extract(d.data,'$.t'),length('แจ้งปัญหา')+1))=a.data;

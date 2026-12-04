(function(root) {
  'use strict';
  const encoder = new TextEncoder();
  const xml = value => String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/[<>&"']/g, ch => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'})[ch]);
  const header = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const pkgRel = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const table = Uint32Array.from({length:256}, (_, i) => {
    for (let bit=0; bit<8; bit++) i = (i & 1) ? (i >>> 1) ^ 0xedb88320 : i >>> 1;
    return i;
  });
  function crc(data) {
    let checksum = 0xffffffff;
    for (const byte of data) checksum = table[(checksum ^ byte) & 255] ^ (checksum >>> 8);
    return (checksum ^ 0xffffffff) >>> 0;
  }
  function zip(files) {
    const chunks = [];
    const directories = [];
    let offset = 0;
    let size = 0;
    for (const [path, body] of Object.entries(files)) {
      const name = encoder.encode(path);
      const data = encoder.encode(header + body);
      const checksum = crc(data);
      const entry = new Uint8Array(30 + name.length);
      const ev = new DataView(entry.buffer);
      ev.setUint32(0, 0x04034b50, true);
      ev.setUint16(4, 20, true);
      ev.setUint16(12, 33, true);
      ev.setUint32(14, checksum, true);
      ev.setUint32(18, data.length, true);
      ev.setUint32(22, data.length, true);
      ev.setUint16(26, name.length, true);
      entry.set(name, 30);
      const directory = new Uint8Array(46 + name.length);
      const dv = new DataView(directory.buffer);
      dv.setUint32(0, 0x02014b50, true);
      dv.setUint16(4, 20, true);
      directory.set(entry.subarray(4, 30), 6);
      dv.setUint32(42, offset, true);
      directory.set(name, 46);
      chunks.push(entry, data);
      directories.push(directory);
      offset += entry.length + data.length;
      size += directory.length;
    }
    const end = new Uint8Array(22);
    const v = new DataView(end.buffer);
    v.setUint32(0, 0x06054b50, true);
    v.setUint16(8, directories.length, true);
    v.setUint16(10, directories.length, true);
    v.setUint32(12, size, true);
    v.setUint32(16, offset, true);
    const output = new Uint8Array(offset + size + end.length);
    let position = 0;
    for (const part of [...chunks, ...directories, end]) {
      output.set(part, position);
      position += part.length;
    }
    return output;
  }
  function sheet(rows, widths) {
    const cols = widths.map((width, i) => '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+width+'" customWidth="1"/>').join('');
    const cells = rows.map((row, r) => '<row r="'+(r+1)+'">' + row.map((value,c) => {
      const ref = String.fromCharCode(65+c)+(r+1);
      if (typeof value === 'number') return '<c r="'+ref+'"><v>'+value+'</v></c>';
      return '<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xml(value)+'</t></is></c>';
    }).join('') + '</row>').join('');
    return '<worksheet xmlns="'+main+'"><cols>'+cols+'</cols><sheetData>'+cells+'</sheetData></worksheet>';
  }
  function workbook(rows, counts) {
    return zip({
      '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      '_rels/.rels': '<Relationships xmlns="'+pkgRel+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': '<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets><sheet name="Pedidos" sheetId="1" r:id="rId1"/><sheet name="Resumen" sheetId="2" r:id="rId2"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': '<Relationships xmlns="'+pkgRel+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+rel+'/worksheet" Target="worksheets/sheet2.xml"/></Relationships>',
      'xl/worksheets/sheet1.xml': sheet([['Nombre y apellido','Plato','Detalles del pedido'], ...rows], [29,52,65]),
      'xl/worksheets/sheet2.xml': sheet([['Plato','Cantidad'], ...counts, ['Total',rows.length]], [52,15])
    });
  }
  const api = { workbook, mime };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.KopiusXlsx = api;
})(globalThis);


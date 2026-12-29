const fs=require('node:fs'),path=require('node:path');
function read(name) {
  const [header,...rows]=fs.readFileSync(path.join(__dirname,'evidence',name+'.tsv'),'utf8').trimEnd().split(/\r?\n/);
  const columns=header.split('\t');
  return rows.map(row=>{
    const cells=row.split('\t');
    if(cells.length!==columns.length) throw Error('Bad row '+name);
    return Object.fromEntries(columns.map((key,i)=>[key,cells[i]]));
  });
}
module.exports={api:read('api'),blackball:read('blackball')};

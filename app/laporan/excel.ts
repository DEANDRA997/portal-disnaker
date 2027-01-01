import { unzipSync, zipSync, strFromU8, strToU8 } from "fflate";

const xmlText = (value: string) => value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"")
  .replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");

export async function unduhExcel(month:string, groups:{buy:number;sell:number}[], rows:(string|number|null)[][]) {
  const response=await fetch("/dokumen/laporan.xlsx");
  if(!response.ok) throw new Error("Template Excel gagal dimuat.");
  const files=unzipSync(new Uint8Array(await response.arrayBuffer()));
  function edit(file:string,change:(xml:string)=>string) {
    files[file]=strToU8(change(strFromU8(files[file])));
  }
  edit("xl/sharedStrings.xml",s=>s.replace("PERIODE",month));
  edit("xl/worksheets/sheet1.xml",s=>s.replace(/(<c r="([BC])([2-6])"[^>]*><v>)0(<\/v>)/g,(_,start,col,row,end)=>{
    const g=groups[Number(row)-2];
    return start+(g?(col==="B"?g.buy:g.sell):0)+end;
  }));
  edit("xl/worksheets/sheet2.xml",s=>{
    const data=rows.map((row,i)=>'<row r="'+(i+2)+'">'+row.map((v,j)=>{
      const address=String.fromCharCode(65+j)+(i+2);
      return typeof v==="number"?`<c r="${address}"><v>${v}</v></c>`:`<c r="${address}" t="inlineStr"><is><t xml:space="preserve">${xmlText(v??"")}</t></is></c>`;
    }).join("")+"</row>").join("");
    return s.replace(/<dimension ref="[^"]+"\/>/,'<dimension ref="A1:J'+(rows.length+1)+'"/>').replace("</sheetData>",data+"</sheetData>");
  });
  edit("xl/charts/chart1.xml",s=>{
    let i=0;
    return s.replace(/<c:val>[\s\S]*?<\/c:val>/g,block=>{
      const field=i++===0?"buy":"sell";
      const points=Array.from({length:5},(_,j)=>`<c:pt idx="${j}"><c:v>${groups[j]?.[field]??0}</c:v></c:pt>`).join("");
      return block.replace(/<c:numCache>[\s\S]*?<\/c:numCache>/,"<c:numCache><c:formatCode>General</c:formatCode><c:ptCount val=\"5\"/>"+points+"</c:numCache>");
    });
  });
  const blob=new Blob([new Uint8Array(zipSync(files)).buffer],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  const url=URL.createObjectURL(blob), a=document.createElement("a");
  a.href=url; a.download="Laporan-Disnaker-"+month+".xlsx"; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}

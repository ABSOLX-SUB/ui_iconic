import { parse } from 'csv-parse/sync';
process.once('message',async workerData=>{
const finish=value=>process.send(value,()=>process.exit(0));
try {
 const bytes=Buffer.from(workerData.bytes),ext=workerData.ext;let text='';
 if(ext==='.pdf'){const {PDFParse}=await import('pdf-parse');const parser=new PDFParse({data:bytes});try{text=(await parser.getText()).text;}finally{await parser.destroy();}}
 else if(ext==='.docx'){const mammoth=await import('mammoth');text=(await mammoth.extractRawText({buffer:bytes})).value;}
 else {text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/^\uFEFF/,'');if(ext==='.json'){const value=JSON.parse(text);text=JSON.stringify(value,null,2);}if(ext==='.csv'){const rows=parse(text,{bom:true,skip_empty_lines:true,max_record_size:100000});if(rows.length>10001)throw Error('Maximum 10,000 CSV data rows per upload.');const [headers,...data]=rows;if(!headers?.length||new Set(headers).size!==headers.length)throw Error('CSV needs unique column names.');text=data.map(row=>headers.map((h,i)=>`${h}: ${row[i]??''}`).join(' | ')).join('\n\n');}}
 text=text.replace(/\u0000/g,'').trim();if(!text)throw Error('No readable text found. Scanned PDFs need OCR before upload.');if(text.length>500000)throw Error('Extracted text exceeds 500,000 characters. Split the source into smaller files.');finish({text});
}catch(error){finish({error:error.message});}

});

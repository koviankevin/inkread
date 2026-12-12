import {normalizePath,isMarkdown} from './paths.js';
import {validLibraryPath} from './document-links.js';
import {MAX_IMPORT_FILES,MAX_DOCUMENT_BYTES,MAX_DOCUMENTS,MAX_TEXT_BYTES,MAX_IMAGE_BYTES,MAX_ASSET_BYTES,textBytes} from './limits.js';

// Compare only colliding images. Bound temporary buffers even for large libraries.
async function matchesImage(blob,file) {
  if (blob.size!==file.size) return false;
  const step=256*1024;
  for(let i=0;i<file.size;i+=step) {
    const [a,b]=await Promise.all([blob,file].map(value=>value.slice(i,i+step).arrayBuffer()));
    const left=new Uint8Array(a),right=new Uint8Array(b);
    if (left.length!==right.length) return false;
    for(let j=0;j<left.length;j++) if(left[j]!==right[j]) return false;
  }
  return true;
}

// Read and validate before changing the library. Cancelling a folder must not
// leave earlier documents, image replacements, or revoked object URLs behind.
export async function prepareImport(entries,documents,images) {
  const docs=[],assets=[],conflicts=[],paths=new Set();
  let textSize=0,count=0,imageSize=0,imageCount=images.size;
  let skipped=Math.max(0,entries.length-MAX_IMPORT_FILES),failures=0;
  for(const doc of documents.values()) if(!doc.demo){textSize+=doc.bytes;count++;}
  for(const blob of images.values()) imageSize+=blob.size;
  for(const entry of entries.slice(0,MAX_IMPORT_FILES)){
    const file=entry.file || entry;
    let path=normalizePath(entry.path || file.webkitRelativePath || file.name);
    if(!path) continue;
    if(path.startsWith('範例/')) path='匯入/'+path;
    if(!validLibraryPath(path)){failures++;continue;}
    const text=isMarkdown(path);
    if(!text && !/\.(png|jpe?g|gif|webp|avif|svg|bmp|ico)$/i.test(path)) continue;
    if(paths.has(path)) return {duplicate:path};
    paths.add(path);
    if(text){
      const previous=documents.get(path);
      if(file.size>MAX_DOCUMENT_BYTES || (!previous && count>=MAX_DOCUMENTS)){skipped++;continue;}
      let source;
      try{source=(await file.text()).replace(/^\uFEFF/,'');}
      catch{failures++;continue;}
      const bytes=textBytes(source),total=textSize+bytes-(previous?.bytes || 0);
      if(bytes>MAX_DOCUMENT_BYTES || total>MAX_TEXT_BYTES){skipped++;continue;}
      textSize=total;
      if(!previous) count++;
      else if(previous.source!==source) conflicts.push(path);
      docs.push({path,source,bytes,previous});
    }else{
      const previous=images.get(path),total=imageSize+file.size-(previous?.size || 0);
      if(file.size>MAX_IMAGE_BYTES || total>MAX_ASSET_BYTES || (!previous && imageCount>=MAX_IMPORT_FILES)){skipped++;continue;}
      let same=false;
      if(previous){
        try{same=await matchesImage(previous,file);}catch{failures++;continue;}
        if(!same) conflicts.push(path);
      }else imageCount++;
      imageSize=total;
      assets.push({path,file,same});
    }
  }
  return {docs,assets,conflicts,skipped,failures};
}


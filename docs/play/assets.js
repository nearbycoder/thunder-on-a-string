// A dropped connection or a single edge error should not cost a flight.
// Try a second URL once, in case the first response was cached as an error.
export async function readAsset(url,read){
  try {return await read(url);}
  catch(error){
    if(error.status>=400&&error.status<500&&error.status!==408)throw error;
    await new Promise(resolve=>setTimeout(resolve,240));
    const retry=new URL(url);
    retry.searchParams.set('retry','1');
    return read(retry);
  }
}
export function assetBytes(url,priority='auto'){
  return readAsset(url,async path=>{
    const response=await fetch(path,{priority});
    if(!response.ok)throw Object.assign(Error('Could not load '+url.pathname),{status:response.status});
    const bytes=await response.arrayBuffer();
    if(!bytes.byteLength)throw Error('Empty asset');
    return bytes;
  });
}

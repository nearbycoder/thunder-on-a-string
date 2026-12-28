// Small dependency-free static server. Expose ONLY the Pages tree.
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../docs/',import.meta.url));
const prefix='/thunder-on-a-string/';
export function serve(port=0) {
  const types={'.js':'text/javascript','.html':'text/html','.wasm':'application/wasm','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.mp3':'audio/mpeg','.mp4':'video/mp4','.vtt':'text/vtt','.txt':'text/plain','.ico':'image/x-icon'};
  const server=createServer(async(req,res)=>{
    try{
      let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if(path==='/'||path===prefix.slice(0,-1)){res.writeHead(302,{Location:prefix}).end();return;}
      if(!path.startsWith(prefix))throw Error();
      let file=resolve(root,path.slice(prefix.length));
      if(!file.startsWith(root)&&file!==root.slice(0,-1))throw Error();
      if((await stat(file)).isDirectory()){
        if(!path.endsWith('/')){res.writeHead(301,{Location:path+'/'}).end();return;}
        file+='/index.html';
      }
      const data=await readFile(file),length=data.length;
      const headers={'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-cache','Accept-Ranges':'bytes'};
      const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      if(range){
        const lo=+range[1],hi=range[2]?Math.min(length-1,+range[2]):length-1;
        if(lo>hi){res.writeHead(416).end();return;}
        res.writeHead(206,{...headers,'Content-Length':hi-lo+1,'Content-Range':'bytes '+lo+'-'+hi+'/'+length}).end(data.subarray(lo,hi+1));
      }else res.writeHead(200,{...headers,'Content-Length':length}).end(data);
    }catch{res.writeHead(404).end('This line ends here.');}
  });
  return new Promise(resolve=>server.listen(port,'127.0.0.1',()=>resolve(server)));
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const server=await serve(Number(process.env.PORT)||41761);
  console.log('Flying at http://127.0.0.1:'+server.address().port+prefix);
}

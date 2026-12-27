// A link carries two public course parameters. The hash stays in the
// browser. It is never an import and cannot contain flight data.
export function readForecast(hash) {
  const m=/^#forecast-([1-6])-([1-9][0-9]{0,5})$/.exec(hash);
  return m?{weather:Number(m[1])-1,seed:Number(m[2])}:null;
}
export function forecastLink(href,weather,seed) {
  const url=new URL('./',href);
  url.hash='forecast-'+(weather+1)+'-'+seed;
  return url.href;
}
